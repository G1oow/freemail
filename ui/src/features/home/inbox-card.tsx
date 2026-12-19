import {
  ArrowsClockwise as RefreshCw,
  Clock,
  Copy,
  PaperPlaneTilt as Send,
  Timer,
  Trash as Trash2,
  Tray as Inbox,
} from "@phosphor-icons/react";
import { Badge } from "@freemail/ui/components/ui/badge";
import { Button } from "@freemail/ui/components/ui/button";
import { Card } from "@freemail/ui/components/ui/card";
import { EmptyState } from "@freemail/ui/components/ui/empty-state";
import { Icon } from "@freemail/ui/components/ui/icon";
import { IconButton } from "@freemail/ui/components/ui/icon-button";
import { Skeleton } from "@freemail/ui/components/ui/skeleton";
import { cn } from "@freemail/ui/lib/utils";
import { extractCode } from "../../lib/code";
import { formatTs, plainPreview, sentStatusMeta } from "../../lib/format";
import type { EmailItem } from "../../lib/types";

export type InboxCardProps = {
  current: string | null;
  view: "inbox" | "sent";
  onViewChange: (view: "inbox" | "sent") => void;
  items: EmailItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  loading: boolean;
  countdown: number;
  onPageChange: (page: number) => void;
  onCopy: (email: EmailItem) => void;
  onOpen: (email: EmailItem, kind: "inbox" | "sent") => void;
  onDelete: (email: EmailItem, kind: "inbox" | "sent") => void;
  onRefresh: () => void;
};

