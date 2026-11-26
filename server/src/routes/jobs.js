const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { query } = require('../db');
const { optionalAuth, authenticateToken, requireActiveEmployer, requireVerifiedEmail } = require('../middleware/auth');
const { cleanStr, safeJson } = require('../lib/validate');
const { todayKigali, isValidYmd } = require('../lib/time');
const { audit } = require('../lib/audit');
const { generateQrToken } = require('./qr');

const JOB_TYPES = ['full-time', 'part-time', 'contract', 'temporary', 'internship', 'freelance', 'volunteer'];
const WORKPLACES = ['on-site', 'remote', 'hybrid'];
const REPORT_REASONS = ['payment_fee', 'fraud_scam', 'offensive_content', 'misleading_expired', 'other'];

const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 6,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.clientIp || req.ip,
  message: { message: 'Too many reports submitted from this network. Please wait a few minutes before trying again.' },
});
const OPEN_FILTER = `j.status = 'active' AND u.status = 'approved' AND (j.deadline IS NULL OR j.deadline >= (NOW() AT TIME ZONE 'Africa/Kigali')::date)`;
const likeEscape = (s) => s.replace(/[\\%_]/g, (c) => '\\' + c);

// Validates and normalises custom application questions
function cleanCustomFields(raw) {
  const arr = safeJson(raw, null);
  if (!Array.isArray(arr)) return null;
  if (arr.length > 20) return null;
  return arr.map((f, i) => ({
    ...f,
    id: cleanStr(f?.id, 60) || `q_${i}`,
    label: cleanStr(f?.label, 300),
    type: cleanStr(f?.type, 20) || 'text',
    required: !!f?.required,
  })).filter((f) => f.label);
}

// Validates the job form. Returns { error } or { value } (only fields that were provided)
function readJob(body, { partial }) {
  const v = {};
  const text = (k, max) => { if (body[k] !== undefined) v[k] = cleanStr(body[k], max); };
  text('title', 150); text('category', 100); text('location', 255); text('salary_range', 100);
  text('working_conditions', 4000); text('responsibilities', 6000); text('description', 8000); text('requirements', 6000); text('benefits', 4000);

  if (body.job_type !== undefined) {
    const jt = cleanStr(body.job_type, 30).toLowerCase();
    if (!JOB_TYPES.includes(jt)) return { error: 'Please choose a valid job type.' };
    v.job_type = jt;
  }
  if (body.workplace_type !== undefined) {
    const w = cleanStr(body.workplace_type, 30);
    if (!WORKPLACES.includes(w.toLowerCase())) return { error: 'Please choose a valid workplace type.' };
    v.workplace_type = w;
  }
  if (body.deadline !== undefined && body.deadline !== null && body.deadline !== '') {
    const d = cleanStr(body.deadline, 10);
    if (!isValidYmd(d)) return { error: 'Please choose a valid application deadline.' };
    if (!partial && d < todayKigali()) return { error: 'The application deadline cannot be in the past (Rwanda time).' };
    v.deadline = d;
  } else if (body.deadline === null || body.deadline === '') {
    v.deadline = null;
  }
  if (body.custom_fields !== undefined) {
    const cf = cleanCustomFields(body.custom_fields);
    if (!cf) return { error: 'The custom questions are not valid (maximum 20).' };
    v.custom_fields = JSON.stringify(cf);
  }
  if (body.status !== undefined) {
    const s = cleanStr(body.status, 20);
    if (!['active', 'closed'].includes(s)) return { error: 'Status must be active or closed.' };
    v.status = s;
  }
  return { value: v };
}

