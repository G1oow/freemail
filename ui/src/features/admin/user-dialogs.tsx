import * as React from "react";
import { EnvelopeSimple as Mail, PencilSimple as Pencil, Trash as Trash2, UserMinus, UserPlus } from "@phosphor-icons/react";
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
import { FormField } from "@freemail/ui/components/ui/form-field";
import { Icon } from "@freemail/ui/components/ui/icon";
import { InlineNote } from "@freemail/ui/components/ui/inline-note";
import { Input } from "@freemail/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@freemail/ui/components/ui/select";
import { Switch } from "@freemail/ui/components/ui/switch";
import { Textarea } from "@freemail/ui/components/ui/textarea";
import { LoadingButton } from "@freemail/ui/motion/loading-button";
import { api } from "../../lib/api";
import { toastError, toastSuccess } from "../../lib/feedback";
import { parseAddresses } from "../../lib/format";
import type { UserItem } from "../../lib/types";

/* ------------------------------ 创建用户 ------------------------------ */

export type CreateUserDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDone: () => void;
};

export function CreateUserDialog({ open, onOpenChange, onDone }: CreateUserDialogProps) {
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [role, setRole] = React.useState("user");
  const [limit, setLimit] = React.useState("10");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setUsername("");
    setPassword("");
    setRole("user");
    setLimit("10");
    setError("");
  }, [open]);

  const handleSubmit = async () => {
    if (busy) return;
    const name = username.trim();
    const pass = password.trim();
    if (!name || !pass) {
      setError("用户名和密码不能为空");
      return;
    }
    const mailboxLimit = Number(limit);
    if (!Number.isFinite(mailboxLimit) || mailboxLimit < 0) {
      setError("邮箱上限必须是非负整数");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await api.createUser({ username: name, password: pass, role, mailboxLimit });
      toastSuccess("用户创建成功");
      onDone();
      onOpenChange(false);
    } catch (err) {
      toastError(err, "创建失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && busy) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon icon={UserPlus} size="lg" className="text-primary-400" />
            创建用户
          </DialogTitle>
          <DialogDescription>新建普通用户或管理员账号。</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          {error ? (
            <InlineNote tone="danger" alert>
              {error}
            </InlineNote>
          ) : null}
          <FormField label="用户名" required>
            <Input
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                if (error) setError("");
              }}
              placeholder="请输入用户名"
              autoComplete="off"
            />
          </FormField>
          <FormField label="密码" required>
            <Input
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError("");
              }}
              placeholder="请输入密码"
              autoComplete="new-password"
            />
          </FormField>
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField label="角色">
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger aria-label="角色">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">普通用户</SelectItem>
                  <SelectItem value="admin">管理员</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="邮箱上限">
              <Input
                type="number"
                min={0}
                max={9999}
                value={limit}
                onChange={(event) => setLimit(event.target.value)}
              />
            </FormField>
          </div>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={busy}>
            取消
          </Button>
          <LoadingButton loading={busy} loadingLabel="创建中…" onClick={() => void handleSubmit()}>
            创建用户
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------ 编辑用户 ------------------------------ */

export type EditUserDialogProps = {
  target: UserItem | null;
  onClose: () => void;
  onDone: () => void;
};

