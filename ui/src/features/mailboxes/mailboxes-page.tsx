import * as React from "react";
import {
  ArrowCounterClockwise as RotateCcw,
  ArrowsClockwise as RefreshCw,
  CheckCircle as CircleCheck,
  Copy,
  EnvelopeSimple as Mail,
  Eraser,
  Key as KeyRound,
  List,
  LockSimple as Lock,
  MagnifyingGlass as Search,
  Package,
  PushPin as Pin,
  ShareFat as Forward,
  SquaresFour as LayoutGrid,
  Star,
  Trash as Trash2,
  XCircle as CircleX,
} from "@phosphor-icons/react";
import { Badge } from "@freemail/ui/components/ui/badge";
import { Button } from "@freemail/ui/components/ui/button";
import { Card } from "@freemail/ui/components/ui/card";
import { confirmDialog } from "@freemail/ui/components/ui/confirm-dialog";
import { EmptyState } from "@freemail/ui/components/ui/empty-state";
import { Icon, type IconGlyph } from "@freemail/ui/components/ui/icon";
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
import { cn } from "@freemail/ui/lib/utils";
import { ForwardDialog } from "../../components/forward-dialog";
import { api } from "../../lib/api";
import { copyWithToast, toastError, toastSuccess } from "../../lib/feedback";
import { formatTs } from "../../lib/format";
import { navigate } from "../../lib/routes";
import type { Mailbox } from "../../lib/types";
import { BatchDialog, type BatchAction } from "./batch-dialog";
import { PasswordDialog, type PasswordDialogTarget } from "./password-dialog";

const PAGE_SIZE = 20;
const VIEW_KEY = "mailfree:mailboxes:view";

type Filters = {
  q: string;
  domain: string;
  login: string;
  favorite: string;
  forward: string;
};

const EMPTY_FILTERS: Filters = { q: "", domain: "", login: "", favorite: "", forward: "" };
const ALL = "__all__";

const BATCH_BUTTONS: Array<{
  action: BatchAction;
  label: string;
  icon: IconGlyph;
}> = [
  { action: "allow", label: "批量放行", icon: CircleCheck },
  { action: "deny", label: "批量禁止", icon: CircleX },
  { action: "favorite", label: "批量收藏", icon: Star },
  { action: "unfavorite", label: "批量取消收藏", icon: Star },
  { action: "forward", label: "批量转发", icon: Forward },
  { action: "clear-forward", label: "清除转发", icon: Eraser },
];

