import * as React from "react";
import { PaperPlaneTilt as Send } from "@phosphor-icons/react";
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
import { InlineNote } from "@freemail/ui/components/ui/inline-note";
import { Textarea } from "@freemail/ui/components/ui/textarea";
import { LoadingButton } from "@freemail/ui/motion/loading-button";
import { api } from "../../lib/api";
import { toastError, toastSuccess } from "../../lib/feedback";

export type ComposeDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  from: string;
};

/** 发信弹窗：POST /api/send，行为与原首页「发邮件」模态框一致 */
export function ComposeDialog({ open, onOpenChange, from }: ComposeDialogProps) {
  const [to, setTo] = React.useState("");
  const [fromName, setFromName] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [body, setBody] = React.useState("");
  const [error, setError] = React.useState("");
  const [sending, setSending] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setTo("");
    setFromName("");
    setSubject("");
    setBody("");
    setError("");
  }, [open]);

  const handleSend = async () => {
    if (sending) return;
    const recipients = to.trim();
    const title = subject.trim();
    const content = body.trim();
    if (!recipients) {
      setError("请输入收件人地址");
      return;
    }
    if (!title && !content) {
      setError("主题和内容不能都为空");
      return;
    }
    setError("");
    setSending(true);
    try {
      await api.sendMail({
        from,
        to: recipients,
        subject: title || "(无主题)",
        html: content,
        ...(fromName.trim() ? { fromName: fromName.trim() } : {}),
      });
      toastSuccess("邮件发送成功！");
      onOpenChange(false);
    } catch (err) {
      toastError(err, "发送失败，请稍后重试");
    } finally {
      setSending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon icon={Send} size="lg" className="text-primary-400" />
            新邮件
          </DialogTitle>
          <DialogDescription className="break-all">发件邮箱：{from}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          {error ? (
            <InlineNote tone="danger" alert>
              {error}
            </InlineNote>
          ) : null}

          <FormField label="收件人" description="多个地址请以逗号分隔" required>
            <Input
              value={to}
              onChange={(event) => {
                setTo(event.target.value);
                if (error) setError("");
              }}
              placeholder="foo@example.com, bar@example.com"
            />
          </FormField>

          <FormField label="发件名称（可选）">
            <Input
              value={fromName}
              onChange={(event) => setFromName(event.target.value)}
              placeholder="例如：iDing 支持团队"
            />
          </FormField>

          <FormField label="主题">
            <Input
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              placeholder="主题"
            />
          </FormField>

          <FormField label="内容">
            <Textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              rows={10}
              placeholder="请输入邮件内容"
            />
          </FormField>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={sending}>
            取消
          </Button>
          <LoadingButton loading={sending} loadingLabel="发送中…" onClick={() => void handleSend()}>
            <Icon icon={Send} />
            发送
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
