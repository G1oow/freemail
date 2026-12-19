import type { EmailItem, Mailbox, SentDetail, UserItem } from "../lib/types";

/**
 * 访客（role === "guest"）演示模式的内存模拟后端。
 * 与后端路由保持相同路径与响应形状，所有改动只存在浏览器内存里，刷新即丢失。
 */
type MockState = {
  domains: string[];
  mailboxes: Mailbox[];
  emailsByMailbox: Map<string, EmailItem[]>;
  sentByMailbox: Map<string, SentDetail[]>;
  users: UserItem[];
  nextMailboxId: number;
  nextEmailId: number;
  nextUserId: number;
};

const state: MockState = {
  domains: ["example.com"],
  mailboxes: [],
  emailsByMailbox: new Map(),
  sentByMailbox: new Map(),
  users: [
    { id: 1, username: "demo-admin", role: "admin", mailbox_limit: 9999, can_send: 1, mailbox_count: 2, created_at: "2024-01-01 00:00:00" },
    { id: 2, username: "demo-user", role: "user", mailbox_limit: 10, can_send: 1, mailbox_count: 1, created_at: "2024-01-02 00:00:00" },
    { id: 3, username: "demo-readonly", role: "user", mailbox_limit: 5, can_send: 0, mailbox_count: 0, created_at: "2024-01-03 00:00:00" },
  ],
  nextMailboxId: 100,
  nextEmailId: 10000,
  nextUserId: 4,
};

