import * as React from "react";
import {
  ArrowsClockwise as RefreshCw,
  Clock,
  Copy,
  EnvelopeSimple as Mail,
  LockSimple as Lock,
  MagnifyingGlass as Search,
  Tray as Inbox,
  X,
} from "@phosphor-icons/react";
import { Badge } from "@freemail/ui/components/ui/badge";
import { Button } from "@freemail/ui/components/ui/button";
import { Card } from "@freemail/ui/components/ui/card";
import { confirmDialog } from "@freemail/ui/components/ui/confirm-dialog";
import { EmptyState } from "@freemail/ui/components/ui/empty-state";
import { Icon } from "@freemail/ui/components/ui/icon";
import { IconButton } from "@freemail/ui/components/ui/icon-button";
import { Input } from "@freemail/ui/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@freemail/ui/components/ui/select";
import { Skeleton } from "@freemail/ui/components/ui/skeleton";
import { Switch } from "@freemail/ui/components/ui/switch";
import { cn } from "@freemail/ui/lib/utils";
import { EmailViewerDialog } from "../../components/email-viewer-dialog";
import { api } from "../../lib/api";
import { extractCode } from "../../lib/code";
import {
  copyWithToast,
  toastError,
  toastInfo,
  toastSuccess,
} from "../../lib/feedback";
import { formatTs, plainPreview } from "../../lib/format";
import type { EmailDetail, EmailItem, Session } from "../../lib/types";
import { setLoginNotice } from "../auth/login-page";
import { ChangePasswordDialog } from "./change-password-dialog";

const PAGE_SIZE = 20;

export type MailboxPageProps = {
  session: Session;
  onLogout: () => void | Promise<void>;
};

