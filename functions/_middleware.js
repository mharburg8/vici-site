// Every request passes here first. /admin and /admin/* go to the signed-in admin view (lib/admin.js); everything
// else is the public site, served unchanged.
import { handleAdmin } from '../lib/admin.js';

export async function onRequest(context) {
  const { pathname } = new URL(context.request.url);
  if (pathname === '/admin' || pathname.startsWith('/admin/')) return handleAdmin(context.request, context.env);
  return context.next();
}
