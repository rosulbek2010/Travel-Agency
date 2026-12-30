'use strict';

const { cleanStr, hasSupabaseConfig, supabaseRest, netlifyResponse } = require('./_lib/shared');

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return netlifyResponse(204, {}, event);
  if (event.httpMethod !== 'GET') return netlifyResponse(405, { ok: false, error: 'Method not allowed' }, event);

  if (!hasSupabaseConfig()) {
    return netlifyResponse(503, { ok: false, error: 'Database is not configured' }, event);
  }

  try {
    const qs = event.queryStringParameters || {};
    const category = cleanStr(qs.category || '', 40).toLowerCase();
    const slug = cleanStr(qs.slug || '', 80).toLowerCase();

    let query = 'tours?select=id,slug,tour_name,destination,description,price_uzs,duration,images,availability,category,is_featured&availability=eq.true&order=id.asc';
    if (slug) {
      query += `&slug=eq.${encodeURIComponent(slug)}`;
    } else if (category && category !== 'all') {
      query += `&category=ilike.*${encodeURIComponent(category)}*`;
    }

    const tours = await supabaseRest(query);
    return netlifyResponse(200, { ok: true, tours: Array.isArray(tours) ? tours : [] }, event);
  } catch (err) {
    return netlifyResponse(502, { ok: false, error: err.message }, event);
  }
};

