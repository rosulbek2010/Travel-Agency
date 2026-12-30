'use strict';

const crypto = require('node:crypto');
const {
  validateBookingInput,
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
    const check = validateBookingInput(body);
    if (!check.ok) {
      return netlifyResponse(400, { ok: false, error: 'Validation failed', fields: check.fields }, event);
    }

    const d = check.data;
    const dedupeHash = computeDedupeHash('booking', d.phone, d.selectedTourSlug || d.selectedTourName, d.travelDate);

    // Duplicate submission protection
    const existing = await supabaseRest(`bookings?select=id,reference&dedupe_hash=eq.${encodeURIComponent(dedupeHash)}&limit=1`);
    if (Array.isArray(existing) && existing.length > 0) {
      return netlifyResponse(409, {
        ok: false,
        error: 'Duplicate booking submission detected. Please wait before resubmitting.',
        reference: existing[0].reference
      }, event);
    }

    // Resolve tour relationship if slug matches
    let tourId = null;
    let resolvedTourName = d.selectedTourName;
    if (d.selectedTourSlug) {
      const tours = await supabaseRest(`tours?select=id,tour_name&slug=eq.${encodeURIComponent(d.selectedTourSlug)}&limit=1`);
      if (Array.isArray(tours) && tours.length > 0) {
        tourId = tours[0].id;
        if (!resolvedTourName) resolvedTourName = tours[0].tour_name;
      }
    }

    const reference = 'BK-' + crypto.randomBytes(3).toString('hex').toUpperCase();
    const inserted = await supabaseRest('bookings', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: {
        reference,
        tour_id: tourId,
        selected_tour_slug: d.selectedTourSlug,
        selected_tour_name: resolvedTourName || d.selectedTourSlug,
        customer_name: d.customerName,
        email: d.email,
        phone: d.phone,
        travelers_count: d.travelersCount,
        travel_date: d.travelDate,
        additional_message: d.additionalMessage,
        booking_status: 'pending',
        preferred_language: d.preferredLanguage,
        dedupe_hash: dedupeHash
      }
    });

    const record = Array.isArray(inserted) ? inserted[0] : inserted;
    const emailResult = await sendNotificationEmail({
      subject: `Yangi tur buyurtmasi — ${record.reference}`,
      rows: [
        ['Ariza kodi', record.reference],
        ['Tanlangan tur', resolvedTourName || d.selectedTourSlug],
        ['Mijoz', d.customerName],
        ['Telefon', d.phone],
        ['Email', d.email || '—'],
        ['Sayohatchilar', d.travelersCount],
        ['Sana', d.travelDate || '—'],
        ['Til', d.preferredLanguage],
        ['Izoh', d.additionalMessage || '—']
      ]
    });

    return netlifyResponse(201, {
      ok: true,
      id: record.id,
      reference: record.reference,
      status: record.booking_status,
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

