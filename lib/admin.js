// Signed-in admin view of the site with the Feedback tool (Cloudflare Worker, called from src/worker.js).
//
// Cloudflare Access guards every /admin/* path at the edge (only the allowed emails get a sign-in code). This code
// checks Access's signed token again on every request (defence in depth) and fails closed when anything is missing.
//
//   /admin/<page>           the public page, with the Feedback tool added
//   /admin/feedback.js      the tool itself (static file, also behind Access)
//   GET  /admin/api/notes   open notes (all notes with ?all=1, for `python3 dev.py pull`)
//   POST /admin/api/feedback             save a note
//   POST /admin/api/notes/<id>/status    {"status": "done" | "open"}
//
// Settings (Worker > Settings > Variables and Secrets; see docs/ADMIN_FEEDBACK_SETUP.md):
//   ACCESS_TEAM_DOMAIN  e.g. vici.cloudflareaccess.com      ACCESS_AUD   the Access application's AUD tag
//   ADMIN_EMAILS        comma-separated emails allowed in    PULL_TOKEN_ID  the Access service token's Client ID
//   FEEDBACK            KV namespace binding where notes are stored
// Notes hold page text and comments only. Never client or patient details.

const MAX_BODY = 64 * 1024;
const KINDS = new Set(['text', 'look', 'move', 'bug', 'idea']);
const enc = new TextEncoder();

const json = (status, body) => new Response(JSON.stringify(body), {
  status,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
});

const b64url = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));

// ---------- Access token check ----------
let keyCache = { at: 0, keys: null, url: '' };
export async function fetchAccessKeys(teamDomain) {
  const url = `https://${teamDomain}/cdn-cgi/access/certs`;
  if (keyCache.keys && keyCache.url === url && Date.now() - keyCache.at < 3600_000) return keyCache.keys;
  const r = await fetch(url);
  if (!r.ok) throw new Error('certs unavailable');
  const { keys } = await r.json();
  keyCache = { at: Date.now(), keys, url };
  return keys;
}

