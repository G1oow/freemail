import { showToast } from "@freemail/ui/components/ui/toaster";
import { copyTextToClipboard } from "@freemail/ui/lib/clipboard";

export function toastSuccess(message: string): void {
  showToast(message, "success");
}

export function toastInfo(message: string): void {
  showToast(message, "info");
}

export function toastWarn(message: string): void {
  showToast(message, "warning");
}

export function toastError(error: unknown, fallback = "操作失败"): void {
  const message = error instanceof Error && error.message ? error.message : fallback;
  showToast(message, "destructive");
}

/** 复制到剪贴板并给出统一的成功/失败提示 */
export async function copyWithToast(text: string, successMessage = "已复制"): Promise<boolean> {
  const ok = await copyTextToClipboard(text);
  if (ok) showToast(successMessage, "success");
  else showToast("复制失败，请手动复制", "destructive");
  return ok;
}
