// Run: node --test tests/
// The signed-in admin view: who gets in, what's refused, and that notes save and come back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { handleAdmin, verifyAccess } from '../lib/admin.js';
import { makeSigner, memoryKV, fakeAssets } from './helpers.mjs';

const TEAM = 'vici-test.cloudflareaccess.com';
const AUD = 'aud-123';
const signer = await makeSigner();
const other = await makeSigner();   // a key Access never published
const getKeys = async () => [signer.jwk];

const env = (extra = {}) => ({
  ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ADMIN_EMAILS: 'mark@example.com, victoria@example.com',
  PULL_TOKEN_ID: 'pull-id.access', FEEDBACK: memoryKV(), ASSETS: fakeAssets(), ...extra,
});
const claims = (extra = {}) => ({
  aud: [AUD], iss: `https://${TEAM}`, email: 'mark@example.com',
  exp: Math.floor(Date.now() / 1000) + 600, iat: Math.floor(Date.now() / 1000), ...extra,
});
const req = async (path, { token, method = 'GET', body, headers = {} } = {}) => new Request(`https://site.test${path}`, {
  method,
  headers: { ...(token ? { 'Cf-Access-Jwt-Assertion': token } : {}), ...headers },
  body: body === undefined ? undefined : JSON.stringify(body),
});
const post = (path, token, body, headers = { 'X-Vici-Feedback': '1', 'Content-Type': 'application/json' }) =>
  req(path, { token, method: 'POST', body, headers });

test('signed-in admin sees a page with the Feedback tool added', async () => {
  const e = env();
  const r = await handleAdmin(await req('/admin/billing.html', { token: await signer.sign(claims()) }), e, getKeys);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /<script src="\/admin\/feedback.js" data-api="\/admin\/api"/);
  assert.equal(r.headers.get('X-Robots-Tag'), 'noindex');
});

test('/admin/ shows the home page; non-HTML files pass through untouched', async () => {
  const e = env();
  const t = await signer.sign(claims());
  assert.match(await (await handleAdmin(await req('/admin/', { token: t }), e, getKeys)).text(), /HOME/);
  const css = await handleAdmin(await req('/admin/site.css', { token: t }), e, getKeys);
  assert.equal(await css.text(), 'body{}');
});

test('no token, forged token, wrong audience, expired, unknown email: all refused', async () => {
  const e = env();
  const cases = {
    none: undefined,
    forged: await other.sign(claims()),
    wrongAud: await signer.sign(claims({ aud: ['someone-else'] })),
    wrongIssuer: await signer.sign(claims({ iss: 'https://evil.cloudflareaccess.com' })),
    expired: await signer.sign(claims({ exp: Math.floor(Date.now() / 1000) - 120 })),
    stranger: await signer.sign(claims({ email: 'stranger@example.com' })),
    garbage: 'not.a.token',
    algNone: 'eyJhbGciOiJub25lIn0.' + Buffer.from(JSON.stringify(claims())).toString('base64url') + '.',
  };
  for (const [name, token] of Object.entries(cases)) {
    for (const path of ['/admin/', '/admin/api/notes', '/admin/feedback.js']) {
      const r = await handleAdmin(await req(path, { token }), e, getKeys);
      assert.equal(r.status, 403, `${name} ${path}`);
    }
    const p = await handleAdmin(await post('/admin/api/feedback', token, { note: 'x', page: 'index.html' }), e, getKeys);
    assert.equal(p.status, 403, `${name} POST`);
  }
  assert.equal(e.FEEDBACK.size(), 0, 'nothing saved');
});

test('fails closed when settings are missing', async () => {
  for (const missing of ['ACCESS_TEAM_DOMAIN', 'ACCESS_AUD', 'ADMIN_EMAILS']) {
    const e = env({ [missing]: '' });
    const r = await handleAdmin(await req('/admin/', { token: await signer.sign(claims()) }), e, getKeys);
    assert.equal(r.status, 403, missing);
  }
});

