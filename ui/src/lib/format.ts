const FULL_FORMAT = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  hour12: false,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

const DATE_FORMAT = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});

const MINUTE_FORMAT = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  hour12: false,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** 后端时间戳按 UTC 存储（"YYYY-MM-DD HH:mm:ss" 或 ISO 串），统一按 UTC 解析后按东八区展示 */
function toDate(ts?: string | null): Date | null {
  if (!ts) return null;
  const iso = ts.includes("T") ? ts : ts.replace(" ", "T");
  const withZone = /[zZ]|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : `${iso}Z`;
  const date = new Date(withZone);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatTs(ts?: string | null): string {
  const date = toDate(ts);
  return date ? FULL_FORMAT.format(date) : (ts ?? "");
}

export function formatDate(ts?: string | null): string {
  const date = toDate(ts);
  return date ? DATE_FORMAT.format(date) : (ts ?? "");
}

export function formatMinute(ts?: string | null): string {
  const date = toDate(ts);
  return date ? MINUTE_FORMAT.format(date) : (ts ?? "");
}

/** 列表里的相对友好时间：今天只显示时分秒，其余带日期 */
export function formatListTime(ts?: string | null): string {
  const date = toDate(ts);
  if (!date) return ts ?? "";
  const now = new Date();
  const sameDay =
    DATE_FORMAT.format(date) === DATE_FORMAT.format(now);
  return sameDay ? MINUTE_FORMAT.format(date).replace(/^.*\s/, "") : formatMinute(ts);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${units[unit]}`;
}

/** 批量输入框解析：按换行/逗号/分号/空白拆分，只保留含 @ 的地址并去重 */
export function parseAddresses(text: string): string[] {
  if (!text) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of text.split(/[\n,;，；\s]+/)) {
    const addr = raw.trim().toLowerCase();
    if (addr && addr.includes("@") && !seen.has(addr)) {
      seen.add(addr);
      result.push(addr);
    }
  }
  return result;
}

export type SentStatusTone = "success" | "warning" | "destructive" | "info" | "secondary";

export function sentStatusMeta(status?: string): { label: string; tone: SentStatusTone } {
  switch (status) {
    case "queued":
      return { label: "排队中", tone: "warning" };
    case "delivered":
      return { label: "已送达", tone: "success" };
    case "failed":
      return { label: "发送失败", tone: "destructive" };
    case "processing":
      return { label: "处理中", tone: "info" };
    default:
      return { label: status || "未知", tone: "secondary" };
  }
}

/** 提取预览文案并剥掉 HTML 标签 */
export function plainPreview(raw?: string | null, limit = 80): string {
  if (!raw) return "";
  const text = raw
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}
