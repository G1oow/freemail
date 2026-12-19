import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

function safeParseJsonObject(text: string): Record<string, unknown> | null {
  try {
    const data: unknown = JSON.parse(text);
    if (typeof data !== "object" || data === null || Array.isArray(data)) return null;
    return data as Record<string, unknown>;
  } catch {
    return null;
  }
}

/**
 * 统一的 API 错误文案提取：
 * 1. JSON `{ error: "..." }`（新接口契约）
 * 2. 纯文本错误体（后端大量接口直接 c.text('...')，如「邮箱地址已存在」）
 * 3. 兜底 `${fallback} (HTTP ${status})`
 *
 * 纯文本只取第一行并截断，避免把整页 HTML 错误页或堆栈直接抛到界面上。
 */
export async function readApiErrorMessage(res: Response, fallback: string): Promise<string> {
  const text = await res
    .clone()
    .text()
    .catch(() => "");
  if (text) {
    const data = safeParseJsonObject(text);
    if (typeof data?.error === "string" && data.error.trim()) {
      return data.error.trim();
    }
    if (!data) {
      const trimmed = text.trim();
      const isMarkup = trimmed.startsWith("<");
      const firstLine = trimmed.split(/\r?\n/)[0]?.trim() ?? "";
      if (firstLine && !isMarkup) {
        return firstLine.length > 200 ? `${firstLine.slice(0, 200)}…` : firstLine;
      }
    }
  }
  return `${fallback} (HTTP ${res.status})`;
}