// Returns {email} for a person, {service: true} for the pull token, or null.
export async function verifyAccess(request, env, getKeys = fetchAccessKeys) {
  const team = (env.ACCESS_TEAM_DOMAIN || '').trim();
  const aud = (env.ACCESS_AUD || '').trim();
  const allowed = (env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  if (!team || !aud) return null;
  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let header, claims;
  try {
    header = JSON.parse(new TextDecoder().decode(b64url(parts[0])));
    claims = JSON.parse(new TextDecoder().decode(b64url(parts[1])));
  } catch { return null; }
  if (header.alg !== 'RS256') return null;
  let keys;
  try { keys = await getKeys(team); } catch { return null; }
  const jwk = (keys || []).find(k => k.kid === header.kid);
  if (!jwk) return null;
  try {
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
    if (!ok) return null;
  } catch { return null; }
  const now = Math.floor(Date.now() / 1000);
  const auds = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  if (!auds.includes(aud)) return null;
  if (claims.iss !== `https://${team}`) return null;
  if (typeof claims.exp !== 'number' || claims.exp < now - 30) return null;
  if (typeof claims.nbf === 'number' && claims.nbf > now + 30) return null;
  if (claims.email) {
    const email = String(claims.email).toLowerCase();
    return allowed.includes(email) ? { email } : null;
  }
  const pullId = (env.PULL_TOKEN_ID || '').trim();
  if (pullId && claims.common_name === pullId) return { service: true };
  return null;
}

// ---------- notes (KV) ----------
const clip = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

async function allNotes(kv) {
  const out = [];
  let cursor;
  do {
    const page = await kv.list({ prefix: 'note:', cursor });
    for (const k of page.keys) {
      const v = await kv.get(k.name);
      if (v) { try { out.push(JSON.parse(v)); } catch {} }
    }
    cursor = page.list_complete ? undefined : page.cursor;
  } while (cursor);
  return out.sort((a, b) => a.id - b.id);
}

async function createNote(request, kv, who) {
  const size = Number(request.headers.get('Content-Length') || 0);
  const raw = await request.text();
  if (!raw || raw.length > MAX_BODY || size > MAX_BODY) return json(413, { error: 'note too large' });
  let data;
  try { data = JSON.parse(raw); } catch { return json(400, { error: 'bad JSON' }); }
  if (!data || typeof data !== 'object') return json(400, { error: 'bad JSON' });
  const note = clip(data.note, 4000).trim();
  const kind = KINDS.has(data.kind) ? data.kind : 'idea';
  const newText = clip(data.new_text, 4000);
  if (!note && !newText.trim()) return json(400, { error: 'write what to change' });
  const el = data.element && typeof data.element === 'object' ? data.element : null;
  const id = (Number(await kv.get('seq')) || 0) + 1;
  await kv.put('seq', String(id));
  const record = {
    id,
    status: 'open',
    at: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
    by: who.email || '',
    page: clip(data.page, 200),
    kind,
    note,
    new_text: kind === 'text' ? newText : '',
    viewport: clip(data.viewport, 20),
    element: el ? {
      selector: clip(el.selector, 600),
      section: clip(el.section, 100),
      tag: clip(el.tag, 20),
      text: clip(el.text, 1000),
      html: clip(el.html, 1500),
    } : null,
  };
  await kv.put(`note:${String(id).padStart(6, '0')}`, JSON.stringify(record));
  return json(201, { id });
}

async function setStatus(request, kv, id) {
  let data;
  try { data = await request.json(); } catch { return json(400, { error: 'bad JSON' }); }
  if (!data || !['done', 'open'].includes(data.status)) return json(400, { error: 'status must be done or open' });
  const key = `note:${String(id).padStart(6, '0')}`;
  const v = await kv.get(key);
  if (!v) return json(404, { error: 'no such note' });
  const rec = JSON.parse(v);
  rec.status = data.status;
  await kv.put(key, JSON.stringify(rec));
  return json(200, { id: rec.id, status: rec.status });
}

// ---------- pages ----------
const WIDGET = '<script src="/admin/feedback.js" data-api="/admin/api" data-prefix="/admin/" defer></script>\n';

async function assetFetch(env, origin, path) {
  let r = await env.ASSETS.fetch(new Request(origin + path));
  // Cloudflare answers /billing.html with a redirect to /billing; follow it inside the site only.
  for (let i = 0; i < 3 && r.status >= 300 && r.status < 400; i++) {
    const loc = r.headers.get('Location');
    if (!loc) break;
    const next = new URL(loc, origin + path);
    if (next.origin !== origin) break;
    r = await env.ASSETS.fetch(new Request(next.href));
  }
  return r;
}

export async function handleAdmin(request, env, getKeys = fetchAccessKeys) {
  const url = new URL(request.url);
  const who = await verifyAccess(request, env, getKeys);
  if (!who) return json(403, { error: 'sign in through Cloudflare Access' });

  const path = url.pathname;
  if (path === '/admin') return Response.redirect(url.origin + '/admin/', 302);

  if (path.startsWith('/admin/api/')) {
    if (!env.FEEDBACK) return json(500, { error: 'notes storage not set up' });
    const sub = path.slice('/admin/api'.length);
    if (request.method === 'GET' && sub === '/notes') {
      const notes = await allNotes(env.FEEDBACK);
      return json(200, url.searchParams.get('all') === '1' ? notes : notes.filter(n => n.status === 'open'));
    }
    if (request.method === 'POST') {
      // A custom header can't be sent cross-site without a CORS preflight, which this API never grants.
      if (request.headers.get('X-Vici-Feedback') !== '1') return json(403, { error: 'missing X-Vici-Feedback header' });
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) return json(403, { error: 'wrong origin' });
      if (sub === '/feedback' && who.email) return createNote(request, env.FEEDBACK, who);
      const m = sub.match(/^\/notes\/(\d{1,6})\/status$/);
      if (m) return setStatus(request, env.FEEDBACK, Number(m[1]));
    }
    return json(404, { error: 'not found' });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') return json(405, { error: 'method not allowed' });
  if (path === '/admin/feedback.js') return env.ASSETS.fetch(request);

  let rest = path.slice('/admin'.length) || '/';
  if (rest.includes('..')) return json(400, { error: 'bad path' });
  const r = await assetFetch(env, url.origin, rest);
  const type = r.headers.get('Content-Type') || '';
  if (!r.ok || !type.includes('text/html')) return r;
  let html = await r.text();
  html = html.includes('</body>') ? html.replace('</body>', WIDGET + '</body>') : html + WIDGET;
  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  });
}
