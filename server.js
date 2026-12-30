'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { createDatabase } = require('./db/database');
const {
  cleanStr,
  validateInquiryInput,
  validateBookingInput,
  computeDedupeHash,
  sendNotificationEmail
} = require('./netlify/functions/_lib/shared');

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

const ROOT_DIR = __dirname;
loadEnvFile(path.join(ROOT_DIR, '.env'));

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '127.0.0.1';
const DB_PATH = process.env.DB_PATH || path.join(ROOT_DIR, 'data', 'safar.db');
const RECIPIENT_EMAIL = process.env.CONTACT_RECIPIENT_EMAIL || 'rosulbekcode2010@gmail.com';

const db = createDatabase(DB_PATH);

const rateMap = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 15;

function isRateLimited(ip) {
  const now = Date.now();
  const list = (rateMap.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX_REQUESTS) {
    rateMap.set(ip, list);
    return true;
  }
  list.push(now);
  rateMap.set(ip, list);
  return false;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
}

function sendJson(res, status, payload) {
  setSecurityHeaders(res);
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store'
  });
  res.end(body);
}

function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(Object.assign(new Error('Invalid JSON payload'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function isPublicStaticPath(relPath) {
  const normalized = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized === 'index.html') return true;
  const allowedTop = ['pages/', 'css/', 'js/', 'assets/', 'robots.txt', 'sitemap.xml'];
  return allowedTop.some((prefix) => normalized === prefix || normalized.startsWith(prefix));
}

function serveStatic(req, res, pathname) {
  const targetRel = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  if (!isPublicStaticPath(targetRel)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not found');
    return;
  }

  const absPath = path.resolve(ROOT_DIR, targetRel);
  if (!absPath.startsWith(ROOT_DIR + path.sep) && absPath !== path.join(ROOT_DIR, 'index.html')) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(absPath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(absPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    setSecurityHeaders(res);
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': stats.size,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600'
    });
    fs.createReadStream(absPath).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;
  const clientIp = req.socket.remoteAddress || 'unknown';

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      const stats = db.getStats();
      return sendJson(res, 200, {
        ok: true,
        database: 'sqlite',
        emailNotifications: Boolean(process.env.RESEND_API_KEY),
        recipientEmail: RECIPIENT_EMAIL,
        ...stats
      });
    }

    if (req.method === 'GET' && pathname === '/api/tours') {
      const category = cleanStr(urlObj.searchParams.get('category') || 'all', 40).toLowerCase();
      const slug = cleanStr(urlObj.searchParams.get('slug') || '', 80).toLowerCase();
      return sendJson(res, 200, { ok: true, tours: db.listTours(category, slug) });
    }

    if (req.method === 'POST' && pathname === '/api/bookings') {
      if (isRateLimited(clientIp)) {
        return sendJson(res, 429, { ok: false, error: 'Too many requests. Please try again later.' });
      }
      const body = await readJsonBody(req, 32 * 1024);
      const check = validateBookingInput(body);
      if (!check.ok) {
        return sendJson(res, 400, { ok: false, error: 'Validation failed', fields: check.fields });
      }

      const d = check.data;
      const dedupeHash = computeDedupeHash('booking', d.phone, d.selectedTourSlug || d.selectedTourName, d.travelDate);
      const dup = db.findDuplicateBooking(dedupeHash);
      if (dup) {
        return sendJson(res, 409, {
          ok: false,
          error: 'Duplicate booking submission detected.',
          reference: dup.reference
        });
      }

      const tour = db.findTourBySlug(d.selectedTourSlug);
      const created = db.insertBooking({
        tourId: tour ? tour.id : null,
        selectedTourSlug: d.selectedTourSlug,
        selectedTourName: d.selectedTourName || (tour ? tour.tour_name : d.selectedTourSlug),
        customerName: d.customerName,
        email: d.email,
        phone: d.phone,
        travelersCount: d.travelersCount,
        travelDate: d.travelDate,
        additionalMessage: d.additionalMessage,
        preferredLanguage: d.preferredLanguage,
        dedupeHash
      });

      const emailResult = await sendNotificationEmail({
        subject: `Yangi tur buyurtmasi — ${created.reference}`,
        rows: [
          ['Ariza kodi', created.reference],
          ['Tanlangan tur', d.selectedTourName || (tour ? tour.tour_name : d.selectedTourSlug)],
          ['Mijoz', d.customerName],
          ['Telefon', d.phone],
          ['Email', d.email || '—'],
          ['Sayohatchilar', d.travelersCount],
          ['Sana', d.travelDate || '—']
        ]
      });

      return sendJson(res, 201, {
        ok: true,
        id: created.id,
        reference: created.reference,
        status: created.booking_status,
        submittedAt: created.submitted_at,
        emailNotificationSent: emailResult.sent
      });
    }

    if (req.method === 'POST' && pathname === '/api/inquiries') {
      if (isRateLimited(clientIp)) {
        return sendJson(res, 429, { ok: false, error: 'Too many requests. Please try again later.' });
      }
      const body = await readJsonBody(req, 32 * 1024);
      const check = validateInquiryInput(body);
      if (!check.ok) {
        return sendJson(res, 400, { ok: false, error: 'Validation failed', fields: check.fields });
      }

      const d = check.data;
      const dedupeHash = computeDedupeHash('inquiry', d.phone, d.destination || d.sourcePage, d.travelDate);
      const dup = db.findDuplicateInquiry(dedupeHash);
      if (dup) {
        return sendJson(res, 409, {
          ok: false,
          error: 'Duplicate inquiry detected.',
          reference: dup.reference
        });
      }

      const created = db.insertInquiry({
        ...d,
        dedupeHash
      });

      const emailResult = await sendNotificationEmail({
        subject: `Yangi aloqa soʻrovi — ${created.reference}`,
        rows: [
          ['Ariza kodi', created.reference],
          ['Mijoz', d.customerName],
          ['Telefon', d.phone],
          ['Email', d.email || '—'],
          ['Yoʻnalish', d.destination || '—'],
          ['Sana', d.travelDate || '—'],
          ['Xabar', d.message || '—']
        ]
      });

      return sendJson(res, 201, {
        ok: true,
        id: created.id,
        reference: created.reference,
        status: created.status,
        submittedAt: created.submitted_at,
        emailNotificationSent: emailResult.sent
      });
    }

    if (req.method === 'GET' || req.method === 'HEAD') {
      return serveStatic(req, res, pathname);
    }

    return sendJson(res, 405, { ok: false, error: 'Method not allowed' });
  } catch (err) {
    const status = err.status || 500;
    return sendJson(res, status, { ok: false, error: status >= 500 ? 'Internal server error' : err.message });
  }
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`SAFAR Travel server listening on http://${HOST}:${PORT}`);
  });
}

module.exports = { server, db };
