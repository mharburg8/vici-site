// Test stand-ins for Cloudflare: a signing key like Access's, in-memory KV, and static files.
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

export async function makeSigner(kid = 'k' + Math.random().toString(36).slice(2, 8)) {
  const pair = await crypto.subtle.generateKey(
    { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true, ['sign', 'verify']);
  const jwk = { ...(await crypto.subtle.exportKey('jwk', pair.publicKey)), kid, alg: 'RS256' };
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  return {
    jwk,
    async sign(claims) {
      const head = b64({ alg: 'RS256', kid, typ: 'JWT' });
      const body = b64(claims);
      const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', pair.privateKey, new TextEncoder().encode(`${head}.${body}`));
      return `${head}.${body}.${Buffer.from(sig).toString('base64url')}`;
    },
  };
}

export function memoryKV() {
  const m = new Map();
  return {
    async get(k) { return m.has(k) ? m.get(k) : null; },
    async put(k, v) { m.set(k, String(v)); },
    async list({ prefix = '' } = {}) {
      return { keys: [...m.keys()].filter(k => k.startsWith(prefix)).sort().map(name => ({ name })), list_complete: true };
    },
    size() { return [...m.keys()].filter(k => k.startsWith('note:')).length; },
  };
}

// Tiny stand-in for the test pages.
export function fakeAssets() {
  const files = {
    '/': ['text/html', '<html><body>HOME</body></html>'],
    '/billing': ['text/html', '<html><body>BILLING</body></html>'],
    '/site.css': ['text/css', 'body{}'],
    '/admin/feedback.js': ['text/javascript', '/* tool */'],
  };
  return {
    async fetch(request) {
      const { pathname } = new URL(request.url);
      if (pathname.endsWith('.html')) {
        const pretty = pathname === '/index.html' ? '/' : pathname.slice(0, -5);
        return new Response(null, { status: 308, headers: { Location: pretty } });
      }
      const f = files[pathname];
      return f ? new Response(f[1], { headers: { 'Content-Type': f[0] } }) : new Response('nf', { status: 404 });
    },
  };
}

// Serves a real folder the way Pages does (pretty URLs), for the local admin preview.
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.json': 'application/json', '.txt': 'text/plain',
  '.woff2': 'font/woff2' };
export function folderAssets(dir) {
  return {
    async fetch(request) {
      let { pathname } = new URL(request.url);
      pathname = decodeURIComponent(pathname);
      if (pathname.endsWith('.html')) {
        const pretty = pathname === '/index.html' ? '/' : pathname.slice(0, -5);
        return new Response(null, { status: 308, headers: { Location: pretty } });
      }
      let file = normalize(join(dir, pathname));
      if (!file.startsWith(normalize(dir))) return new Response('nf', { status: 404 });
      try {
        if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
      } catch {
        file += '.html';
      }
      try {
        return new Response(await readFile(file), { headers: { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' } });
      } catch { return new Response('Not found', { status: 404 }); }
    },
  };
}