// 1. Browse and search (filtering happens in SQL)
router.get('/', optionalAuth, async (req, res) => {
  try {
    const rawSearch = req.query.search || req.query.q;
    const { category, location, job_type, workplace_type } = req.query;
    const params = []; const where = [OPEN_FILTER];
    const add = (sql, val) => { params.push(val); where.push(sql.split('$$').join(`$${params.length}`)); };

    if (typeof rawSearch === 'string' && rawSearch.trim()) {
      let cleaned = rawSearch.trim().toLowerCase();
      const stopPhrases = [
        'akazi mu rwanda', 'job in rwanda', 'jobs in rwanda',
        'imirimo mu rwanda', 'work in rwanda', 'imirimo',
        'akazi', 'jobs', 'job', 'mu rwanda', 'in rwanda', 'rwanda', 'kazi'
      ];
      for (const phrase of stopPhrases) {
        cleaned = cleaned.replace(new RegExp(`\\b${phrase}\\b`, 'gi'), ' ').replace(/\s+/g, ' ').trim();
      }

      // If specific keywords remain (e.g. "driver", "nurse"), filter by them.
      // If the query was purely generic (e.g. "akazi mu rwanda"), all jobs in Rwanda match!
      if (cleaned.length > 0) {
        const q = `%${likeEscape(cleaned.slice(0, 100))}%`;
        add(`(lower(j.title) LIKE $$ OR lower(e.company_name) LIKE $$ OR lower(j.description) LIKE $$ OR lower(coalesce(j.responsibilities,'')) LIKE $$ OR lower(coalesce(j.requirements,'')) LIKE $$ OR lower(coalesce(j.working_conditions,'')) LIKE $$ OR lower(j.location) LIKE $$)`, q);
      }
    }
    if (typeof location === 'string' && location && location !== 'all') {
      add(`(lower(j.location) LIKE $$ OR lower(coalesce(j.workplace_type,'')) LIKE $$)`, `%${likeEscape(location.slice(0, 100).toLowerCase())}%`);
    }
    if (typeof category === 'string' && category && category !== 'all') add('lower(j.category) = $$', category.slice(0, 100).toLowerCase());
    if (typeof job_type === 'string' && job_type && job_type !== 'all') add('lower(j.job_type) = $$', job_type.slice(0, 30).toLowerCase());
    if (typeof workplace_type === 'string' && workplace_type && workplace_type !== 'all') add('lower(j.workplace_type) = $$', workplace_type.slice(0, 30).toLowerCase());

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 200, 1), 200);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    params.push(limit, offset);

    const result = await query(
      `SELECT j.*, e.company_name, e.logo_url, e.location AS employer_location, e.industry, e.is_verified,
              (SELECT COUNT(*)::int FROM applications a WHERE a.job_id = j.id) AS applicant_count,
              COUNT(*) OVER()::int AS total_count
       FROM jobs j JOIN employers e ON j.employer_id = e.id JOIN users u ON e.user_id = u.id
       WHERE ${where.join(' AND ')} ORDER BY j.created_at DESC LIMIT $${params.length - 1} OFFSET $${params.length}`, params);
    let total = result.rows[0]?.total_count || 0;
    if (!result.rows.length && offset > 0) {
      // Past the last page the window function returns no rows, so count separately to keep `total` correct
      const c = await query(`SELECT COUNT(*)::int AS n FROM jobs j JOIN employers e ON j.employer_id = e.id JOIN users u ON e.user_id = u.id WHERE ${where.join(' AND ')}`, params.slice(0, -2));
      total = c.rows[0].n;
    }
    res.set('Cache-Control', 'public, max-age=15, stale-while-revalidate=60');
    res.json({ jobs: result.rows.map(({ total_count, qr_token, qr_scans, ...j }) => j), total, limit, offset });
  } catch (err) {
    console.error('Fetch jobs error:', err.message);
    res.status(500).json({ message: 'Error retrieving job listings.' });
  }
});

// 2. Single job. The public only sees open jobs from verified employers; owners and admins see their own.
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id, 10);
    if (!Number.isInteger(jobId)) return res.status(404).json({ message: 'Job posting not found.' });
    const result = await query(
      `SELECT j.*, e.company_name, e.logo_url, e.website AS employer_website, e.description AS employer_description,
              e.location AS employer_location, e.contact_person, e.industry, e.user_id AS employer_user_id, u.status AS employer_status, e.is_verified,
              (j.deadline IS NOT NULL AND j.deadline < (NOW() AT TIME ZONE 'Africa/Kigali')::date) AS is_expired
       FROM jobs j JOIN employers e ON j.employer_id = e.id JOIN users u ON u.id = e.user_id WHERE j.id = $1`, [jobId]);
    const row = result.rows[0];
    if (!row) return res.status(404).json({ message: 'Job posting not found.' });

    const isOwner = req.user && (req.user.role === 'admin' || req.user.id === row.employer_user_id);
    if (!isOwner && (row.status !== 'active' || row.employer_status !== 'approved')) return res.status(404).json({ message: 'Job posting not found.' });

    let application = null;
    if (req.user && req.user.role === 'employee') {
      const a = await query('SELECT id, status, created_at, interview_details, interview_at, rejection_reason FROM applications WHERE job_id = $1 AND employee_id = $2', [jobId, req.user.id]);
      application = a.rows[0] || null;
    }
    const count = await query('SELECT COUNT(*)::int AS n FROM applications WHERE job_id = $1', [jobId]);
    let hasReported = false;
    if (req.user) {
      const rep = await query('SELECT 1 FROM reports WHERE job_id = $1 AND user_id = $2 LIMIT 1', [jobId, req.user.id]);
      hasReported = rep.rowCount > 0;
    } else {
      const clientIp = req.clientIp || req.ip || '';
      if (clientIp) {
        const rep = await query("SELECT 1 FROM reports WHERE job_id = $1 AND client_ip = $2 AND created_at > NOW() - INTERVAL '24 hours' LIMIT 1", [jobId, clientIp]);
        hasReported = rep.rowCount > 0;
      }
    }
    const { employer_user_id, employer_status, qr_token, qr_scans, ...job } = row;
    // has_reported is specific to the visitor, so shared caches (CDN/proxy) must never store this response
    if (!req.user) res.set('Cache-Control', 'private, max-age=30, stale-while-revalidate=120');
    res.json({
      job: { ...job, ...(isOwner ? { employer_user_id, qr_token, qr_scans } : {}), applicant_count: count.rows[0].n },
      has_applied: !!application,
      has_reported: hasReported,
      application,
    });
  } catch (err) {
    console.error('Get job details error:', err.message);
    res.status(500).json({ message: 'Error retrieving job posting.' });
  }
});