function utcStamp(ms: number): string {
  return new Date(ms).toISOString().replace("T", " ").slice(0, 19);
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function errorResponse(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function pickSyllable(list: string[]): string {
  return list[Math.floor(Math.random() * list.length)] ?? "";
}

function mockGenerateLocal(length: number): string {
  const syllables = ["al", "an", "ar", "er", "in", "on", "en", "la", "le", "li", "lo", "ra", "re", "ri", "ma", "me", "mi", "na", "ne", "ni", "ta", "te", "ti", "sa", "se", "si"];
  const target = Math.max(4, Math.min(30, Number(length) || 8));
  let word = "";
  let guard = 0;
  while (word.length < target && guard < 30) {
    guard += 1;
    word += pickSyllable(syllables);
  }
  return word.slice(0, target);
}

function buildMockEmails(count = 6): EmailItem[] {
  const now = Date.now();
  const templates = [
    (code: string) => `您的验证码为 ${code}，5 分钟内有效`,
    (code: string) => `Your verification code is ${code}. It expires in 5 minutes`,
    (code: string) => `One-time code: ${code}`,
    (code: string) => `安全验证 · 验证码 ${code}`,
    (code: string) => `Login code is ${code}`,
  ];
  return Array.from({ length: count }).map((_, i) => {
    const code = String(100000 + ((i * 7919) % 900000));
    return {
      id: state.nextEmailId + i,
      sender: `demo${i}@example.com`,
      to_addrs: "demo@example.com",
      subject: (templates[i % templates.length] ?? templates[0]!)(code),
      received_at: utcStamp(now - i * 600000),
      is_read: i > 1 ? 1 : 0,
      preview: `这是一封演示邮件的预览内容，验证码：${code}`,
      verification_code: code,
    };
  });
}

function buildMockEmailDetail(id: number): SentDetail & { verification_code?: string | null } {
  const code = String(100000 + ((Math.abs(id) * 7919) % 900000));
  return {
    id,
    sender: "noreply@example.com",
    to_addrs: "demo@example.com",
    subject: `演示邮件 #${id}（验证码 ${code}）`,
    received_at: utcStamp(Date.now()),
    is_read: 1,
    content: `这是演示模式下的邮件内容。\n\n您的验证码是：${code}\n\n请勿将此验证码告诉他人。`,
    html_content: `<p>这是演示模式下的邮件内容。</p><p><strong>您的验证码是：${code}</strong></p><p>请勿将此验证码告诉他人。</p>`,
    verification_code: code,
  };
}

function seedMailboxes(): void {
  if (state.mailboxes.length > 0) return;
  const now = Date.now();
  state.mailboxes = Array.from({ length: 6 }).map((_, i) => ({
    id: i + 1,
    address: `demo${i + 1}@${state.domains[i % state.domains.length]}`,
    created_at: utcStamp(now - i * 86400000),
    is_pinned: i < 2 ? 1 : 0,
    password_is_default: 1,
    can_login: i === 0 ? 1 : 0,
    forward_to: i === 0 ? "backup@example.com" : null,
    is_favorite: i < 2 ? 1 : 0,
  }));
}

function ensureEmails(mailbox: string): EmailItem[] {
  let list = state.emailsByMailbox.get(mailbox);
  if (!list) {
    list = buildMockEmails(6);
    state.emailsByMailbox.set(mailbox, list);
  }
  return list;
}

function ensureSent(mailbox: string): SentDetail[] {
  let list = state.sentByMailbox.get(mailbox);
  if (!list) {
    const now = Date.now();
    list = [
      {
        id: 9001,
        from_addr: mailbox,
        recipients: "friend@example.com",
        subject: "演示模式发件记录",
        created_at: utcStamp(now - 3600000),
        status: "delivered",
        provider: "demo",
        text_content: "这是一条演示模式下的发件记录，仅用于展示列表与详情。",
        html_content: "<p>这是一条演示模式下的发件记录，仅用于展示列表与详情。</p>",
      },
      {
        id: 9002,
        from_addr: mailbox,
        recipients: "team@example.com",
        subject: "定时发送示例",
        created_at: utcStamp(now - 7200000),
        status: "queued",
        provider: "demo",
        text_content: "排队的演示邮件。",
        html_content: "<p>排队的演示邮件。</p>",
      },
    ];
    state.sentByMailbox.set(mailbox, list);
  }
  return list;
}

async function readBody(init?: RequestInit): Promise<Record<string, unknown>> {
  if (!init?.body || typeof init.body !== "string") return {};
  try {
    const parsed: unknown = JSON.parse(init.body);
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

export async function mockFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const url = new URL(rawUrl, "http://demo.local");
  const path = url.pathname;
  const method = (init?.method ?? "GET").toUpperCase();
  const body = await readBody(init);

  seedMailboxes();

  if (path === "/api/session" && method === "GET") {
    return jsonResponse({ authenticated: true, role: "guest", username: "guest" });
  }
  if (path === "/api/logout" && method === "POST") {
    return jsonResponse({ success: true });
  }
  if (path === "/api/domains" && method === "GET") {
    return jsonResponse(state.domains);
  }
  if (path === "/api/user/quota" && method === "GET") {
    return jsonResponse({ limit: 999, used: state.mailboxes.length, remaining: 999 - state.mailboxes.length });
  }
  if (path === "/api/generate" && method === "GET") {
    const len = Number(url.searchParams.get("length") || 8);
    const domain = state.domains[Number(url.searchParams.get("domainIndex") || 0)] ?? state.domains[0];
    const address = `${mockGenerateLocal(len)}@${domain}`;
    state.mailboxes.unshift({
      id: state.nextMailboxId++,
      address,
      created_at: utcStamp(Date.now()),
      is_pinned: 0,
      password_is_default: 1,
      can_login: 0,
      forward_to: null,
      is_favorite: 0,
    });
    return jsonResponse({ email: address, expires: Date.now() + 3600000 });
  }
  if (path === "/api/create" && method === "POST") {
    const local = String(body.local ?? "").trim();
    if (!/^[A-Za-z0-9._-]{1,64}$/.test(local)) return errorResponse("非法用户名", 400);
    const domain = state.domains[Number(body.domainIndex) || 0] ?? state.domains[0];
    const address = `${local}@${domain}`;
    if (state.mailboxes.some((m) => m.address === address)) return errorResponse("邮箱地址已存在", 409);
    state.mailboxes.unshift({
      id: state.nextMailboxId++,
      address,
      created_at: utcStamp(Date.now()),
      is_pinned: 0,
      password_is_default: 1,
      can_login: 0,
      forward_to: null,
      is_favorite: 0,
    });
    return jsonResponse({ email: address, expires: Date.now() + 3600000 });
  }
  if (path === "/api/mailboxes" && method === "GET") {
    let result = [...state.mailboxes];
    const q = url.searchParams.get("q")?.toLowerCase();
    if (q) result = result.filter((m) => m.address.toLowerCase().includes(q));
    const domain = url.searchParams.get("domain");
    if (domain) result = result.filter((m) => m.address.endsWith(`@${domain}`));
    const login = url.searchParams.get("login");
    if (login === "allowed" || login === "true" || login === "1") result = result.filter((m) => m.can_login);
    if (login === "denied" || login === "false" || login === "0") result = result.filter((m) => !m.can_login);
    const favorite = url.searchParams.get("favorite");
    if (favorite === "favorite" || favorite === "true" || favorite === "1") result = result.filter((m) => m.is_favorite);
    if (favorite === "not-favorite" || favorite === "false" || favorite === "0") result = result.filter((m) => !m.is_favorite);
    const forward = url.searchParams.get("forward");
    if (forward === "has-forward" || forward === "true" || forward === "1") result = result.filter((m) => m.forward_to);
    if (forward === "no-forward" || forward === "false" || forward === "0") result = result.filter((m) => !m.forward_to);
    result.sort((a, b) => {
      if (Boolean(a.is_pinned) !== Boolean(b.is_pinned)) return a.is_pinned ? -1 : 1;
      return new Date(b.created_at ?? 0).getTime() - new Date(a.created_at ?? 0).getTime();
    });
    const page = Number(url.searchParams.get("page") || 1);
    const size = Number(url.searchParams.get("size") || 20);
    const total = result.length;
    const start = (page - 1) * size;
    return jsonResponse({ list: result.slice(start, start + size), total });
  }
  if (path === "/api/mailboxes" && method === "DELETE") {
    return errorResponse("演示模式不可操作", 403);
  }
  if (path === "/api/mailbox/info" && method === "GET") {
    const address = url.searchParams.get("address") ?? "";
    const mailbox = state.mailboxes.find((m) => m.address === address);
    if (!mailbox) {
      return jsonResponse({ id: null, address, is_favorite: false, forward_to: null, can_login: false });
    }
    return jsonResponse({
      id: mailbox.id,
      address: mailbox.address,
      is_favorite: Boolean(mailbox.is_favorite),
      forward_to: mailbox.forward_to ?? null,
      can_login: Boolean(mailbox.can_login),
      password_is_default: Boolean(mailbox.password_is_default),
    });
  }
  if (path === "/api/mailboxes/pin" && method === "POST") {
    const address = url.searchParams.get("address") ?? String(body.address ?? "");
    const mailbox = state.mailboxes.find((m) => m.address === address);
    if (!mailbox) return errorResponse("邮箱不存在", 404);
    mailbox.is_pinned = mailbox.is_pinned ? 0 : 1;
    return jsonResponse({ success: true, is_pinned: mailbox.is_pinned });
  }
  if (
    (path === "/api/mailboxes/reset-password" || path === "/api/mailboxes/change-password" || path === "/api/mailboxes/toggle-login") &&
    method === "POST"
  ) {
    if (path === "/api/mailboxes/toggle-login") {
      const address = String(body.address ?? "");
      const mailbox = state.mailboxes.find((m) => m.address === address);
      if (!mailbox) return errorResponse("邮箱不存在", 404);
      mailbox.can_login = body.can_login ? 1 : 0;
      return jsonResponse({ success: true, can_login: mailbox.can_login });
    }
    return errorResponse("演示模式不可操作", 403);
  }
  if (path === "/api/mailboxes/batch-toggle-login" && method === "POST") {
    const addresses = Array.isArray(body.addresses) ? body.addresses.map(String) : [];
    const canLogin = body.can_login ? 1 : 0;
    let count = 0;
    for (const addr of addresses) {
      const mailbox = state.mailboxes.find((m) => m.address === addr);
      if (mailbox) {
        mailbox.can_login = canLogin;
        count += 1;
      }
    }
    return jsonResponse({ success: true, success_count: count, fail_count: addresses.length - count, total: addresses.length, updated_count: count });
  }
  if ((path === "/api/mailboxes/batch-favorite-by-address" || path === "/api/mailboxes/batch-favorite") && method === "POST") {
    const addresses = Array.isArray(body.addresses) ? body.addresses.map(String) : [];
    const ids = Array.isArray(body.mailbox_ids) ? body.mailbox_ids.map(Number) : [];
    const value = body.is_favorite ? 1 : 0;
    let count = 0;
    for (const mailbox of state.mailboxes) {
      if (addresses.includes(mailbox.address) || ids.includes(mailbox.id)) {
        mailbox.is_favorite = value;
        count += 1;
      }
    }
    return jsonResponse({ success: true, updated_count: count });
  }
  if ((path === "/api/mailboxes/batch-forward-by-address" || path === "/api/mailboxes/batch-forward") && method === "POST") {
    const addresses = Array.isArray(body.addresses) ? body.addresses.map(String) : [];
    const ids = Array.isArray(body.mailbox_ids) ? body.mailbox_ids.map(Number) : [];
    const forwardTo = body.forward_to ? String(body.forward_to).trim() : null;
    let count = 0;
    for (const mailbox of state.mailboxes) {
      if (addresses.includes(mailbox.address) || ids.includes(mailbox.id)) {
        mailbox.forward_to = forwardTo;
        count += 1;
      }
    }
    return jsonResponse({ success: true, updated_count: count });
  }
  if (path === "/api/mailbox/forward" && method === "POST") {
    const id = Number(body.mailbox_id);
    const mailbox = state.mailboxes.find((m) => m.id === id);
    if (!mailbox) return errorResponse("邮箱不存在", 404);
    mailbox.forward_to = body.forward_to ? String(body.forward_to).trim() : null;
    return jsonResponse({ success: true, forward_to: mailbox.forward_to });
  }
  if (path === "/api/mailbox/favorite" && method === "POST") {
    const id = Number(body.mailbox_id);
    const mailbox = state.mailboxes.find((m) => m.id === id);
    if (!mailbox) return errorResponse("邮箱不存在", 404);
    mailbox.is_favorite = mailbox.is_favorite ? 0 : 1;
    return jsonResponse({ success: true, is_favorite: mailbox.is_favorite });
  }
  if (path === "/api/emails" && method === "GET") {
    const mailbox = url.searchParams.get("mailbox") ?? "";
    return jsonResponse(ensureEmails(mailbox));
  }
  if ((path === "/api/emails" && method === "DELETE") || (path.startsWith("/api/email/") && method === "DELETE")) {
    return errorResponse("演示模式不可操作", 403);
  }
  if (path.startsWith("/api/email/") && method === "GET") {
    const id = Number(path.split("/")[3]);
    const list = state.mailboxes.flatMap((m) => state.emailsByMailbox.get(m.address) ?? []);
    const known = list.find((e) => e.id === id);
    if (known) known.is_read = 1;
    return jsonResponse(buildMockEmailDetail(id));
  }
  if (path === "/api/sent" && method === "GET") {
    const from = url.searchParams.get("from") ?? url.searchParams.get("mailbox") ?? "";
    return jsonResponse(ensureSent(from));
  }
  if (path === "/api/sent" && method === "DELETE") {
    return errorResponse("演示模式不可操作", 403);
  }
  if (path.startsWith("/api/sent/") && method === "GET") {
    const id = Number(path.split("/")[3]);
    const detail = [...state.sentByMailbox.values()].flat().find((s) => s.id === id);
    return jsonResponse(detail ?? { id, subject: "演示发件记录", recipients: "friend@example.com", status: "delivered", text_content: "演示数据", created_at: utcStamp(Date.now()) });
  }
  if (path.startsWith("/api/sent/") && method === "DELETE") {
    return errorResponse("演示模式不可操作", 403);
  }
  if (path === "/api/send" && method === "POST") {
    return errorResponse("演示模式不可发送邮件", 403);
  }
  if (path === "/api/mailbox/password" && method === "PUT") {
    return errorResponse("演示模式不可修改密码", 403);
  }
  if (path === "/api/users" && method === "GET") {
    const page = Number(url.searchParams.get("page") || 1);
    const size = Number(url.searchParams.get("size") || 20);
    const start = (page - 1) * size;
    const list = state.users.slice(start, start + size);
    return jsonResponse({
      list,
      total: state.users.length,
      total_mailboxes: state.mailboxes.length,
      admin_count: state.users.filter((u) => u.role === "admin").length,
      active_count: state.users.filter((u) => u.can_send).length,
    });
  }
  if (path === "/api/users" && method === "POST") {
    return errorResponse("演示模式不可操作", 403);
  }
  if (path.startsWith("/api/users/") && path.endsWith("/mailboxes") && method === "GET") {
    const userId = Number(path.split("/")[3]);
    const page = Number(url.searchParams.get("page") || 1);
    const size = Number(url.searchParams.get("size") || 20);
    const owned = state.mailboxes.filter((m) => (m.id % state.users.length) + 1 === userId || state.users.length === 0);
    const start = (page - 1) * size;
    return jsonResponse({
      list: owned.slice(start, start + size).map((m) => ({ id: m.id, address: m.address, created_at: m.created_at, is_pinned: m.is_pinned })),
      total: owned.length,
    });
  }
  if (path.startsWith("/api/users/") && (method === "PATCH" || method === "DELETE")) {
    return errorResponse("演示模式不可操作", 403);
  }
  if ((path === "/api/users/assign" || path === "/api/users/unassign") && method === "POST") {
    return errorResponse("演示模式不可操作", 403);
  }

  return errorResponse("未找到 API 路径", 404);
}
