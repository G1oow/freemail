import * as React from "react";
import { ShareFat as Forward } from "@phosphor-icons/react";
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
import { Icon } from "@freemail/ui/components/ui/icon";
import { Input } from "@freemail/ui/components/ui/input";
import { LoadingButton } from "@freemail/ui/motion/loading-button";
import { api } from "../lib/api";
import { toastError, toastSuccess } from "../lib/feedback";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ForwardDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mailboxId: number | null;
  address: string;
  currentForwardTo: string | null;
  onSaved: (forwardTo: string | null) => void;
};

/** 邮箱转发设置弹窗：首页与所有邮箱页共用，留空表示取消转发 */
export function ForwardDialog({
  open,
  onOpenChange,
  mailboxId,
  address,
  currentForwardTo,
  onSaved,
}: ForwardDialogProps) {
  const [value, setValue] = React.useState(currentForwardTo ?? "");
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setValue(currentForwardTo ?? "");
    setError("");
  }, [open, currentForwardTo]);

  const handleSave = async () => {
    if (mailboxId === null) return;
    const forwardTo = value.trim();
    if (forwardTo && !EMAIL_PATTERN.test(forwardTo)) {
      setError("转发目标邮箱格式无效");
      return;
    }
    setSaving(true);
    try {
      await api.setForward(mailboxId, forwardTo || null);
      toastSuccess(forwardTo ? `已设置转发到：${forwardTo}` : "已取消转发");
      onSaved(forwardTo || null);
      onOpenChange(false);
    } catch (err) {
      toastError(err, "保存转发设置失败");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon icon={Forward} size="lg" className="text-primary-400" />
            转发设置
          </DialogTitle>
          <DialogDescription className="break-all">邮箱：{address}</DialogDescription>
        </DialogHeader>

        <FormField
          label="转发目标邮箱"
          description="设置后，此邮箱收到的邮件会自动转发到指定地址；留空则取消转发。"
          error={error || undefined}
        >
          <Input
            type="email"
            inputMode="email"
            placeholder="backup@example.com"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError("");
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void handleSave();
              }
            }}
          />
        </FormField>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={saving}>
            取消
          </Button>
          <LoadingButton loading={saving} loadingLabel="保存中…" onClick={() => void handleSave()}>
            保存
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