// 3. Create (approved and paid employers only)
router.post('/', authenticateToken, requireActiveEmployer, requireVerifiedEmail, async (req, res) => {
  try {
    const { error, value: v } = readJob(req.body || {}, { partial: false });
    if (error) return res.status(400).json({ message: error });
    if (!v.title || !v.location) return res.status(400).json({ message: 'Job title and location are required.' });

    const emp = await query('SELECT id FROM employers WHERE user_id = $1', [req.user.id]);
    if (!emp.rows.length) return res.status(404).json({ message: 'Employer profile not found for this user.' });

    const description = v.description || v.responsibilities || '';
    const qrToken = generateQrToken();
    const job = await query(
      `INSERT INTO jobs (employer_id, title, category, job_type, workplace_type, location, salary_range, working_conditions,
                         responsibilities, description, requirements, benefits, custom_fields, deadline, status, qr_token)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'active',$15) RETURNING *`,
      [emp.rows[0].id, v.title, v.category || 'Hospitality & Services', v.job_type || 'full-time', v.workplace_type || 'On-site', v.location,
       v.salary_range || '', v.working_conditions || '', v.responsibilities || description, description, v.requirements || '', v.benefits || '',
       v.custom_fields || '[]', v.deadline || null, qrToken]);
    res.status(201).json({ message: 'Job posted successfully!', job: job.rows[0] });
  } catch (err) {
    console.error('Job creation error:', err.message);
    res.status(500).json({ message: 'Failed to create job post.' });
  }
});

// 4. Edit
router.put('/:id', authenticateToken, requireActiveEmployer, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id, 10);
    if (!Number.isInteger(jobId)) return res.status(404).json({ message: 'Job not found.' });
    const existing = await query('SELECT j.id, j.status, j.deadline, e.user_id AS employer_user_id FROM jobs j JOIN employers e ON j.employer_id = e.id WHERE j.id = $1', [jobId]);
    if (!existing.rows.length) return res.status(404).json({ message: 'Job not found.' });
    if (req.user.role !== 'admin' && existing.rows[0].employer_user_id !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to edit this job posting.' });
    }
    // A job taken down by moderation can only be restored by an administrator
    if (existing.rows[0].status === 'removed' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'This job posting was removed by moderation and cannot be edited.' });
    }
    const { error, value: v } = readJob(req.body || {}, { partial: true });
    if (error) return res.status(400).json({ message: error });
    if (v.deadline && v.deadline < todayKigali() && v.deadline !== existing.rows[0].deadline) {
      return res.status(400).json({ message: 'The application deadline cannot be in the past (Rwanda time).' });
    }
    if (v.title === '' || v.location === '') return res.status(400).json({ message: 'Job title and location cannot be empty.' });

    const cols = Object.keys(v);
    if (!cols.length) return res.status(400).json({ message: 'Nothing to update.' });
    const sets = cols.map((c, i) => `${c} = $${i + 1}`);
    const updated = await query(`UPDATE jobs SET ${sets.join(', ')}, updated_at = NOW() WHERE id = $${cols.length + 1} RETURNING *`, [...cols.map((c) => v[c]), jobId]);
    res.json({ message: 'Job posting updated successfully.', job: updated.rows[0] });
  } catch (err) {
    console.error('Job update error:', err.message);
    res.status(500).json({ message: 'Failed to update job post.' });
  }
});