function shortRecipients(raw?: string): string {
  const list = (raw || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  if (list.length === 0) return "";
  const head = list.slice(0, 2).join(", ");
  return list.length > 2 ? `${head} 等${list.length}人` : head;
}

/** 首页邮件列表卡片：收件箱 / 发件箱切换、自动刷新倒计时、分页 */
export function InboxCard({
  current,
  view,
  onViewChange,
  items,
  totalCount,
  page,
  pageSize,
  loading,
  countdown,
  onPageChange,
  onCopy,
  onOpen,
  onDelete,
  onRefresh,
}: InboxCardProps) {
  if (!current) {
    return (
      <Card>
        <EmptyState
          icon={<Icon icon={Inbox} size="xl" />}
          className="border-0 py-10"
        >
          选择或生成一个邮箱后，收件箱与发件箱会显示在这里
        </EmptyState>
      </Card>
    );
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const isSent = view === "sent";

  return (
    <Card className="p-3 sm:p-5">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 pb-3">
        <div className="inline-flex items-center gap-0.5 rounded-xl border border-seg-track-border bg-seg-track p-0.5">
          {(["inbox", "sent"] as const).map((itemView) => (
            <button
              key={itemView}
              type="button"
              aria-pressed={view === itemView}
              onClick={() => onViewChange(itemView)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-[0.625rem] px-3 text-xs font-medium transition-colors duration-150",
                view === itemView
                  ? "border border-seg-active-border bg-seg-active text-seg-active-fg shadow-sm"
                  : "border border-transparent text-fg-45 hover:text-fg-70"
              )}
            >
              <Icon icon={itemView === "inbox" ? Inbox : Send} size="sm" />
              {itemView === "inbox" ? "收件箱" : "发件箱"}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-2xs text-fg-45" role="status" aria-live="polite">
          {loading ? (
            <>
              <Icon icon={RefreshCw} size="xs" className="animate-spin" />
              加载中…
            </>
          ) : (
            <>
              <Icon icon={Timer} size="xs" />
              {countdown}s 后刷新
            </>
          )}
        </div>

        <IconButton
          label="刷新邮件"
          variant="ghost"
          compact
          onClick={onRefresh}
          disabled={loading}
          className="ml-auto"
        >
          <Icon icon={RefreshCw} className={cn(loading && "animate-spin")} />
        </IconButton>
      </div>

      <div className="grid gap-2">
        {loading && items.length === 0 ? (
          Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-24 w-full" />)
        ) : items.length === 0 ? (
          <EmptyState icon={<Icon icon={isSent ? Send : Inbox} size="xl" />} className="py-10">
            {isSent ? "暂无发件记录" : "暂无邮件"}
          </EmptyState>
        ) : (
          items.map((email) => {
            const status = isSent ? sentStatusMeta(email.status) : null;
            const rawText = isSent
              ? email.text_content || email.html_content || ""
              : email.preview || email.content || email.html_content || "";
            const preview = plainPreview(rawText, 100);
            const code = isSent
              ? ""
              : (email.verification_code || extractCode(rawText) || "").toString().trim();
            const time = formatTs(email.received_at || email.created_at);
            const recipients = shortRecipients(email.recipients || email.to_addrs);
            const unread = !isSent && !email.is_read;

            return (
              <div
                key={email.id}
                role="button"
                tabIndex={0}
                onClick={() => onOpen(email, isSent ? "sent" : "inbox")}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onOpen(email, isSent ? "sent" : "inbox");
                  }
                }}
                className="group cursor-pointer rounded-xl border border-card-border bg-surface-subtle p-3 transition-colors duration-150 hover:border-card-border-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-fg-45">
                  {unread ? (
                    <span className="size-1.5 shrink-0 rounded-full bg-primary-400" aria-label="未读" />
                  ) : null}
                  {isSent ? (
                    <span className="min-w-0 max-w-full truncate">
                      收件人{" "}
                      <span className="text-fg-70">{recipients || "(未知)"}</span>
                    </span>
                  ) : (
                    <span className="min-w-0 max-w-full truncate">
                      发件人{" "}
                      <span className="text-fg-70">{email.sender || "(未知发件人)"}</span>
                    </span>
                  )}
                  {!isSent && recipients ? (
                    <span className="hidden min-w-0 max-w-[40%] truncate sm:inline">
                      收件人 <span className="text-fg-70">{recipients}</span>
                    </span>
                  ) : null}
                  <span className="ml-auto inline-flex shrink-0 items-center gap-1">
                    <Icon icon={Clock} size="xs" />
                    {time}
                  </span>
                </div>

                <div className="mt-1.5 flex items-start gap-2">
                  <span className="min-w-0 flex-1 break-words text-sm font-medium leading-snug text-fg">
                    {email.subject || "(无主题)"}
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    {status ? <Badge variant={status.tone}>{status.label}</Badge> : null}
                    {!isSent && code ? (
                      <button
                        type="button"
                        title="点击复制验证码"
                        onClick={(event) => {
                          event.stopPropagation();
                          onCopy(email);
                        }}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border border-selected-border bg-selected px-2.5 text-sm font-semibold text-selected-fg transition-colors hover:bg-primary-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      >
                        <span className="mono tracking-wide">{code}</span>
                        <Icon icon={Copy} size="sm" className="opacity-70" />
                      </button>
                    ) : null}
                    {!isSent && !code ? (
                      <IconButton
                        label="复制邮件内容"
                        variant="ghost"
                        compact
                        onClick={(event) => {
                          event.stopPropagation();
                          onCopy(email);
                        }}
                      >
                        <Icon icon={Copy} />
                      </IconButton>
                    ) : null}
                    <IconButton
                      label={isSent ? "删除发送记录" : "删除邮件"}
                      variant="ghost"
                      compact
                      className="border border-transparent bg-ink/5 text-fg-45 hover:border-danger-note-border hover:bg-danger-note-bg hover:text-danger-note-fg [&_svg]:size-5"
                      onClick={(event) => {
                        event.stopPropagation();
                        onDelete(email, isSent ? "sent" : "inbox");
                      }}
                    >
                      <Icon icon={Trash2} />
                    </IconButton>
                  </span>
                </div>

                {preview ? (
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fg-45">{preview}</p>
                ) : null}
              </div>
            );
          })
        )}
      </div>

      {totalCount > pageSize ? (
        <div className="mt-3 flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            上一页
          </Button>
          <span className="text-2xs text-fg-45">
            {page} / {totalPages}
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            下一页
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
