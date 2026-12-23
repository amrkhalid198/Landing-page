// Cloudflare Pages Function mirror of api/events.js (privacy-limited aggregate interaction logs only).
const names = new Set(['cta_click', 'plan_select', 'payment_click', 'receipt_click', 'review_open', 'review_prepare']);
const values = {
  plan: new Set(['standard', 'vip']),
  method: new Set(['card', 'vodafone', 'instapay']),
  placement: new Set(['hero', 'header', 'mobile-sticky', 'footer'])
};
const allowedKeys = new Set(['name', ...Object.keys(values), 'utm_source', 'utm_medium', 'utm_campaign']);
const baseHeaders = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

export async function onRequest(context) {
  const { request } = context;
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...baseHeaders, Allow: 'POST' } });
  }
  if (request.headers.get('dnt') === '1' || request.headers.get('sec-gpc') === '1') {
    return new Response(null, { status: 204, headers: baseHeaders });
  }
  const host = request.headers.get('host');
  if (!host || request.headers.get('origin') !== `https://${host}`) {
    return new Response(null, { status: 403, headers: baseHeaders });
  }
  if (!String(request.headers.get('content-type') || '').startsWith('application/json')) {
    return new Response(null, { status: 415, headers: baseHeaders });
  }
  const raw = await request.text();
  if (raw.length > 1024) return new Response(null, { status: 413, headers: baseHeaders });
  let body;
  try { body = JSON.parse(raw); } catch { return new Response(null, { status: 400, headers: baseHeaders }); }
  if (!body || typeof body !== 'object' || Array.isArray(body) || !names.has(body.name)) {
    return new Response(null, { status: 400, headers: baseHeaders });
  }
  if (Object.keys(body).some(k => !allowedKeys.has(k))) {
    return new Response(null, { status: 400, headers: baseHeaders });
  }
  const event = { name: body.name };
  for (const [key, allowed] of Object.entries(values)) {
    if (body[key] !== undefined) {
      if (!allowed.has(body[key])) return new Response(null, { status: 400, headers: baseHeaders });
      event[key] = body[key];
    }
  }
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign']) {
    if (body[key] !== undefined) {
      if (typeof body[key] !== 'string' || !/^[a-zA-Z0-9._ -]{1,64}$/.test(body[key])) {
        return new Response(null, { status: 400, headers: baseHeaders });
      }
      event[key] = body[key];
    }
  }
  console.info(JSON.stringify({ type: 'landing_event', event }));
  return new Response(null, { status: 204, headers: baseHeaders });
}
