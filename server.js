'use strict';

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const { createDatabase } = require('./db/database');

/* Load .env manually if present (zero external dependency) */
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
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const ROOT_DIR = __dirname;
loadEnvFile(path.join(ROOT_DIR, '.env'));

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '127.0.0.1';
const DB_PATH = process.env.DB_PATH || path.join(ROOT_DIR, 'data', 'safar.db');
const ADMIN_API_KEY = process.env.ADMIN_API_KEY || '';
const RECIPIENT_EMAIL = process.env.CONTACT_RECIPIENT_EMAIL || 'rosulbekcode2010@gmail.com';
const IP_SALT = crypto.randomBytes(16).toString('hex');

const db = createDatabase(DB_PATH);

/* Simple sliding-window rate limiter for POST /api/inquiries */
const rateMap = new Map();
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 10;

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
    'Content-Length': Buffer.byteLength(body)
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

function cleanStr(val, maxLen) {
  return String(val == null ? '' : val).replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function isAuthorizedAdmin(req) {
  if (!ADMIN_API_KEY || ADMIN_API_KEY.startsWith('replace-with-')) return false;
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return false;
  const token = auth.slice(7).trim();
  const a = Buffer.from(token, 'utf8');
  const b = Buffer.from(ADMIN_API_KEY, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function isPublicStaticPath(relPath) {
  const normalized = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!normalized || normalized === 'index.html') return true;
  const allowedTop = ['pages/', 'css/', 'js/', 'assets/', 'robots.txt', 'sitemap.xml'];
  return allowedTop.some((prefix) => normalized === prefix || normalized.startsWith(prefix));
}

function serveStatic(req, res, pathname) {
  let targetRel = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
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

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      const stats = db.getStats();
      return sendJson(res, 200, {
        ok: true,
        database: 'sqlite',
        recipientEmail: RECIPIENT_EMAIL,
        ...stats
      });
    }

    if (req.method === 'GET' && pathname === '/api/tours') {
      const category = cleanStr(urlObj.searchParams.get('category') || 'all', 40).toLowerCase();
      return sendJson(res, 200, { ok: true, tours: db.listTours(category) });
    }

    if (req.method === 'POST' && pathname === '/api/inquiries') {
      const clientIp = req.socket.remoteAddress || 'unknown';
      if (isRateLimited(clientIp)) {
        return sendJson(res, 429, { ok: false, error: 'Too many requests. Please try again later.' });
      }

      const body = await readJsonBody(req, 32 * 1024);
      const fullName = cleanStr(body.fullName || body.fullname || body.name, 120);
      const phone = cleanStr(body.phone, 40);
      const email = cleanStr(body.email, 120);
      const destination = cleanStr(body.destination, 120);
      const departureDate = cleanStr(body.departureDate || body.dates || body.date, 80);
      const travelersCount = cleanStr(body.travelersCount || body.travelers, 40);
      const budgetTier = cleanStr(body.budgetTier || body.budget, 60);
      const notes = cleanStr(body.notes || body.preferences || body.comment, 1500);
      const sourcePage = cleanStr(body.sourcePage || 'home', 40);
      const preferredLanguage = cleanStr(body.preferredLanguage || 'uz', 12);

      const errors = {};
      if (fullName.length < 2) errors.fullName = 'Full name is required (min 2 characters).';
      if (phone.replace(/\D/g, '').length < 7) errors.phone = 'Valid phone number is required (min 7 digits).';
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Invalid email format.';

      if (Object.keys(errors).length > 0) {
        return sendJson(res, 400, { ok: false, error: 'Validation failed', fields: errors });
      }

      const ipHash = crypto.createHash('sha256').update(clientIp + IP_SALT).digest('hex').slice(0, 16);
      const created = db.insertInquiry({
        sourcePage,
        fullName,
        phone,
        email,
        destination,
        departureDate,
        travelersCount,
        budgetTier,
        notes,
        preferredLanguage,
        ipHash
      });

      return sendJson(res, 201, {
        ok: true,
        id: created.id,
        reference: created.reference,
        status: created.status,
        createdAt: created.created_at
      });
    }

    if (pathname.startsWith('/api/admin/')) {
      if (!isAuthorizedAdmin(req)) {
        return sendJson(res, 401, { ok: false, error: 'Unauthorized. Valid ADMIN_API_KEY required.' });
      }

      if (req.method === 'GET' && pathname === '/api/admin/inquiries') {
        const status = cleanStr(urlObj.searchParams.get('status') || '', 20);
        return sendJson(res, 200, { ok: true, inquiries: db.listInquiries(status) });
      }

      const patchMatch = pathname.match(/^\/api\/admin\/inquiries\/(\d+)$/);
      if (req.method === 'PATCH' && patchMatch) {
        const body = await readJsonBody(req, 4096);
        const status = cleanStr(body.status, 20);
        if (!['new', 'contacted', 'quoted', 'archived'].includes(status)) {
          return sendJson(res, 400, { ok: false, error: 'Invalid status' });
        }
        const updated = db.updateInquiryStatus(parseInt(patchMatch[1], 10), status);
        if (!updated) return sendJson(res, 404, { ok: false, error: 'Inquiry not found' });
        return sendJson(res, 200, { ok: true, inquiry: updated });
      }

      if (req.method === 'POST' && pathname === '/api/admin/tours') {
        const body = await readJsonBody(req, 16 * 1024);
        const slug = cleanStr(body.slug, 60).toLowerCase();
        const category = cleanStr(body.category, 80).toLowerCase();
        const titleUz = cleanStr(body.titleUz, 140);
        const countryUz = cleanStr(body.countryUz, 80);
        const durationUz = cleanStr(body.durationUz, 60);
        const priceUzs = Number(body.priceUzs);
        if (!slug || !category || !titleUz || !countryUz || !durationUz || !Number.isFinite(priceUzs) || priceUzs < 0) {
          return sendJson(res, 400, { ok: false, error: 'Missing or invalid tour fields' });
        }
        const tour = db.createTour({
          slug,
          category,
          titleUz,
          countryUz,
          durationUz,
          priceUzs: Math.round(priceUzs),
          isFeatured: Boolean(body.isFeatured)
        });
        return sendJson(res, 201, { ok: true, tour });
      }

      return sendJson(res, 404, { ok: false, error: 'Admin endpoint not found' });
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

