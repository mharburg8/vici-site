// Local try-out of the signed-in admin view: node tools/admin_preview.mjs, then http://127.0.0.1:8091/admin/
// Runs the real lib/admin.js against dist/ with a made-up Access key and in-memory notes. Pretends you signed in
// as mark@example.com, so it listens on 127.0.0.1 only. Nothing here runs on Cloudflare.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { handleAdmin } from '../lib/admin.js';
import { makeSigner, memoryKV, folderAssets } from '../tests/helpers.mjs';

execFileSync('node', ['tools/dist.mjs'], { stdio: 'inherit' });
const TEAM = 'local.cloudflareaccess.com', AUD = 'local';
const signer = await makeSigner();
const env = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, ADMIN_EMAILS: 'mark@example.com', FEEDBACK: memoryKV(),
  ASSETS: folderAssets('dist') };
const getKeys = async () => [signer.jwk];

createServer(async (req, res) => {
  const url = `http://127.0.0.1:8091${req.url}`;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
  const path = new URL(url).pathname;
  let r;
  if (path === '/admin' || path.startsWith('/admin/')) {
    if (!req.url.includes('signed-out')) {   // what Cloudflare Access adds after sign-in
      headers.set('Cf-Access-Jwt-Assertion', await signer.sign({ aud: [AUD], iss: `https://${TEAM}`,
        email: 'mark@example.com', exp: Math.floor(Date.now() / 1000) + 600 }));
    }
    r = await handleAdmin(new Request(url, { method: req.method, headers,
      body: ['GET', 'HEAD'].includes(req.method) ? undefined : Buffer.concat(chunks) }), env, getKeys);
  } else {
    r = await env.ASSETS.fetch(new Request(url));
  }
  res.writeHead(r.status, Object.fromEntries(r.headers));
  res.end(Buffer.from(await r.arrayBuffer()));
}).listen(8091, '127.0.0.1', () => console.log('Admin preview: http://127.0.0.1:8091/admin/'));
