// Copies only the public files into dist/, which Cloudflare serves (npm run build runs this; see wrangler.jsonc).
// Anything not listed here (dev.py, feedback/, tools/, notes, READMEs) never ships.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';

const FILES = ['index.html', 'billing.html', 'credentialing.html', 'terms.html', 'site.css', 'home.js', 'plans.js',
  'demo.min.js', 'favicon.svg', 'robots.txt', 'share.jpg'];
const DIRS = ['assets', 'templates'];

await rm('dist', { recursive: true, force: true });
await mkdir('dist/admin', { recursive: true });
for (const f of FILES) await cp(f, `dist/${f}`);
for (const d of DIRS) await cp(d, `dist/${d}`, { recursive: true });
await cp('dev-feedback.js', 'dist/admin/feedback.js');   // served only through the signed-in /admin/ view

// Until launch the whole site tells search engines to stay away (preview). Remove the first block at launch.
await writeFile('dist/_headers', `/*
  X-Robots-Tag: noindex
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/admin/*
  Cache-Control: no-store
`);
console.log(`dist/ ready: ${FILES.length} files, ${DIRS.join(', ')}, admin/feedback.js, _headers`);
