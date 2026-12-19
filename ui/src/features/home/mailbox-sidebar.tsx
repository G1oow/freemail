import {
  ArrowsClockwise as RefreshCw,
  CaretDoubleRight as PanelLeftOpen,
  MagnifyingGlass as Search,
  PushPin as Pin,
  SidebarSimple as PanelLeftClose,
  Trash as Trash2,
  Tray as Inbox,
} from "@phosphor-icons/react";
import { Button } from "@freemail/ui/components/ui/button";
import { Card } from "@freemail/ui/components/ui/card";
import { EmptyState } from "@freemail/ui/components/ui/empty-state";
import { Icon } from "@freemail/ui/components/ui/icon";
import { IconButton } from "@freemail/ui/components/ui/icon-button";
import { Input } from "@freemail/ui/components/ui/input";
import { Skeleton } from "@freemail/ui/components/ui/skeleton";
import { cn } from "@freemail/ui/lib/utils";
import { formatTs } from "../../lib/format";
import type { Mailbox } from "../../lib/types";

export type MailboxSidebarProps = {
  mailboxes: Mailbox[];
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  search: string;
  onSearchChange: (value: string) => void;
  current: string | null;
  quotaText: string | null;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onSelect: (address: string) => void;
  onPin: (address: string) => void;
  onDelete: (address: string) => void;
  onRefresh: () => void;
  onPageChange: (page: number) => void;
};

/** 首页左侧历史邮箱列表：搜索、分页、置顶、删除、收起 */
export function MailboxSidebar({
  mailboxes,
  total,
  page,
  pageSize,
  loading,
  search,
  onSearchChange,
  current,
  quotaText,
  collapsed,
  onToggleCollapsed,
  onSelect,
  onPin,
  onDelete,
  onRefresh,
  onPageChange,
}: MailboxSidebarProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  if (collapsed) {
    return (
      <>
        {/* 桌面端：48px 竖向细轨，只保留展开按钮。收起态不再套 Card（Card 自带的 sm:p-6 会把 44px 栏撑成一块肥大的空白卡） */}
        <div className="hidden self-start rounded-2xl border border-card-border bg-surface p-1.5 shadow-(--surface-shadow) transition-[border-color] duration-200 hover:border-card-border-hover lg:sticky lg:top-20 lg:flex lg:flex-col lg:items-center">
          <IconButton label="展开历史邮箱" variant="ghost" compact onClick={onToggleCollapsed}>
            <Icon icon={PanelLeftOpen} />
          </IconButton>
        </div>
        {/* 移动端：单行紧凑条 */}
        <div className="flex items-center gap-2 rounded-2xl border border-card-border bg-surface p-1.5 shadow-(--surface-shadow) lg:hidden">
          <IconButton label="展开历史邮箱" variant="ghost" compact onClick={onToggleCollapsed}>
            <Icon icon={PanelLeftOpen} />
          </IconButton>
          <span className="min-w-0 flex-1 truncate text-xs text-fg-45">
            历史邮箱 · {total} 个{quotaText ? `（${quotaText}）` : ""}
          </span>
        </div>
      </>
    );
  }

  return (
    <Card className="p-3 sm:p-4 lg:sticky lg:top-20">
      <div className="flex items-center justify-between gap-2 pb-3">
        <div className="flex min-w-0 items-center gap-2 text-sm font-semibold text-fg">
          <Icon icon={Inbox} size="md" className="shrink-0 text-fg-45" />
          <span className="truncate">历史邮箱</span>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          {quotaText ? (
            <span className="mr-1 whitespace-nowrap text-2xs text-fg-45" title="邮箱配额">
              {quotaText}
            </span>
          ) : null}
          <IconButton label="刷新历史邮箱" variant="ghost" compact onClick={onRefresh} disabled={loading}>
            <Icon icon={RefreshCw} className={cn(loading && "animate-spin")} />
          </IconButton>
          <IconButton
            label="收起历史邮箱"
            variant="ghost"
            compact
            onClick={onToggleCollapsed}
            className="hidden lg:inline-flex"
          >
            <Icon icon={PanelLeftClose} />
          </IconButton>
        </div>
      </div>

      <div className="relative pb-3">
        <Icon
          icon={Search}
          size="md"
          className="pointer-events-none absolute left-3 top-[calc(50%-0.375rem)] -translate-y-1/2 text-fg-35"
        />
        <Input
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="搜索历史邮箱"
          aria-label="搜索历史邮箱"
          className="h-10 pl-9"
        />
      </div>

      <div className="grid gap-1.5">
        {loading && mailboxes.length === 0 ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)
        ) : mailboxes.length === 0 ? (
          <EmptyState>暂无邮箱</EmptyState>
        ) : (
          mailboxes.map((mailbox) => {
            const active = mailbox.address === current;
            return (
              <div
                key={mailbox.address}
                className={cn(
                  "flex items-start gap-1 rounded-xl border px-2.5 py-2 transition-colors",
                  active
                    ? "border-selected-border bg-selected"
                    : "border-card-border bg-surface-subtle hover:border-card-border-hover"
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(mailbox.address)}
                  title={mailbox.address}
                  className="min-w-0 flex-1 rounded-md text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <span className="flex items-center gap-1">
                    {mailbox.is_pinned ? (
                      <Icon icon={Pin} size="xs" className="shrink-0 text-primary-400" />
                    ) : null}
                    <span
                      className={cn(
                        "mono truncate text-xs",
                        active ? "font-medium text-selected-fg" : "text-fg-80"
                      )}
                    >
                      {mailbox.address}
                    </span>
                  </span>
                  <span className="mt-0.5 block truncate text-2xs text-fg-35">
                    {formatTs(mailbox.created_at)}
                  </span>
                </button>
                <div className="flex shrink-0 items-center gap-0.5">
                  <IconButton
                    label={mailbox.is_pinned ? "取消置顶" : "置顶"}
                    variant="ghost"
                    compact
                    onClick={() => onPin(mailbox.address)}
                    className={cn(mailbox.is_pinned && "text-primary-400")}
                  >
                    <Icon icon={Pin} />
                  </IconButton>
                  <IconButton
                    label="删除邮箱"
                    variant="ghost"
                    compact
                    onClick={() => onDelete(mailbox.address)}
                    className="border border-transparent bg-ink/5 text-fg-45 hover:border-danger-note-border hover:bg-danger-note-bg hover:text-danger-note-fg"
                  >
                    <Icon icon={Trash2} />
                  </IconButton>
                </div>
              </div>
            );
          })
        )}
      </div>

      {total > pageSize ? (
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