export function EditUserDialog({ target, onClose, onDone }: EditUserDialogProps) {
  const [newUsername, setNewUsername] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [isAdmin, setIsAdmin] = React.useState(false);
  const [canSend, setCanSend] = React.useState(false);
  const [limit, setLimit] = React.useState("10");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!target) return;
    setNewUsername("");
    setNewPassword("");
    setIsAdmin(target.role === "admin");
    setCanSend(Boolean(target.can_send));
    setLimit(String(target.mailbox_limit ?? 10));
    setError("");
  }, [target]);

  const handleSave = async () => {
    if (!target || busy) return;
    const mailboxLimit = Number(limit);
    if (!Number.isFinite(mailboxLimit) || mailboxLimit < 0) {
      setError("邮箱上限必须是非负整数");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await api.updateUser(target.id, {
        role: isAdmin ? "admin" : "user",
        mailboxLimit,
        can_send: canSend ? 1 : 0,
        ...(newUsername.trim() ? { username: newUsername.trim() } : {}),
        ...(newPassword.trim() ? { password: newPassword.trim() } : {}),
      });
      toastSuccess("保存成功");
      onDone();
      onClose();
    } catch (err) {
      toastError(err, "保存失败");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!target || busy) return;
    const confirmed = await confirmDialog({
      title: "删除用户",
      description: `确定删除用户 “${target.username}” 吗？此操作不可恢复。`,
      confirmText: "删除",
      variant: "destructive",
    });
    if (!confirmed) return;
    setBusy(true);
    try {
      await api.deleteUser(target.id);
      toastSuccess("用户已删除");
      onDone();
      onClose();
    } catch (err) {
      toastError(err, "删除失败");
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
            <Icon icon={Pencil} size="lg" className="text-primary-400" />
            编辑用户
          </DialogTitle>
          <DialogDescription>正在编辑：{target?.username ?? ""}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          {error ? (
            <InlineNote tone="danger" alert>
              {error}
            </InlineNote>
          ) : null}
          <FormField label="新用户名" description="留空则不修改">
            <Input
              value={newUsername}
              onChange={(event) => setNewUsername(event.target.value)}
              placeholder="留空则不修改"
              autoComplete="off"
            />
          </FormField>
          <FormField label="新密码" description="留空则不修改">
            <Input
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              placeholder="留空则不修改"
              autoComplete="new-password"
            />
          </FormField>
          <FormField label="邮箱上限">
            <Input
              type="number"
              min={0}
              value={limit}
              onChange={(event) => setLimit(event.target.value)}
            />
          </FormField>
          <div className="grid gap-2 rounded-xl border border-card-border bg-surface-subtle p-3">
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-fg-70">
              <span>管理员权限</span>
              <Switch checked={isAdmin} onCheckedChange={setIsAdmin} aria-label="管理员权限" />
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 text-sm text-fg-70">
              <span>允许发件</span>
              <Switch checked={canSend} onCheckedChange={setCanSend} aria-label="允许发件" />
            </label>
          </div>
        </div>

        <DialogFooter className="sm:justify-between">
          <Button
            variant="destructive"
            onClick={() => void handleDelete()}
            disabled={busy}
            className="sm:mr-auto"
          >
            <Icon icon={Trash2} />
            删除用户
          </Button>
          <span className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              取消
            </Button>
            <LoadingButton loading={busy} loadingLabel="保存中…" onClick={() => void handleSave()}>
              保存
            </LoadingButton>
          </span>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------- 分配 / 取消分配 --------------------------- */

export type AssignDialogProps = {
  mode: "assign" | "unassign" | null;
  onClose: () => void;
  onDone: () => void;
};

export function AssignDialog({ mode, onClose, onDone }: AssignDialogProps) {
  const [username, setUsername] = React.useState("");
  const [text, setText] = React.useState("");
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!mode) return;
    setUsername("");
    setText("");
    setError("");
  }, [mode]);

  const isAssign = mode === "assign";
  const addresses = parseAddresses(text);

  const handleSubmit = async () => {
    if (!mode || busy) return;
    const name = username.trim();
    if (!name) {
      setError("请输入用户名");
      return;
    }
    if (addresses.length === 0) {
      setError("请输入至少一个有效的邮箱地址");
      return;
    }
    setError("");
    setBusy(true);
    let success = 0;
    let fail = 0;
    for (const address of addresses) {
      try {
        if (isAssign) await api.assignMailbox(name, address);
        else await api.unassignMailbox(name, address);
        success += 1;
      } catch {
        fail += 1;
      }
    }
    setBusy(false);
    if (success > 0 && fail === 0) {
      toastSuccess(`成功${isAssign ? "分配" : "取消分配"} ${success} 个邮箱`);
    } else if (success > 0) {
      toastSuccess(`成功 ${success} 个，失败 ${fail} 个`);
    } else {
      toastError(new Error(`操作失败：${fail} 个地址未成功`), isAssign ? "分配失败" : "取消分配失败");
    }
    if (success > 0) {
      onDone();
      onClose();
    }
  };

  return (
    <Dialog
      open={mode !== null}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon icon={isAssign ? Mail : UserMinus} size="lg" className="text-primary-400" />
            {isAssign ? "分配邮箱给用户" : "取消分配邮箱"}
          </DialogTitle>
          <DialogDescription>
            {isAssign
              ? "把指定邮箱分配给某个用户，支持一次输入多个地址。"
              : "解除某个用户名下指定邮箱的分配关系。"}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          {error ? (
            <InlineNote tone="danger" alert>
              {error}
            </InlineNote>
          ) : null}
          <FormField label="用户名" required>
            <Input
              value={username}
              onChange={(event) => {
                setUsername(event.target.value);
                if (error) setError("");
              }}
              placeholder="输入用户名"
              autoComplete="off"
            />
          </FormField>
          <FormField label="邮箱地址列表" description={`每行一个地址，已识别 ${addresses.length} 个`}>
            <Textarea
              rows={5}
              value={text}
              onChange={(event) => {
                setText(event.target.value);
                if (error) setError("");
              }}
              className="mono min-h-[7.5rem] text-sm"
              placeholder={"foo@example.com\nbar@example.com"}
            />
          </FormField>
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            取消
          </Button>
          <LoadingButton
            loading={busy}
            loadingLabel="处理中…"
            variant={isAssign ? "default" : "destructive"}
            disabled={addresses.length === 0 || !username.trim()}
            onClick={() => void handleSubmit()}
          >
            {isAssign ? "确定分配" : "确定取消分配"}
          </LoadingButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
