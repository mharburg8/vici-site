// Cloudflare Worker entry. Static files in dist/ are served by Cloudflare directly; only /admin and /admin/* run this
// code (wrangler.jsonc run_worker_first), which goes to the signed-in admin view in lib/admin.js.
import { handleAdmin } from '../lib/admin.js';

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/admin' || pathname.startsWith('/admin/')) return handleAdmin(request, env);
    return env.ASSETS.fetch(request);
  },
};
