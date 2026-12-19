import { createApiClient } from "./api-client";
import { mockFetch } from "../demo/mock-api";
import type {
  EmailDetail,
  EmailItem,
  LoginResult,
  MailboxInfo,
  MailboxListResponse,
  Quota,
  SentDetail,
  Session,
  UserListResponse,
  UserMailbox,
} from "./types";

let guestMode = false;
let unauthorizedHandler: (() => void) | null = null;

const realFetch: typeof fetch = (input, init) => fetch(input, init);

const client = createApiClient({
  fetchImpl: (input, init) => (guestMode ? mockFetch(input, init) : realFetch(input, init)),
  onUnauthorized: () => unauthorizedHandler?.(),
});

/** 访客角色（role === "guest"）下所有 /api 请求走浏览器内存模拟后端 */
export function setGuestMode(value: boolean): void {
  guestMode = value;
}

export function isGuestMode(): boolean {
  return guestMode;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

function toQuery(params: Record<string, string | number | boolean | null | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "" || value === false) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}

export type BatchToggleResult = {
  success: boolean;
  success_count?: number;
  fail_count?: number;
  total?: number;
  updated_count?: number;
};

export type MailboxQuery = {
  page?: number;
  size?: number;
  q?: string;
  domain?: string;
  login?: string;
  favorite?: string;
  forward?: string;
};

export const api = {
  session: () => client.get<Session>("/api/session"),
  login: (username: string, password: string) =>
    client.send<LoginResult>("POST", "/api/login", { username, password }),
  logout: () => client.send<{ success: boolean }>("POST", "/api/logout"),

  domains: () => client.get<string[]>("/api/domains"),
  quota: () => client.get<Quota>("/api/user/quota"),

  generateMailbox: (length: number, domainIndex: number) =>
    client.get<{ email: string; expires?: number }>(
      `/api/generate?length=${encodeURIComponent(length)}&domainIndex=${encodeURIComponent(domainIndex)}`
    ),
  createMailbox: (local: string, domainIndex: number) =>
    client.send<{ email: string; expires?: number }>("POST", "/api/create", { local, domainIndex }),
  mailboxInfo: (address: string) =>
    client.get<MailboxInfo>(`/api/mailbox/info?address=${encodeURIComponent(address)}`),

  mailboxes: (params: MailboxQuery = {}) =>
    client.get<MailboxListResponse>(`/api/mailboxes${toQuery(params)}`),
  deleteMailbox: (address: string) =>
    client.send<{ success: boolean }>("DELETE", `/api/mailboxes?address=${encodeURIComponent(address)}`),
  pinMailbox: (address: string) =>
    client.send<{ success: boolean; is_pinned?: number }>(
      "POST",
      `/api/mailboxes/pin?address=${encodeURIComponent(address)}`
    ),
  resetMailboxPassword: (address: string) =>
    client.send<{ success: boolean }>(
      "POST",
      `/api/mailboxes/reset-password?address=${encodeURIComponent(address)}`
    ),
  changeMailboxPassword: (address: string, newPassword: string) =>
    client.send<{ success: boolean }>("POST", "/api/mailboxes/change-password", {
      address,
      new_password: newPassword,
    }),
  setMailboxLogin: (address: string, canLogin: boolean) =>
    client.send<{ success: boolean; can_login?: number }>("POST", "/api/mailboxes/toggle-login", {
      address,
      can_login: canLogin ? 1 : 0,
    }),
  batchSetLogin: (addresses: string[], canLogin: boolean) =>
    client.send<BatchToggleResult>("POST", "/api/mailboxes/batch-toggle-login", {
      addresses,
      can_login: canLogin ? 1 : 0,
    }),
  batchFavoriteByAddress: (addresses: string[], isFavorite: boolean) =>
    client.send<{ success: boolean; updated_count?: number }>(
      "POST",
      "/api/mailboxes/batch-favorite-by-address",
      { addresses, is_favorite: isFavorite }
    ),
  batchForwardByAddress: (addresses: string[], forwardTo: string | null) =>
    client.send<{ success: boolean; updated_count?: number }>(
      "POST",
      "/api/mailboxes/batch-forward-by-address",
      { addresses, forward_to: forwardTo }
    ),

  setForward: (mailboxId: number, forwardTo: string | null) =>
    client.send<{ success: boolean; forward_to?: string | null }>("POST", "/api/mailbox/forward", {
      mailbox_id: mailboxId,
      forward_to: forwardTo,
    }),
  toggleFavorite: (mailboxId: number) =>
    client.send<{ success: boolean; is_favorite?: number | boolean }>("POST", "/api/mailbox/favorite", {
      mailbox_id: mailboxId,
    }),

  emails: (mailbox: string, options?: { signal?: AbortSignal }) =>
    client.getWithMeta<EmailItem[]>(`/api/emails?mailbox=${encodeURIComponent(mailbox)}`, options),
  emailDetail: (id: number | string) => client.get<EmailDetail>(`/api/email/${id}`),
  deleteEmail: (id: number | string) =>
    client.send<{ success: boolean }>("DELETE", `/api/email/${id}`),
  clearEmails: (mailbox: string) =>
    client.send<{ success: boolean; deletedCount?: number }>(
      "DELETE",
      `/api/emails?mailbox=${encodeURIComponent(mailbox)}`
    ),

  sentEmails: (from: string, options?: { signal?: AbortSignal }) =>
    client.get<EmailItem[]>(`/api/sent?from=${encodeURIComponent(from)}`, options),
  sentDetail: (id: number | string) => client.get<SentDetail>(`/api/sent/${id}`),
  deleteSent: (id: number | string) =>
    client.send<{ success: boolean }>("DELETE", `/api/sent/${id}`),
  sendMail: (payload: { from: string; to: string; subject: string; html: string; fromName?: string }) =>
    client.send<{ success: boolean }>("POST", "/api/send", payload),

  changeOwnPassword: (currentPassword: string, newPassword: string) =>
    client.send<{ success: boolean; message?: string }>("PUT", "/api/mailbox/password", {
      currentPassword,
      newPassword,
    }),

  users: (params: { page?: number; size?: number } = {}) =>
    client.get<UserListResponse>(`/api/users${toQuery(params)}`),
  createUser: (data: { username: string; password: string; role: string; mailboxLimit?: number }) =>
    client.send<{ success?: boolean }>("POST", "/api/users", data),
  updateUser: (id: number, data: Record<string, unknown>) =>
    client.send<{ success: boolean }>("PATCH", `/api/users/${id}`, data),
  deleteUser: (id: number) => client.send<{ success: boolean }>("DELETE", `/api/users/${id}`),
  userMailboxes: (userId: number, params: { page?: number; size?: number } = {}) =>
    client.get<{ list?: UserMailbox[]; total?: number } | UserMailbox[]>(
      `/api/users/${userId}/mailboxes${toQuery(params)}`
    ),
  assignMailbox: (username: string, address: string) =>
    client.send<{ success: boolean }>("POST", "/api/users/assign", { username, address }),
  unassignMailbox: (username: string, address: string) =>
    client.send<{ success: boolean }>("POST", "/api/users/unassign", { username, address }),
};