/** 所有邮箱：筛选、搜索、批量操作、网格/列表视图与单邮箱设置（仅超级管理员与演示模式） */
export function MailboxesPage() {
  const [filters, setFilters] = React.useState<Filters>(EMPTY_FILTERS);
  const [searchInput, setSearchInput] = React.useState("");
  const [page, setPage] = React.useState(1);
  const [list, setList] = React.useState<Mailbox[]>([]);
  const [total, setTotal] = React.useState(0);
  const [loading, setLoading] = React.useState(false);
  const [domains, setDomains] = React.useState<string[]>([]);
  const [view, setView] = React.useState<"grid" | "list">(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "list" ? "list" : "grid";
    } catch {
      return "grid";
    }
  });
  const [batchAction, setBatchAction] = React.useState<BatchAction | null>(null);
  const [passwordTarget, setPasswordTarget] = React.useState<PasswordDialogTarget | null>(null);
  const [forwardTarget, setForwardTarget] = React.useState<Mailbox | null>(null);
  const requestRef = React.useRef(0);

  const load = React.useCallback(async () => {
    const requestId = ++requestRef.current;
    setLoading(true);
    try {
      const data = await api.mailboxes({
        page,
        size: PAGE_SIZE,
        ...(filters.q ? { q: filters.q } : {}),
        ...(filters.domain ? { domain: filters.domain } : {}),
        ...(filters.login ? { login: filters.login } : {}),
        ...(filters.favorite ? { favorite: filters.favorite } : {}),
        ...(filters.forward ? { forward: filters.forward } : {}),
      });
      if (requestId !== requestRef.current) return;
      const items = Array.isArray(data) ? data : (data?.list ?? []);
      const nextTotal = typeof data?.total === "number" ? data.total : items.length;
      setList(items);
      setTotal(nextTotal);
      if (items.length === 0 && page > 1 && nextTotal > 0) {
        setPage((value) => Math.max(1, value - 1));
      }
    } catch (err) {
      if (requestId === requestRef.current) toastError(err, "加载邮箱列表失败");
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, [filters, page]);

  React.useEffect(() => {
    void load();
  }, [load]);

  React.useEffect(() => {
    void (async () => {
      try {
        const result = await api.domains();
        if (Array.isArray(result)) setDomains([...result].sort());
      } catch {
        // 域名筛选拿不到时保留「全部域名」
      }
    })();
  }, []);

  // 搜索防抖
  React.useEffect(() => {
    const timer = setTimeout(() => {
      const q = searchInput.trim();
      setFilters((prev) => (prev.q === q ? prev : { ...prev, q }));
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const setFilter = (key: keyof Filters, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value === ALL ? "" : value }));
    setPage(1);
  };

  const hasFilter = Boolean(
    filters.q || filters.domain || filters.login || filters.favorite || filters.forward
  );

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSearchInput("");
    setPage(1);
  };

  const switchView = (next: "grid" | "list") => {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // ignore
    }
  };

  const openMailbox = (address: string) => {
    navigate(`/?mailbox=${encodeURIComponent(address)}`);
  };

  const handleCopy = (address: string) => {
    void copyWithToast(address, `已复制：${address}`);
  };

  const handlePin = async (address: string) => {
    try {
      await api.pinMailbox(address);
      toastSuccess("置顶状态已更新");
      void load();
    } catch (err) {
      toastError(err, "操作失败");
    }
  };

  const handleFavorite = async (mailbox: Mailbox) => {
    try {
      const result = await api.toggleFavorite(mailbox.id);
      toastSuccess(result.is_favorite ? "已收藏" : "已取消收藏");
      void load();
    } catch (err) {
      toastError(err, "操作失败");
    }
  };

  const handleToggleLogin = async (mailbox: Mailbox) => {
    const next = !mailbox.can_login;
    try {
      await api.setMailboxLogin(mailbox.address, next);
      toastSuccess(next ? "已允许登录" : "已禁止登录");
      void load();
    } catch (err) {
      toastError(err, "操作失败");
    }
  };

  const handleDelete = async (mailbox: Mailbox) => {
    const confirmed = await confirmDialog({
      title: "删除邮箱",
      description: `确定删除邮箱 ${mailbox.address}？所有邮件将被清空。`,
      confirmText: "删除",
      variant: "destructive",
    });
    if (!confirmed) return;
    try {
      await api.deleteMailbox(mailbox.address);
      toastSuccess("邮箱已删除");
      void load();
    } catch (err) {
      toastError(err, "删除失败");
    }
  };

  const renderActions = (mailbox: Mailbox) => {
    const pinned = Boolean(mailbox.is_pinned);
    const favorite = Boolean(mailbox.is_favorite);
    const canLogin = Boolean(mailbox.can_login);
    const passwordIsDefault = Boolean(mailbox.password_is_default);
    return (
      <div className="flex flex-wrap items-center gap-0.5 text-fg-45">
        <IconButton compact label="复制地址" variant="ghost" onClick={() => handleCopy(mailbox.address)}>
          <Icon icon={Copy} />
        </IconButton>
        <IconButton compact label="查看邮件" variant="ghost" onClick={() => openMailbox(mailbox.address)}>
          <Icon icon={Mail} />
        </IconButton>
        <IconButton
          compact
          label={pinned ? "取消置顶" : "置顶"}
          variant="ghost"
          className={cn(pinned && "text-primary-400")}
          onClick={() => void handlePin(mailbox.address)}
        >
          <Icon icon={Pin} />
        </IconButton>
        <IconButton
          compact
          label={favorite ? "取消收藏" : "收藏"}
          variant="ghost"
          className={cn(favorite && "text-amber-400")}
          onClick={() => void handleFavorite(mailbox)}
        >
          <Icon icon={Star} weight={favorite ? "fill" : undefined} className={cn(favorite && "text-amber-400")} />
        </IconButton>
        <IconButton
          compact
          label={canLogin ? "禁止登录" : "允许登录"}
          variant="ghost"
          className={cn(canLogin && "text-success-note-fg")}
          onClick={() => void handleToggleLogin(mailbox)}
        >
          <Icon icon={KeyRound} />
        </IconButton>
        <IconButton
          compact
          label="设置转发"
          variant="ghost"
          className={cn(mailbox.forward_to && "text-info-note-fg")}
          onClick={() => setForwardTarget(mailbox)}
        >
          <Icon icon={Forward} />
        </IconButton>
        <IconButton
          compact
          label={passwordIsDefault ? "设置密码" : "重置密码"}
          variant="ghost"
          onClick={() =>
            setPasswordTarget({ address: mailbox.address, isDefault: passwordIsDefault })
          }
        >
          <Icon icon={passwordIsDefault ? KeyRound : Lock} />
        </IconButton>
        <IconButton
          compact
          label="删除邮箱"
          variant="ghost"
          className="border border-transparent bg-ink/5 hover:border-danger-note-border hover:bg-danger-note-bg hover:text-danger-note-fg"
          onClick={() => void handleDelete(mailbox)}
        >
          <Icon icon={Trash2} />
        </IconButton>
      </div>
    );
  };

  const renderBadges = (mailbox: Mailbox) => {
    const favorite = Boolean(mailbox.is_favorite);
    const canLogin = Boolean(mailbox.can_login);
    const passwordIsDefault = Boolean(mailbox.password_is_default);
    return (
      <div className="flex flex-wrap items-center gap-1">
        {mailbox.is_pinned ? (
          <Badge variant="default">
            <Icon icon={Pin} size="xs" />
            置顶
          </Badge>
        ) : null}
        <Badge variant={favorite ? "warning" : "secondary"}>
          <Icon icon={Star} size="xs" weight={favorite ? "fill" : undefined} className={cn(favorite && "text-amber-400")} />
          {favorite ? "已收藏" : "未收藏"}
        </Badge>
        <Badge variant={canLogin ? "success" : "secondary"}>
          {canLogin ? "可登录" : "禁止登录"}
        </Badge>
        <Badge variant={passwordIsDefault ? "secondary" : "info"}>
          {passwordIsDefault ? "默认密码" : "已设密码"}
        </Badge>
        {mailbox.forward_to ? (
          <Badge variant="info" title={`转发到 ${mailbox.forward_to}`} className="max-w-full">
            <Icon icon={Forward} size="xs" />
            <span className="max-w-[10rem] truncate">{mailbox.forward_to}</span>
          </Badge>
        ) : null}
      </div>
    );
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <div className="grid gap-4">
        <Card>
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary-500/15 text-primary-300">
              <Icon icon={Package} size="md" />
            </span>
            <h1 className="text-base font-semibold text-fg sm:text-lg">所有邮箱</h1>
            <Badge variant="secondary">{total} 个</Badge>
            <IconButton
              label="刷新邮箱列表"
              variant="ghost"
              compact
              className="ml-auto"
              disabled={loading}
              onClick={() => void load()}
            >
              <Icon icon={RefreshCw} className={cn(loading && "animate-spin")} />
            </IconButton>
          </div>

          {/* 搜索 + 筛选 */}
          <div className="mt-4 grid gap-2 lg:grid-cols-[minmax(13.75rem,1fr)_repeat(4,minmax(7.5rem,10rem))]">
            <div className="flex gap-2">
              <div className="relative min-w-0 flex-1">
                <Icon
                  icon={Search}
                  size="md"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg-35"
                />
                <Input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      setFilters((prev) => ({ ...prev, q: searchInput.trim() }));
                      setPage(1);
                    }
                  }}
                  placeholder="搜索邮箱地址"
                  aria-label="搜索邮箱地址"
                  className="pl-9"
                />
              </div>
              <Button
                variant="secondary"
                onClick={() => {
                  setFilters((prev) => ({ ...prev, q: searchInput.trim() }));
                  setPage(1);
                }}
                className="shrink-0"
              >
                搜索
              </Button>
            </div>

            <Select value={filters.domain || ALL} onValueChange={(value) => setFilter("domain", value)}>
              <SelectTrigger aria-label="按域名筛选">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>全部域名</SelectItem>
                {domains.map((domain) => (
                  <SelectItem key={domain} value={domain}>
                    @{domain}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={filters.login || ALL} onValueChange={(value) => setFilter("login", value)}>
              <SelectTrigger aria-label="按登录权限筛选">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>登录状态</SelectItem>
                <SelectItem value="allowed">允许登录</SelectItem>
                <SelectItem value="denied">禁止登录</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.favorite || ALL} onValueChange={(value) => setFilter("favorite", value)}>
              <SelectTrigger aria-label="按收藏状态筛选">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>收藏状态</SelectItem>
                <SelectItem value="favorite">已收藏</SelectItem>
                <SelectItem value="not-favorite">未收藏</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filters.forward || ALL} onValueChange={(value) => setFilter("forward", value)}>
              <SelectTrigger aria-label="按转发状态筛选">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>转发状态</SelectItem>
                <SelectItem value="has-forward">已设置转发</SelectItem>
                <SelectItem value="no-forward">未设置转发</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* 批量操作 + 视图切换 */}
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            {BATCH_BUTTONS.map(({ action, label, icon: BatchIcon }) => (
              <Button
                key={action}
                variant="outline"
                size="sm"
                onClick={() => setBatchAction(action)}
              >
                <Icon icon={BatchIcon} />
                {label}
              </Button>
            ))}
            {hasFilter ? (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <Icon icon={RotateCcw} />
                重置筛选
              </Button>
            ) : null}
            <div className="ml-auto inline-flex items-center gap-0.5 rounded-xl border border-seg-track-border bg-seg-track p-0.5">
              <IconButton
                label="卡片网格视图"
                variant="ghost"
                compact
                aria-pressed={view === "grid"}
                className={cn(
                  view === "grid" && "border border-seg-active-border bg-seg-active text-seg-active-fg"
                )}
                onClick={() => switchView("grid")}
              >
                <Icon icon={LayoutGrid} />
              </IconButton>
              <IconButton
                label="列表行视图"
                variant="ghost"
                compact
                aria-pressed={view === "list"}
                className={cn(
                  view === "list" && "border border-seg-active-border bg-seg-active text-seg-active-fg"
                )}
                onClick={() => switchView("list")}
              >
                <Icon icon={List} />
              </IconButton>
            </div>
          </div>
        </Card>

        {loading && list.length === 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-36 w-full" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <Card>
            <EmptyState icon={<Icon icon={Package} size="xl" />}>
              {hasFilter ? "没有符合筛选条件的邮箱" : "暂无邮箱"}
            </EmptyState>
          </Card>
        ) : view === "grid" ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {list.map((mailbox) => (
              <article
                key={mailbox.address}
                className="flex flex-col gap-2.5 rounded-2xl border border-card-border bg-surface p-3.5 shadow-(--surface-shadow) transition-[border-color] duration-200 hover:border-card-border-hover"
              >
                <button
                  type="button"
                  onClick={() => openMailbox(mailbox.address)}
                  title={`在首页查看 ${mailbox.address}`}
                  className="min-w-0 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  <span className="mono block break-all text-sm font-medium text-fg">
                    {mailbox.address}
                  </span>
                  <span className="mt-0.5 block text-2xs text-fg-35">
                    {formatTs(mailbox.created_at)}
                  </span>
                </button>
                {renderBadges(mailbox)}
                <div className="mt-auto border-t border-card-border pt-1.5">
                  {renderActions(mailbox)}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="grid gap-2">
            {list.map((mailbox) => (
              <article
                key={mailbox.address}
                className="flex flex-col gap-2 rounded-2xl border border-card-border bg-surface p-3 shadow-(--surface-shadow) transition-[border-color] duration-200 hover:border-card-border-hover sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => openMailbox(mailbox.address)}
                    className="min-w-0 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <span className="mono block truncate text-sm font-medium text-fg">
                      {mailbox.address}
                    </span>
                    <span className="mt-0.5 block text-2xs text-fg-35">
                      {formatTs(mailbox.created_at)}
                    </span>
                  </button>
                  <div className="mt-1.5">{renderBadges(mailbox)}</div>
                </div>
                <div className="shrink-0">{renderActions(mailbox)}</div>
              </article>
            ))}
          </div>
        )}

        {total > PAGE_SIZE ? (
          <div className="flex items-center justify-between gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
            >
              上一页
            </Button>
            <span className="text-xs text-fg-45">
              第 {page} / {totalPages} 页（共 {total} 个）
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((value) => value + 1)}
            >
              下一页
            </Button>
          </div>
        ) : null}
      </div>

      <BatchDialog
        action={batchAction}
        onClose={() => setBatchAction(null)}
        onDone={() => void load()}
      />
      <PasswordDialog
        target={passwordTarget}
        onClose={() => setPasswordTarget(null)}
        onDone={() => void load()}
      />
      <ForwardDialog
        open={forwardTarget !== null}
        onOpenChange={(open) => {
          if (!open) setForwardTarget(null);
        }}
        mailboxId={forwardTarget?.id ?? null}
        address={forwardTarget?.address ?? ""}
        currentForwardTo={forwardTarget?.forward_to ?? null}
        onSaved={() => void load()}
      />
    </>
  );
}
