import * as React from "react";
import { Key as KeyRound, LockSimpleOpen as LockOpen } from "@phosphor-icons/react";
import { Button } from "@freemail/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@freemail/ui/components/ui/dialog";
import { Icon } from "@freemail/ui/components/ui/icon";
import { InlineNote } from "@freemail/ui/components/ui/inline-note";
import { PasswordField } from "@freemail/ui/components/ui/password-field";
import { LoadingButton } from "@freemail/ui/motion/loading-button";
import { api } from "../../lib/api";
import { toastError, toastSuccess } from "../../lib/feedback";

export type PasswordDialogTarget = { address: string; isDefault: boolean };

export type PasswordDialogProps = {
  target: PasswordDialogTarget | null;
  onClose: () => void;
  onDone: () => void;
};

/** 所有邮箱页的密码操作弹窗：默认密码 → 设置新密码；已设密码 → 重置为默认（邮箱地址） */
export function PasswordDialog({ target, onClose, onDone }: PasswordDialogProps) {
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!target) return;
    setPassword("");
    setError("");
  }, [target]);

  const isDefault = target?.isDefault ?? false;

  const handleSubmit = async () => {
    if (!target || busy) return;
    if (isDefault) {
      if (password.trim().length < 6) {
        setError("新密码长度至少 6 位");
        return;
      }
      setBusy(true);
      try {
        await api.changeMailboxPassword(target.address, password.trim());
        toastSuccess("密码已设置");
        onDone();
        onClose();
      } catch (err) {
        toastError(err, "设置密码失败");
      } finally {
        setBusy(false);
      }
      return;
    }
    setBusy(true);
    try {
      await api.resetMailboxPassword(target.address);
      toastSuccess("密码已重置");
      onDone();
      onClose();
    } catch (err) {
      toastError(err, "重置密码失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon icon={isDefault ? KeyRound : LockOpen} size="lg" className="text-primary-400" />
            {isDefault ? "设置密码" : "重置密码"}
          </DialogTitle>
          <DialogDescription className="break-all">邮箱：{target?.address ?? ""}</DialogDescription>
        </DialogHeader>

        {isDefault ? (
          <div className="grid gap-3">
            {error ? (
              <InlineNote tone="danger" alert>
                {error}
              </InlineNote>
            ) : null}
            <PasswordField
              label="新密码"
              placeholder="请输入新密码（至少 6 位）"
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError("");
              }}
              description="设置后该邮箱可使用此密码登录。"
            />
          </div>
        ) : (
          <InlineNote tone="warning">
            将把该邮箱的密码重置为默认密码（即邮箱地址本身）。重置后，使用自定义密码登录的会话会在下次登录时失效。
          </InlineNote>
        )}

        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            取消
          </Button>
          <LoadingButton
            loading={busy}
            loadingLabel="处理中…"
            variant={isDefault ? "default" : "destructive"}
            onClick={() => void handleSubmit()}
          >
            {isDefault ? "设置密码" : "确定重置"}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
