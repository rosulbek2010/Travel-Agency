'use strict';

const { hasSupabaseConfig, supabaseRest, netlifyResponse } = require('./_lib/shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return netlifyResponse(204, {}, event);
  if (event.httpMethod !== 'GET') return netlifyResponse(405, { ok: false, error: 'Method not allowed' }, event);

  const recipientEmail = process.env.CONTACT_RECIPIENT_EMAIL || 'rosulbekcode2010@gmail.com';
  const emailConfigured = Boolean(process.env.RESEND_API_KEY);

  if (!hasSupabaseConfig()) {
    return netlifyResponse(503, {
      ok: false,
      database: 'unconfigured',
      emailNotifications: emailConfigured,
      recipientEmail,
      error: 'SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in Netlify environment variables.'
    }, event);
  }

  try {
    const tours = await supabaseRest('tours?select=id&availability=eq.true');
    return netlifyResponse(200, {
      ok: true,
      database: 'supabase',
      toursCount: Array.isArray(tours) ? tours.length : 0,
      emailNotifications: emailConfigured,
      recipientEmail
    }, event);
  } catch (err) {
    return netlifyResponse(502, {
      ok: false,
      database: 'error',
      error: err.message
    }, event);
  }
};

