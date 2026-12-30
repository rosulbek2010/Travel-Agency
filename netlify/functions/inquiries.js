'use strict';

const crypto = require('node:crypto');
const {
  validateInquiryInput,
  computeDedupeHash,
  hasSupabaseConfig,
  supabaseRest,
  sendNotificationEmail,
  netlifyResponse,
  parseNetlifyBody
} = require('./_lib/shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return netlifyResponse(204, {}, event);
  if (event.httpMethod !== 'POST') return netlifyResponse(405, { ok: false, error: 'Method not allowed' }, event);

  if (!hasSupabaseConfig()) {
    return netlifyResponse(503, { ok: false, error: 'Database is not configured' }, event);
  }

  try {
    const body = parseNetlifyBody(event);
    const check = validateInquiryInput(body);
    if (!check.ok) {
      return netlifyResponse(400, { ok: false, error: 'Validation failed', fields: check.fields }, event);
    }

    const d = check.data;
    const dedupeHash = computeDedupeHash('inquiry', d.phone, d.destination || d.sourcePage, d.travelDate);

    // Duplicate submission protection
    const existing = await supabaseRest(`contact_inquiries?select=id,reference&dedupe_hash=eq.${encodeURIComponent(dedupeHash)}&limit=1`);
    if (Array.isArray(existing) && existing.length > 0) {
      return netlifyResponse(409, {
        ok: false,
        error: 'Duplicate inquiry detected. Please wait before resubmitting.',
        reference: existing[0].reference
      }, event);
    }

    const reference = 'INQ-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const inserted = await supabaseRest('contact_inquiries', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: {
        reference,
        customer_name: d.customerName,
        email: d.email,
        phone: d.phone,
        destination: d.destination,
        travel_date: d.travelDate,
        travelers_count: d.travelersCount,
        budget_tier: d.budgetTier,
        message: d.message,
        source_page: d.sourcePage,
        preferred_language: d.preferredLanguage,
        status: 'new',
        dedupe_hash: dedupeHash
      }
    });

    const record = Array.isArray(inserted) ? inserted[0] : inserted;
    const emailResult = await sendNotificationEmail({
      subject: `Yangi aloqa soʻrovi — ${record.reference}`,
      rows: [
        ['Ariza kodi', record.reference],
        ['Manba sahifa', d.sourcePage],
        ['Mijoz', d.customerName],
        ['Telefon', d.phone],
        ['Email', d.email || '—'],
        ['Yoʻnalish', d.destination || '—'],
        ['Sana', d.travelDate || '—'],
        ['Sayohatchilar', d.travelersCount || '—'],
        ['Byudjet', d.budgetTier || '—'],
        ['Til', d.preferredLanguage],
        ['Xabar', d.message || '—']
      ]
    });

    return netlifyResponse(201, {
      ok: true,
      id: record.id,
      reference: record.reference,
      status: record.status,
      submittedAt: record.submitted_at,
      emailNotificationSent: emailResult.sent
    }, event);
  } catch (err) {
    return netlifyResponse(err.status || 500, {
      ok: false,
      error: err.status && err.status < 500 ? err.message : 'Internal server error'
    }, event);
  }
};