// 5. Delete
router.delete('/:id', authenticateToken, requireActiveEmployer, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id, 10);
    if (!Number.isInteger(jobId)) return res.status(404).json({ message: 'Job not found.' });
    const existing = await query('SELECT j.id, e.user_id AS employer_user_id FROM jobs j JOIN employers e ON j.employer_id = e.id WHERE j.id = $1', [jobId]);
    if (!existing.rows.length) return res.status(404).json({ message: 'Job not found.' });
    if (req.user.role !== 'admin' && existing.rows[0].employer_user_id !== req.user.id) {
      return res.status(403).json({ message: 'Unauthorized to remove this job.' });
    }
    await query('DELETE FROM jobs WHERE id = $1', [jobId]);
    audit(req, 'job.deleted', 'job', jobId);
    res.json({ message: 'Job posting removed successfully.' });
  } catch (err) {
    console.error('Delete job error:', err.message);
    res.status(500).json({ message: 'Failed to remove job posting.' });
  }
});

// 5b. Rotate (or generate) the secure QR redirect token for a job posting
router.post('/:id/qr/rotate', authenticateToken, requireActiveEmployer, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id, 10);
    if (!Number.isInteger(jobId)) return res.status(404).json({ message: 'Job not found.' });
    const existing = await query('SELECT j.id, j.status, e.user_id AS employer_user_id FROM jobs j JOIN employers e ON j.employer_id = e.id WHERE j.id = $1', [jobId]);
    if (!existing.rows.length) return res.status(404).json({ message: 'Job not found.' });
    if (req.user.role !== 'admin' && existing.rows[0].employer_user_id !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to manage QR codes for this job.' });
    }
    if (existing.rows[0].status === 'removed' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'This job posting was removed by moderation.' });
    }

    const nextToken = generateQrToken();
    const updated = await query('UPDATE jobs SET qr_token = $1, updated_at = NOW() WHERE id = $2 RETURNING id, qr_token, qr_scans', [nextToken, jobId]);
    audit(req, 'job.qr_rotated', 'job', jobId);
    res.json({ message: 'QR link refreshed.', qr_token: updated.rows[0].qr_token, qr_scans: updated.rows[0].qr_scans });
  } catch (err) {
    console.error('Rotate job QR error:', err.message);
    res.status(500).json({ message: 'Failed to refresh job QR code.' });
  }
});

// 6. Report a job posting
router.post('/:id/report', optionalAuth, reportLimiter, async (req, res) => {
  try {
    const jobId = parseInt(req.params.id, 10);
    if (!Number.isInteger(jobId)) return res.status(404).json({ message: 'Job not found.' });

    const jobRes = await query('SELECT id, title, employer_id FROM jobs WHERE id = $1', [jobId]);
    if (!jobRes.rows.length) return res.status(404).json({ message: 'Job not found.' });

    const reason = cleanStr(req.body?.reason, 50);
    if (!reason || !REPORT_REASONS.includes(reason)) {
      return res.status(400).json({ message: 'Please select a valid report reason.' });
    }

    const details = cleanStr(req.body?.details, 1000) || null;
    const userId = req.user?.id || null;
    const ip = req.clientIp || req.ip || null;

    // Check if duplicate report in last 24h from same user or IP for this job
    const dupCheck = await query(
      `SELECT id FROM reports
       WHERE job_id = $1 AND (
         ($2::int IS NOT NULL AND user_id = $2::int) OR
         ($3::text IS NOT NULL AND client_ip = $3::text AND created_at > NOW() - INTERVAL '24 hours')
       )
       LIMIT 1`,
      [jobId, userId, ip]
    );

    if (dupCheck.rows.length > 0) {
      return res.json({
        ok: true,
        already_reported: true,
        message: 'You have already reported this job posting. Our team is actively reviewing it.',
      });
    }

    const ins = await query(
      `INSERT INTO reports (job_id, user_id, reason, details, client_ip)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, created_at`,
      [jobId, userId, reason, details, ip]
    );

    audit(req, 'job.reported', 'job', jobId, { report_id: ins.rows[0].id, reason });

    res.status(201).json({
      ok: true,
      message: 'Thank you for your report. Our team will review this posting promptly to keep the community safe.',
      report_id: ins.rows[0].id,
    });
  } catch (err) {
    console.error('Job report error:', err.message);
    res.status(500).json({ message: 'Failed to submit report. Please try again.' });
  }
});

module.exports = router;
