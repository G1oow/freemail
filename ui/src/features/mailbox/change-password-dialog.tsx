import * as React from "react";
import { LockSimple as Lock } from "@phosphor-icons/react";
import { Button } from "@freemail/ui/components/ui/button";
import { confirmDialog } from "@freemail/ui/components/ui/confirm-dialog";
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

export type ChangePasswordDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 修改成功后的回调：由外层负责登出并跳转登录页 */
  onChanged: () => void | Promise<void>;
};

/** 单邮箱用户修改自己的登录密码（PUT /api/mailbox/password），成功后强制重新登录 */
export function ChangePasswordDialog({
  open,
  onOpenChange,
  onChanged,
}: ChangePasswordDialogProps) {
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
  }, [open]);

  const handleSubmit = async () => {
    if (busy) return;
    if (!currentPassword || !newPassword) {
      setError("请填写当前密码与新密码");
      return;
    }
    if (newPassword.length < 6) {
      setError("新密码长度至少 6 位");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("两次输入的新密码不一致");
      return;
    }
    setError("");
    const confirmed = await confirmDialog({
      title: "修改密码",
      description: "修改密码后需要重新登录，确定要修改吗？",
      confirmText: "确定修改",
      variant: "warning",
    });
    if (!confirmed) return;
    setBusy(true);
    try {
      await api.changeOwnPassword(currentPassword, newPassword);
      toastSuccess("密码修改成功，请使用新密码重新登录");
      await onChanged();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "修改失败");
      toastError(err, "修改失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && busy) return;
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon icon={Lock} size="lg" className="text-primary-400" />
            修改密码
          </DialogTitle>
          <DialogDescription>修改密码后需要重新登录。</DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void handleSubmit();
          }}
        >
          {error ? (
            <InlineNote tone="danger" alert>
              {error}
            </InlineNote>
          ) : null}

          <PasswordField
            label="当前密码"
            autoComplete="current-password"
            placeholder="请输入当前密码"
            required
            value={currentPassword}
            onChange={(event) => {
              setCurrentPassword(event.target.value);
              if (error) setError("");
            }}
          />
          <PasswordField
            label="新密码"
            autoComplete="new-password"
            placeholder="请输入新密码（至少 6 位）"
            required
            value={newPassword}
            onChange={(event) => {
              setNewPassword(event.target.value);
              if (error) setError("");
            }}
          />
          <PasswordField
            label="确认新密码"
            autoComplete="new-password"
            placeholder="请再次输入新密码"
            required
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              if (error) setError("");
            }}
          />

          <DialogFooter className="pt-1">
            <Button
              type="button"
              variant="secondary"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              取消
            </Button>
            <LoadingButton type="submit" loading={busy} loadingLabel="提交中…">
              修改密码
            </LoadingButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
