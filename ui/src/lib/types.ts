export type Role = "admin" | "user" | "guest" | "mailbox";

export type Session = {
  authenticated: boolean;
  role: Role;
  username: string;
  strictAdmin?: boolean;
  mailboxAddress?: string;
};

export type LoginResult = {
  success: boolean;
  role?: Role;
  mailbox?: string;
  can_send?: number;
  mailbox_limit?: number;
};

export type Mailbox = {
  id: number;
  address: string;
  created_at?: string;
  is_pinned?: number | boolean | null;
  password_is_default?: number | boolean | null;
  can_login?: number | boolean | null;
  forward_to?: string | null;
  is_favorite?: number | boolean | null;
};

export type MailboxInfo = {
  id: number | null;
  address: string;
  is_favorite?: boolean | number | null;
  forward_to?: string | null;
  can_login?: boolean | number | null;
  password_is_default?: boolean | number | null;
};

export type MailboxListResponse = {
  list: Mailbox[];
  total: number;
};

export type EmailItem = {
  id: number;
  sender?: string;
  subject?: string;
  received_at?: string;
  created_at?: string;
  is_read?: number | boolean | null;
  preview?: string;
  verification_code?: string | null;
  to_addrs?: string;
  recipients?: string;
  content?: string;
  html_content?: string;
  text_content?: string;
  status?: string;
  provider?: string;
  from_addr?: string;
  resend_id?: string;
  download?: string;
};

export type EmailDetail = EmailItem & {
  content?: string;
  html_content?: string;
  to_addrs?: string;
  download?: string;
  verification_code?: string | null;
};

export type SentDetail = EmailItem & {
  html_content?: string;
  text_content?: string;
};

export type Quota = {
  limit: number;
  used: number;
  remaining: number;
  total?: number;
  note?: string;
};

export type UserItem = {
  id: number;
  username: string;
  role: string;
  mailbox_limit?: number;
  can_send?: number;
  mailbox_count?: number;
  created_at?: string;
};

export type UserListResponse = {
  list: UserItem[];
  total: number;
  total_mailboxes?: number;
  admin_count?: number;
  active_count?: number;
};

export type UserMailbox = {
  id?: number;
  address: string;
  created_at?: string;
  is_pinned?: number | boolean | null;
};
