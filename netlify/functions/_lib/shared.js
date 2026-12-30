'use strict';

const crypto = require('node:crypto');

const ALLOWED_LANGS = new Set(['uz', 'uz-Cyrl', 'ru', 'en', 'tr']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanStr(val, maxLen) {
  return String(val == null ? '' : val)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizePhoneDigits(phone) {
  return String(phone || '').replace(/\D/g, '');
}

function validateLanguage(lang) {
  const clean = cleanStr(lang, 12);
  return ALLOWED_LANGS.has(clean) ? clean : 'uz';
}

function validateInquiryInput(raw) {
  const body = raw && typeof raw === 'object' ? raw : {};
  const customerName = cleanStr(body.customerName || body.fullName || body.fullname || body.name, 120);
  const phone = cleanStr(body.phone, 40);
  const email = cleanStr(body.email, 120);
  const destination = cleanStr(body.destination, 120);
  const travelDate = cleanStr(body.travelDate || body.departureDate || body.departure_date || body.dates || body.date, 80);
  const travelersCount = cleanStr(body.travelersCount || body.travellers || body.travelers, 40);
  const budgetTier = cleanStr(body.budgetTier || body.budget, 60);
  const message = cleanStr(body.message || body.notes || body.details || body.preferences || body.comment, 1500);
  const sourcePage = cleanStr(body.sourcePage || 'contact', 40);
  const preferredLanguage = validateLanguage(body.preferredLanguage);

  const fields = {};
  if (customerName.length < 2) fields.customerName = 'Customer name is required (min 2 characters).';
  if (normalizePhoneDigits(phone).length < 7) fields.phone = 'Valid phone number is required (min 7 digits).';
  if (email && !EMAIL_RE.test(email)) fields.email = 'Invalid email address format.';

  return {
    ok: Object.keys(fields).length === 0,
    fields,
    data: {
      customerName,
      phone,
      email,
      destination,
      travelDate,
      travelersCount,
      budgetTier,
      message,
      sourcePage,
      preferredLanguage
    }
  };
}

function validateBookingInput(raw) {
  const body = raw && typeof raw === 'object' ? raw : {};
  const customerName = cleanStr(body.customerName || body.fullName || body.fullname || body.name, 120);
  const phone = cleanStr(body.phone, 40);
  const email = cleanStr(body.email, 120);
  const selectedTourSlug = cleanStr(body.selectedTourSlug || body.selectedTour || body.selected_tour || body.tourSlug, 80).toLowerCase();
  const selectedTourName = cleanStr(body.selectedTourName || body.tourName, 140);
  const travelersCount = cleanStr(body.travelersCount || body.travellers || body.travelers || '2', 40);
  const travelDate = cleanStr(body.travelDate || body.departureDate || body.departure_date || body.dates || body.date, 80);
  const additionalMessage = cleanStr(body.additionalMessage || body.message || body.notes || body.details, 1500);
  const preferredLanguage = validateLanguage(body.preferredLanguage);

  const fields = {};
  if (customerName.length < 2) fields.customerName = 'Customer name is required (min 2 characters).';
  if (normalizePhoneDigits(phone).length < 7) fields.phone = 'Valid phone number is required (min 7 digits).';
  if (email && !EMAIL_RE.test(email)) fields.email = 'Invalid email address format.';
  if (!selectedTourSlug && !selectedTourName) fields.selectedTour = 'A selected tour is required for booking.';

  return {
    ok: Object.keys(fields).length === 0,
    fields,
    data: {
      customerName,
      phone,
      email,
      selectedTourSlug,
      selectedTourName,
      travelersCount,
      travelDate,
      additionalMessage,
      preferredLanguage
    }
  };
}

/* 2-minute duplicate submission guard hash (prevents accidental double-submits) */
function computeDedupeHash(kind, phone, target, travelDate) {
  const bucket = Math.floor(Date.now() / (2 * 60 * 1000));
  const raw = [
    kind,
    normalizePhoneDigits(phone),
    cleanStr(target, 120).toLowerCase(),
    cleanStr(travelDate, 60).toLowerCase(),
    String(bucket)
  ].join('|');
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function makeReference(prefix, id) {
  return `${prefix}-${String(id).padStart(4, '0')}`;
}

function hasSupabaseConfig() {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function supabaseRest(pathWithQuery, options = {}) {
  const baseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!baseUrl || !serviceKey) {
    throw new Error('Supabase environment variables are not configured.');
  }

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };

  const res = await fetch(`${baseUrl}/rest/v1/${pathWithQuery}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }

  if (!res.ok) {
    const err = new Error((json && json.message) || `Supabase error (${res.status})`);
    err.status = res.status;
    err.details = json;
    throw err;
  }

  return json;
}

async function sendNotificationEmail({ subject, rows }) {
  const apiKey = process.env.RESEND_API_KEY || '';
  const recipient = process.env.CONTACT_RECIPIENT_EMAIL || 'rosulbekcode2010@gmail.com';
  const fromEmail = process.env.RESEND_FROM_EMAIL || 'SAFAR Travel <onboarding@resend.dev>';

  if (!apiKey) {
    return { sent: false, reason: 'RESEND_API_KEY not configured' };
  }

  const listHtml = rows
    .filter(([, value]) => value)
    .map(([label, value]) => `<tr><td style="padding:6px 12px;font-weight:600;color:#002620;">${escapeHtml(label)}</td><td style="padding:6px 12px;color:#18221f;">${escapeHtml(value)}</td></tr>`)
    .join('');

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;border:1px solid #e2e8e5;border-radius:12px;overflow:hidden;">
      <div style="background:#002620;color:#fbe3b5;padding:18px 22px;font-size:18px;font-weight:700;">SAFAR Travel Agency</div>
      <div style="padding:20px 22px;">
        <h2 style="margin:0 0 14px;font-size:16px;color:#002620;">${escapeHtml(subject)}</h2>
        <table style="width:100%;border-collapse:collapse;font-size:14px;">${listHtml}</table>
      </div>
    </div>`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [recipient],
        subject,
        html
      })
    });
    return { sent: res.ok, status: res.status };
  } catch (err) {
    return { sent: false, reason: err.message };
  }
}

function getCorsHeaders(requestOrigin) {
  const allowed = process.env.ALLOWED_ORIGIN || '';
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store',
    'Content-Type': 'application/json; charset=utf-8'
  };
  if (allowed && requestOrigin && requestOrigin === allowed) {
    headers['Access-Control-Allow-Origin'] = allowed;
    headers['Access-Control-Allow-Headers'] = 'Content-Type';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
  }
  return headers;
}

function netlifyResponse(statusCode, payload, event) {
  const origin = event && event.headers ? event.headers.origin || event.headers.Origin : '';
  return {
    statusCode,
    headers: getCorsHeaders(origin),
    body: JSON.stringify(payload)
  };
}

function parseNetlifyBody(event) {
  if (!event || !event.body) return {};
  const raw = event.isBase64Encoded
    ? Buffer.from(event.body, 'base64').toString('utf8')
    : event.body;
  if (Buffer.byteLength(raw, 'utf8') > 32 * 1024) {
    const err = new Error('Payload too large');
    err.status = 413;
    throw err;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const err = new Error('Invalid JSON payload');
    err.status = 400;
    throw err;
  }
}

module.exports = {
  cleanStr,
  validateInquiryInput,
  validateBookingInput,
  computeDedupeHash,
  makeReference,
  hasSupabaseConfig,
  supabaseRest,
  sendNotificationEmail,
  netlifyResponse,
  parseNetlifyBody
};