/** 单邮箱用户页面：只展示自己邮箱的邮件，支持自动刷新、搜索与修改密码 */
export function MailboxPage({ session, onLogout }: MailboxPageProps) {
  const address = session.mailboxAddress ?? "";
  const [emails, setEmails] = React.useState<EmailItem[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [initialLoading, setInitialLoading] = React.useState(true);
  const [keyword, setKeyword] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [autoRefresh, setAutoRefresh] = React.useState(false);
  const [intervalSeconds, setIntervalSeconds] = React.useState(30);
  const [passwordOpen, setPasswordOpen] = React.useState(false);

  const [detailOpen, setDetailOpen] = React.useState(false);
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<EmailDetail | null>(null);
  const [detailId, setDetailId] = React.useState<number | null>(null);

  const requestRef = React.useRef(0);

  const load = React.useCallback(
    async (silent = false) => {
      if (!address) return;
      const requestId = ++requestRef.current;
      if (!silent) setLoading(true);
      try {
        const { data } = await api.emails(address);
        if (requestId !== requestRef.current) return;
        setEmails(Array.isArray(data) ? data : []);
      } catch (err) {
        if (!silent && requestId === requestRef.current) toastError(err, "加载邮件失败");
      } finally {
        if (requestId === requestRef.current) {
          setLoading(false);
          setInitialLoading(false);
        }
      }
    },
    [address]
  );

  React.useEffect(() => {
    void load();
  }, [load]);

  // 自动刷新：只在页面可见时请求，间隔可选 10 / 30 / 60 秒
  React.useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load(true);
    }, intervalSeconds * 1000);
    return () => clearInterval(timer);
  }, [autoRefresh, intervalSeconds, load]);

  const filtered = React.useMemo(() => {
    const term = keyword.trim().toLowerCase();
    if (!term) return emails;
    return emails.filter((email) =>
      `${email.sender ?? ""} ${email.subject ?? ""} ${email.preview ?? email.content ?? ""}`
        .toLowerCase()
        .includes(term)
    );
  }, [emails, keyword]);

  const unreadCount = emails.filter((email) => !email.is_read).length;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  React.useEffect(() => {
    setPage(1);
  }, [keyword]);

  const openEmail = async (email: EmailItem) => {
    setDetailId(email.id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    setDetailOpen(true);
    try {
      const data = await api.emailDetail(email.id);
      setDetail(data);
      setEmails((list) =>
        list.map((item) => (item.id === email.id ? { ...item, is_read: 1 } : item))
      );
    } catch (err) {
      setDetailError(err instanceof Error && err.message ? err.message : "加载邮件详情失败");
    } finally {
      setDetailLoading(false);
    }
  };

  const deleteEmail = async (id: number) => {
    const confirmed = await confirmDialog({
      title: "删除邮件",
      description: "确定删除这封邮件？",
      confirmText: "删除",
      variant: "destructive",
    });
    if (!confirmed) return;
    try {
      await api.deleteEmail(id);
      toastSuccess("邮件已删除");
      if (detailId === id) setDetailOpen(false);
      void load(true);
    } catch (err) {
      toastError(err, "删除失败");
    }
  };

  const handleCopyAddress = () => {
    if (!address) return;
    void copyWithToast(address, `已复制：${address}`);
  };

  return (
    <>
      <div className="grid gap-4">
        {/* 邮箱信息卡片 */}
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary-500/15 text-primary-300">
              <Icon icon={Inbox} size="md" />
            </span>
            <h1 className="text-base font-semibold text-fg sm:text-lg">我的邮箱</h1>
            <span className="ml-auto flex items-center gap-1.5">
              <Button variant="secondary" size="sm" onClick={handleCopyAddress}>
                <Icon icon={Copy} />
                复制
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPasswordOpen(true)}>
                <Icon icon={Lock} />
                修改密码
              </Button>
            </span>
          </div>

          <div className="mt-3 flex items-center gap-2 rounded-xl border border-card-border bg-surface-subtle p-3.5">
            <Icon icon={Mail} size="lg" className="shrink-0 text-fg-45" />
            <span className="mono min-w-0 flex-1 break-all text-base font-semibold text-fg sm:text-lg">
              {address || "加载中…"}
            </span>
            <IconButton label="复制邮箱地址" variant="ghost" compact onClick={handleCopyAddress}>
              <Icon icon={Copy} />
            </IconButton>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
            <Badge variant="warning">未读 {unreadCount}</Badge>
            <Badge variant="secondary">全部 {emails.length}</Badge>

            <div className="ml-auto flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-fg-60">
                <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} aria-label="自动刷新" />
                自动刷新
              </label>
              <Select
                value={String(intervalSeconds)}
                onValueChange={(value) => setIntervalSeconds(Number(value))}
                disabled={!autoRefresh}
              >
                <SelectTrigger aria-label="刷新间隔" className="h-9 w-[5.75rem] text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10 秒</SelectItem>
                  <SelectItem value="30">30 秒</SelectItem>
                  <SelectItem value="60">60 秒</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="relative min-w-[12.5rem] flex-1">
              <Icon
                icon={Search}
                size="md"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-35"
              />
              <Input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="搜索发件人 / 主题"
                aria-label="搜索发件人或主题"
                className="pl-9"
              />
            </div>
            {keyword ? (
              <Button variant="ghost" size="sm" onClick={() => setKeyword("")}>
                <Icon icon={X} />
                清空
              </Button>
            ) : null}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void load().then(() => toastInfo("邮件列表已刷新"));
              }}
              disabled={loading}
            >
              <Icon icon={RefreshCw} className={cn(loading && "animate-spin")} />
              刷新
            </Button>
          </div>
        </Card>

        {/* 收件箱卡片 */}
        <Card className="p-3 sm:p-5">
          <div className="flex flex-wrap items-center gap-2 pb-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-fg">
              <Icon icon={Inbox} size="md" className="text-fg-45" />
              收件箱
            </h2>
            <Badge variant="outline">仅保留 24 小时</Badge>
            {loading ? (
              <span className="ml-auto inline-flex items-center gap-1.5 text-2xs text-fg-45" role="status">
                <Icon icon={RefreshCw} size="xs" className="animate-spin" />
                加载中…
              </span>
            ) : null}
          </div>

          <div className="grid gap-2">
            {initialLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-20 w-full" />
              ))
            ) : pageItems.length === 0 ? (
              <EmptyState icon={<Icon icon={Inbox} size="xl" />} className="py-10">
                {keyword ? "没有匹配的邮件" : "暂无邮件"}
              </EmptyState>
            ) : (
              pageItems.map((email) => {
                const code = (
                  email.verification_code ||
                  extractCode(email.preview || email.content || "") ||
                  ""
                )
                  .toString()
                  .trim();
                const unread = !email.is_read;
                return (
                  <div
                    key={email.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => void openEmail(email)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        void openEmail(email);
                      }
                    }}
                    className="cursor-pointer rounded-xl border border-card-border bg-surface-subtle p-3 transition-colors duration-150 hover:border-card-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-2xs text-fg-45">
                      {unread ? (
                        <span className="size-1.5 shrink-0 rounded-full bg-primary-400" aria-label="未读" />
                      ) : null}
                      <span className="min-w-0 max-w-full truncate text-fg-70">
                        {email.sender || "(未知发件人)"}
                      </span>
                      <span className="ml-auto inline-flex shrink-0 items-center gap-1">
                        <Icon icon={Clock} size="xs" />
                        {formatTs(email.received_at)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-start gap-2">
                      <span className="min-w-0 flex-1 break-words text-sm font-medium text-fg">
                        {email.subject || "(无主题)"}
                      </span>
                      {code ? (
                        <button
                          type="button"
                          title="点击复制验证码"
                          onClick={(event) => {
                            event.stopPropagation();
                            void copyWithToast(code, `验证码 ${code} 已复制`);
                          }}
                          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-selected-border bg-selected px-2.5 text-sm font-semibold text-selected-fg transition-colors hover:bg-primary-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        >
                          <span className="mono tracking-wide">{code}</span>
                          <Icon icon={Copy} size="sm" className="opacity-70" />
                        </button>
                      ) : null}
                    </div>
                    {email.preview ? (
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fg-45">
                        {plainPreview(email.preview, 120)}
                      </p>
                    ) : null}
                  </div>
                );
              })
            )}
          </div>

          {filtered.length > PAGE_SIZE ? (
            <div className="mt-3 flex items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                上一页
              </Button>
              <span className="text-2xs text-fg-45">
                {safePage} / {totalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                下一页
              </Button>
            </div>
          ) : null}
        </Card>
      </div>

      <EmailViewerDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        kind="inbox"
        loading={detailLoading}
        error={detailError}
        detail={detail}
        onDelete={(id) => void deleteEmail(id)}
      />

      <ChangePasswordDialog
        open={passwordOpen}
        onOpenChange={setPasswordOpen}
        onChanged={async () => {
          setPasswordOpen(false);
          setLoginNotice("密码已修改，请使用新密码登录");
          await onLogout();
        }}
      />
    </>
  );
}
