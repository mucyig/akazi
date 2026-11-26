const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const express = require('express');

process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(48).toString('hex');
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL || 'postgresql://unused:unused@127.0.0.1:1/unused';

const db = require('../src/db');
const { router: qrRouter, generateQrToken } = require('../src/routes/qr');

test('generateQrToken returns a short URL-safe token', () => {
  const t1 = generateQrToken();
  const t2 = generateQrToken();
  assert.match(t1, /^[A-Za-z0-9_-]{11}$/);
  assert.notEqual(t1, t2);
});

test('GET /api/q/:token redirects safely based on job status and ignores query redirects', async (t) => {
  const originalQuery = db.query;
  const queries = [];
  let mockRow = null;

  db.query = async (sql, params) => {
    queries.push({ sql, params });
    if (sql.includes('FROM jobs j')) {
      return { rows: mockRow ? [mockRow] : [] };
    }
    if (sql.includes('UPDATE jobs SET qr_scans')) {
      return { rows: [] };
    }
    return { rows: [] };
  };

  t.after(() => {
    db.query = originalQuery;
  });

  const app = express();
  app.use('/api/q', qrRouter);
  const server = app.listen(0);
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}`;

  // 1. Malformed token -> /jobs?qr=invalid (no DB query)
  const bad = await fetch(`${base}/api/q/bad!token`, { redirect: 'manual' });
  assert.equal(bad.status, 302);
  assert.equal(bad.headers.get('location'), '/jobs?qr=invalid');

  // 2. Unknown token -> /jobs?qr=invalid
  mockRow = null;
  const missing = await fetch(`${base}/api/q/UnknownTok12`, { redirect: 'manual' });
  assert.equal(missing.status, 302);
  assert.equal(missing.headers.get('location'), '/jobs?qr=invalid');

  // 3. Removed job -> /jobs?qr=unavailable
  mockRow = { id: 42, status: 'removed', employer_status: 'approved' };
  const removed = await fetch(`${base}/api/q/RemovedTok12`, { redirect: 'manual' });
  assert.equal(removed.status, 302);
  assert.equal(removed.headers.get('location'), '/jobs?qr=unavailable');

  // 4. Closed job -> /jobs/42?src=qr (no scan increment)
  queries.length = 0;
  mockRow = { id: 42, status: 'closed', employer_status: 'approved' };
  const closed = await fetch(`${base}/api/q/ClosedTok123`, { redirect: 'manual' });
  assert.equal(closed.status, 302);
  assert.equal(closed.headers.get('location'), '/jobs/42?src=qr');
  assert.equal(queries.some((q) => q.sql.includes('UPDATE jobs SET qr_scans')), false);

  // 5. Active approved job -> /jobs/42?src=qr&apply=1 + increments qr_scans, ignores external redirect query
  queries.length = 0;
  mockRow = { id: 42, status: 'active', employer_status: 'approved' };
  const active = await fetch(`${base}/api/q/ActiveTok123?redirect=https://evil.example`, { redirect: 'manual' });
  assert.equal(active.status, 302);
  assert.equal(active.headers.get('location'), '/jobs/42?src=qr&apply=1');
  assert.equal(queries.some((q) => q.sql.includes('UPDATE jobs SET qr_scans')), true);
});
