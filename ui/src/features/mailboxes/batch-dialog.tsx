import * as React from "react";
import {
  CheckCircle as CircleCheck,
  Eraser,
  ShareFat as Forward,
  Star,
  XCircle as CircleX,
} from "@phosphor-icons/react";
import { Button } from "@freemail/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@freemail/ui/components/ui/dialog";
import { FormField } from "@freemail/ui/components/ui/form-field";
import { Icon, type IconGlyph } from "@freemail/ui/components/ui/icon";
import { InlineNote } from "@freemail/ui/components/ui/inline-note";
import { Input } from "@freemail/ui/components/ui/input";
import { Textarea } from "@freemail/ui/components/ui/textarea";
import { LoadingButton } from "@freemail/ui/motion/loading-button";
import { api } from "../../lib/api";
import { toastError, toastSuccess } from "../../lib/feedback";
import { parseAddresses } from "../../lib/format";

export type BatchAction = "allow" | "deny" | "favorite" | "unfavorite" | "forward" | "clear-forward";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const BATCH_META: Record<
  BatchAction,
  { title: string; description: string; confirmText: string; icon: IconGlyph }
> = {
  allow: {
    title: "批量放行登录",
    description: "输入要允许登录的邮箱地址（每行一个，或用逗号/空格分隔）：",
    confirmText: "允许登录",
    icon: CircleCheck,
  },
  deny: {
    title: "批量禁止登录",
    description: "输入要禁止登录的邮箱地址（每行一个，或用逗号/空格分隔）：",
    confirmText: "禁止登录",
    icon: CircleX,
  },
  favorite: {
    title: "批量收藏",
    description: "输入要收藏的邮箱地址（每行一个，或用逗号/空格分隔）：",
    confirmText: "收藏",
    icon: Star,
  },
  unfavorite: {
    title: "批量取消收藏",
    description: "输入要取消收藏的邮箱地址（每行一个，或用逗号/空格分隔）：",
    confirmText: "取消收藏",
    icon: Star,
  },
  forward: {
    title: "批量设置转发",
    description: "输入要设置转发的邮箱地址（每行一个，或用逗号/空格分隔）：",
    confirmText: "设置转发",
    icon: Forward,
  },
  "clear-forward": {
    title: "批量清除转发",
    description: "输入要清除转发的邮箱地址（每行一个，或用逗号/空格分隔）：",
    confirmText: "清除转发",
    icon: Eraser,
  },
};

export type BatchDialogProps = {
  action: BatchAction | null;
  onClose: () => void;
  onDone: () => void;
};

/** 批量操作弹窗：放行/禁止登录、收藏/取消收藏、设置/清除转发 */
export function BatchDialog({ action, onClose, onDone }: BatchDialogProps) {
  const [text, setText] = React.useState("");
  const [forwardTo, setForwardTo] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!action) return;
    setText("");
    setForwardTo("");
    setError("");
  }, [action]);

  const meta = action ? BATCH_META[action] : null;
  const addresses = parseAddresses(text);
  const forwardMissing = action === "forward" && !forwardTo.trim();

  const handleSubmit = async () => {
    if (!action || !meta || busy) return;
    if (addresses.length === 0) {
      setError("请输入至少一个有效的邮箱地址");
      return;
    }
    if (action === "forward" && !EMAIL_PATTERN.test(forwardTo.trim())) {
      setError("请输入有效的转发目标邮箱");
      return;
    }
    setError("");
    setBusy(true);
    try {
      if (action === "allow" || action === "deny") {
        const result = await api.batchSetLogin(addresses, action === "allow");
        const success = result.success_count ?? 0;
        const fail = result.fail_count ?? 0;
        toastSuccess(fail > 0 ? `成功 ${success} 个，失败 ${fail} 个` : `已更新 ${success} 个邮箱`);
      } else if (action === "favorite" || action === "unfavorite") {
        const result = await api.batchFavoriteByAddress(addresses, action === "favorite");
        toastSuccess(
          `已${action === "favorite" ? "收藏" : "取消收藏"} ${result.updated_count ?? 0} 个邮箱`
        );
      } else {
        const result = await api.batchForwardByAddress(
          addresses,
          action === "forward" ? forwardTo.trim() : null
        );
        toastSuccess(
          action === "forward"
            ? `已为 ${result.updated_count ?? 0} 个邮箱设置转发`
            : `已清除 ${result.updated_count ?? 0} 个邮箱的转发`
        );
      }
      onDone();
      onClose();
    } catch (err) {
      toastError(err, "批量操作失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={action !== null}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {meta ? <Icon icon={meta.icon} size="lg" className="text-primary-400" /> : null}
            {meta?.title ?? "批量操作"}
          </DialogTitle>
          <DialogDescription>{meta?.description}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          {error ? (
            <InlineNote tone="danger" alert>
              {error}
            </InlineNote>
          ) : null}

          <FormField label="邮箱地址列表" description={`已识别 ${addresses.length} 个邮箱地址`}>
            <Textarea
              rows={8}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (error) setError("");
              }}
              className="mono min-h-[160px] text-sm"
              placeholder={"user1@example.com\nuser2@example.com"}
            />
          </FormField>

          {action === "forward" ? (
            <FormField label="转发目标邮箱" required>
              <Input
                type="email"
                inputMode="email"
                value={forwardTo}
                onChange={(event) => {
                  setForwardTo(event.target.value);
                  if (error) setError("");
                }}
                placeholder="backup@example.com"
              />
            </FormField>
          ) : null}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            取消
          </Button>
          <LoadingButton
            loading={busy}
            loadingLabel="处理中…"
            disabled={addresses.length === 0 || forwardMissing}
            onClick={() => void handleSubmit()}
          >
            {meta?.confirmText ?? "确定"}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
