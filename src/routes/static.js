/**
 * 静态资源与 SPA 页面路由
 *
 * 前端是构建期产出的单页应用（ui/ → public/），设备/浏览器里所有页面都来自同一份 index.html。
 * 这里只负责三件事：
 * 1. 老地址（/html/xxx.html 等）301/302 到新路由；
 * 2. 页面级登录态与角色判断（未登录跳 /login，邮箱用户只允许 /mailbox）；
 * 3. 其余请求透传给 Workers Assets 静态资源层。
 *
 * 所有 /api/* 业务接口保持不变。
 * @module routes/static
 */

import { Hono } from 'hono';
import { resolveAuthPayload } from '../middleware/auth.js';

const LEGACY_REDIRECTS = {
  '/index.html': '/',
  '/login.html': '/login',
  '/admin.html': '/admin',
  '/mailbox.html': '/mailbox',
  '/mailboxes.html': '/mailboxes',
  '/html/app.html': '/',
  '/html/login.html': '/login',
  '/html/admin.html': '/admin',
  '/html/mailbox.html': '/mailbox',
  '/html/mailboxes.html': '/mailboxes',
  '/templates/loading.html': '/',
};

function jwtSecret(env) {
  return env.JWT_TOKEN || env.JWT_SECRET || '';
}

function isStrictAdmin(payload, env) {
  if (!payload) return false;
  if (payload.username === '__root__') return true;
  if (payload.role !== 'admin') return false;
  const adminName = String(env.ADMIN_NAME || 'admin').trim().toLowerCase();
  return String(payload.username || '').trim().toLowerCase() === adminName;
}

/** 从 Assets 取 index.html，并带上不缓存头，避免旧页面引用到已删除的哈希资源 */
async function serveIndex(c) {
  if (!c.env.ASSETS?.fetch) {
    return c.text('前端资源尚未构建，请先执行 npm run build', 503);
  }
  const indexUrl = new URL('/index.html', c.req.url);
  const resp = await c.env.ASSETS.fetch(
    new Request(indexUrl.toString(), { method: 'GET', headers: c.req.raw.headers })
  );
  const headers = new Headers(resp.headers);
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  return new Response(resp.body, { status: resp.status, headers });
}

function redirectToLogin(c) {
  const url = new URL(c.req.url);
  const target = `${url.pathname}${url.search}`;
  return c.redirect(`/login?redirect=${encodeURIComponent(target)}`, 302);
}

const router = new Hono();

// 旧版多页地址 → SPA 路由
// 注意：Hono 的 get(path, handler) 不接受路径数组（数组会被当成 handler 注册到当前默认路径 "/"），
// 所以这里逐条注册，避免把 "/" 弄坏。
for (const [from, to] of Object.entries(LEGACY_REDIRECTS)) {
  router.get(from, (c) => c.redirect(to, 301));
}

router.get('/login', async (c) => {
  const payload = await resolveAuthPayload(c.req.raw, jwtSecret(c.env));
  if (payload) return c.redirect(payload.role === 'mailbox' ? '/mailbox' : '/', 302);
  return serveIndex(c);
});

router.get('/', async (c) => {
  const payload = await resolveAuthPayload(c.req.raw, jwtSecret(c.env));
  if (payload?.role === 'mailbox') return c.redirect('/mailbox', 302);
  return serveIndex(c);
});

router.get('/mailbox', async (c) => {
  const payload = await resolveAuthPayload(c.req.raw, jwtSecret(c.env));
  if (!payload) return redirectToLogin(c);
  if (payload.role !== 'mailbox') return c.redirect('/', 302);
  return serveIndex(c);
});

for (const privilegedPath of ['/mailboxes', '/admin']) {
  router.get(privilegedPath, async (c) => {
    const payload = await resolveAuthPayload(c.req.raw, jwtSecret(c.env));
    if (!payload) return redirectToLogin(c);
    if (payload.role === 'mailbox') return c.redirect('/mailbox', 302);
    if (!isStrictAdmin(payload, c.env) && payload.role !== 'guest') {
      return c.redirect('/', 302);
    }
    return serveIndex(c);
  });
}

// 其它路径（/assets/*、/favicon.svg 等静态资源与未知路径）交给 Assets 层处理
router.get('*', async (c) => {
  if (!c.env.ASSETS?.fetch) return c.notFound();
  return c.env.ASSETS.fetch(c.req.raw);
});

export default router;