test('save a note, see it as open, mark it done', async () => {
  const e = env();
  const t = await signer.sign(claims());
  const body = { page: 'billing.html', kind: 'text', note: 'shorter', new_text: 'New words', viewport: '1440x900',
    element: { selector: '#hero h1', section: 'hero', tag: 'h1', text: 'Old words', html: '<h1>Old words</h1>' } };
  const r = await handleAdmin(await post('/admin/api/feedback', t, body), e, getKeys);
  assert.equal(r.status, 201);
  assert.deepEqual(await r.json(), { id: 1 });
  const r2 = await handleAdmin(await post('/admin/api/feedback', t, { page: 'index.html', note: 'second' }), e, getKeys);
  assert.deepEqual(await r2.json(), { id: 2 });

  const open = await (await handleAdmin(await req('/admin/api/notes', { token: t }), e, getKeys)).json();
  assert.equal(open.length, 2);
  assert.equal(open[0].by, 'mark@example.com');
  assert.equal(open[0].new_text, 'New words');
  assert.equal(open[1].kind, 'idea');

  const d = await handleAdmin(await post('/admin/api/notes/1/status', t, { status: 'done' }), e, getKeys);
  assert.equal(d.status, 200);
  const after = await (await handleAdmin(await req('/admin/api/notes', { token: t }), e, getKeys)).json();
  assert.deepEqual(after.map(n => n.id), [2]);
  const all = await (await handleAdmin(await req('/admin/api/notes?all=1', { token: t }), e, getKeys)).json();
  assert.deepEqual(all.map(n => [n.id, n.status]), [[1, 'done'], [2, 'open']]);
});

test('bad input is refused', async () => {
  const e = env();
  const t = await signer.sign(claims());
  assert.equal((await handleAdmin(await post('/admin/api/feedback', t, { page: 'index.html', note: '  ' }), e, getKeys)).status, 400);
  assert.equal((await handleAdmin(await post('/admin/api/feedback', t, { note: 'x'.repeat(70000) }), e, getKeys)).status, 413);
  assert.equal((await handleAdmin(await post('/admin/api/notes/1/status', t, { status: 'deleted' }), e, getKeys)).status, 400);
  assert.equal((await handleAdmin(await post('/admin/api/notes/99/status', t, { status: 'done' }), e, getKeys)).status, 404);
  const bad = new Request('https://site.test/admin/api/feedback', { method: 'POST', body: '{nope',
    headers: { 'Cf-Access-Jwt-Assertion': t, 'X-Vici-Feedback': '1' } });
  assert.equal((await handleAdmin(bad, e, getKeys)).status, 400);
  assert.equal((await handleAdmin(await req('/admin/api/feedback', { token: t, method: 'PUT' }), e, getKeys)).status, 404);
});

test('cross-site requests are refused (no custom header, or another origin)', async () => {
  const e = env();
  const t = await signer.sign(claims());
  const noHeader = await post('/admin/api/feedback', t, { note: 'x' }, { 'Content-Type': 'text/plain' });
  assert.equal((await handleAdmin(noHeader, e, getKeys)).status, 403);
  const wrongOrigin = await post('/admin/api/feedback', t, { note: 'x' },
    { 'X-Vici-Feedback': '1', Origin: 'https://evil.test' });
  assert.equal((await handleAdmin(wrongOrigin, e, getKeys)).status, 403);
  assert.equal(e.FEEDBACK.size(), 0);
});

test('the pull token can read and close notes but not write new ones', async () => {
  const e = env();
  const svc = await signer.sign(claims({ email: undefined, common_name: 'pull-id.access' }));
  assert.equal((await handleAdmin(await req('/admin/api/notes?all=1', { token: svc }), e, getKeys)).status, 200);
  assert.equal((await handleAdmin(await post('/admin/api/feedback', svc, { note: 'x' }), e, getKeys)).status, 404);
  const wrongSvc = await signer.sign(claims({ email: undefined, common_name: 'another-token.access' }));
  assert.equal((await handleAdmin(await req('/admin/api/notes', { token: wrongSvc }), e, getKeys)).status, 403);
  // No PULL_TOKEN_ID set: no service token gets in.
  const e2 = env({ PULL_TOKEN_ID: '' });
  assert.equal(await verifyAccess(await req('/admin/', { token: svc }), e2, getKeys), null);
});

test('paths cannot climb out of the site', async () => {
  const e = env();
  const t = await signer.sign(claims());
  const r = await handleAdmin(new Request('https://site.test/admin/..%2f..%2fetc', { headers: { 'Cf-Access-Jwt-Assertion': t } }), e, getKeys);
  assert.notEqual(r.status, 200);
});
