const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const db = require('../db');

const router = express.Router();

const qrLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.clientIp || req.ip,
});

function generateQrToken() {
  return crypto.randomBytes(8).toString('base64url');
}

// Public secure QR redirect: resolves an unguessable token to an internal /jobs/:id route.
// Never accepts redirect URLs from query parameters (prevents open redirects).
router.get('/:token', qrLimiter, async (req, res) => {
  try {
    const token = String(req.params.token || '');
    if (!/^[A-Za-z0-9_-]{6,32}$/.test(token)) {
      return res.redirect(302, '/jobs?qr=invalid');
    }

    const r = await db.query(
      `SELECT j.id, j.status, u.status AS employer_status
       FROM jobs j
       JOIN employers e ON e.id = j.employer_id
       JOIN users u ON u.id = e.user_id
       WHERE j.qr_token = $1
       LIMIT 1`,
      [token]
    );
    const job = r.rows[0];
    if (!job) {
      return res.redirect(302, '/jobs?qr=invalid');
    }
    if (job.status === 'removed' || job.employer_status !== 'approved') {
      return res.redirect(302, '/jobs?qr=unavailable');
    }

    if (job.status === 'active') {
      await db.query('UPDATE jobs SET qr_scans = qr_scans + 1 WHERE id = $1', [job.id]);
      return res.redirect(302, `/jobs/${job.id}?src=qr&apply=1`);
    }

    return res.redirect(302, `/jobs/${job.id}?src=qr`);
  } catch (err) {
    console.error('[QR redirect] error:', err.message);
    return res.redirect(302, '/jobs');
  }
});

module.exports = { router, generateQrToken };
