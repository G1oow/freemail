import * as React from "react";
import {
  ArrowsClockwise as RefreshCw,
  EnvelopeSimple as Mail,
  PaperPlaneTilt as Send,
  PencilSimple as Pencil,
  ShieldCheck,
  Tray as Inbox,
  UserMinus,
  UserPlus,
  Users,
} from "@phosphor-icons/react";
import { Badge } from "@freemail/ui/components/ui/badge";
import { Button } from "@freemail/ui/components/ui/button";
import { Card } from "@freemail/ui/components/ui/card";
import { confirmDialog } from "@freemail/ui/components/ui/confirm-dialog";
import { EmptyState } from "@freemail/ui/components/ui/empty-state";
import { Icon, type IconGlyph } from "@freemail/ui/components/ui/icon";
import { IconButton } from "@freemail/ui/components/ui/icon-button";
import { Skeleton } from "@freemail/ui/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from "@freemail/ui/components/ui/table";
import { cn } from "@freemail/ui/lib/utils";
import { Link } from "../../lib/routes";
import { api } from "../../lib/api";
import { toastError, toastSuccess } from "../../lib/feedback";
import { formatTs } from "../../lib/format";
import type { UserItem, UserMailbox } from "../../lib/types";
import { AssignDialog, CreateUserDialog, EditUserDialog } from "./user-dialogs";

const USER_PAGE_SIZE = 20;
const MAILBOX_PAGE_SIZE = 20;

function StatCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: IconGlyph;
  label: string;
  value: number;
  tone: string;
}) {
  return (
    <Card className="flex items-center gap-3 p-3.5 sm:p-4">
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tone)}>
        <Icon icon={icon} size="lg" />
      </span>
      <span className="min-w-0">
        <span className="block text-xl font-semibold leading-tight text-fg">{value}</span>
        <span className="block truncate text-2xs text-fg-45">{label}</span>
      </span>
    </Card>
  );
}

/** 用户管理：统计卡片、用户表格、用户邮箱面板与创建/编辑/分配弹窗（仅超级管理员与演示模式） */
export function AdminPage() {
  const [users, setUsers] = React.useState<UserItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [stats, setStats] = React.useState({ adminCount: 0, totalMailboxes: 0, activeCount: 0 });
  const [page, setPage] = React.useState(1);
  const [loading, setLoading] = React.useState(false);
  const [usersError, setUsersError] = React.useState<string | null>(null);

  const [selectedUser, setSelectedUser] = React.useState<UserItem | null>(null);
  const [userMailboxes, setUserMailboxes] = React.useState<UserMailbox[]>([]);
  const [mailboxTotal, setMailboxTotal] = React.useState(0);
  const [mailboxPage, setMailboxPage] = React.useState(1);
  const [mailboxLoading, setMailboxLoading] = React.useState(false);

  const [createOpen, setCreateOpen] = React.useState(false);
  const [editTarget, setEditTarget] = React.useState<UserItem | null>(null);
  const [assignMode, setAssignMode] = React.useState<"assign" | "unassign" | null>(null);

  const userRequestRef = React.useRef(0);

  const loadUsers = React.useCallback(async (targetPage: number) => {
    const requestId = ++userRequestRef.current;
    setLoading(true);
    try {
      const data = await api.users({ page: targetPage, size: USER_PAGE_SIZE });
      if (requestId !== userRequestRef.current) return;
      const list = Array.isArray(data) ? data : (data?.list ?? []);
      const nextTotal = typeof data?.total === "number" ? data.total : list.length;
      setUsers(list);
      setTotal(nextTotal);
      setStats({
        adminCount: data?.admin_count ?? 0,
        totalMailboxes: data?.total_mailboxes ?? 0,
        activeCount: data?.active_count ?? 0,
      });
      setUsersError(null);
      if (list.length === 0 && targetPage > 1 && nextTotal > 0) {
        setPage((value) => Math.max(1, value - 1));
      }
    } catch (err) {
      if (requestId === userRequestRef.current) {
        setUsersError(err instanceof Error && err.message ? err.message : "加载用户列表失败");
      }
    } finally {
      if (requestId === userRequestRef.current) setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadUsers(page);
  }, [loadUsers, page]);

  const loadUserMailboxes = React.useCallback(async (userId: number, pageNumber: number) => {
    setMailboxLoading(true);
    try {
      const data = await api.userMailboxes(userId, { page: pageNumber, size: MAILBOX_PAGE_SIZE });
      const list = Array.isArray(data) ? data : (data?.list ?? []);
      const nextTotal =
        !Array.isArray(data) && data && typeof data.total === "number" ? data.total : list.length;
      setUserMailboxes(list);
      setMailboxTotal(nextTotal);
    } catch (err) {
      toastError(err, "加载用户邮箱失败");
    } finally {
      setMailboxLoading(false);
    }
  }, []);

  const selectUser = (user: UserItem) => {
    setSelectedUser(user);
    setMailboxPage(1);
    setUserMailboxes([]);
    setMailboxTotal(0);
    void loadUserMailboxes(user.id, 1);
  };

  const refreshAfterMutation = (affectedUsername?: string) => {
    void loadUsers(page);
    if (selectedUser) {
      if (!affectedUsername || selectedUser.username === affectedUsername) {
        void loadUserMailboxes(selectedUser.id, mailboxPage);
      }
    }
  };

  const handleUnassign = async (address: string) => {
    if (!selectedUser) return;
    const confirmed = await confirmDialog({
      title: "取消分配",
      description: `确定取消分配邮箱 ${address}？`,
      confirmText: "取消分配",
      variant: "destructive",
    });
    if (!confirmed) return;
    try {
      await api.unassignMailbox(selectedUser.username, address);
      toastSuccess("已取消分配");
      refreshAfterMutation(selectedUser.username);
    } catch (err) {
      toastError(err, "取消分配失败");
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / USER_PAGE_SIZE));
  const mailboxTotalPages = Math.max(1, Math.ceil(mailboxTotal / MAILBOX_PAGE_SIZE));

  return (
    <>
      <div className="grid gap-4">
        {/* 统计卡片 */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard
            icon={Users}
            label="总用户数"
            value={total}
            tone="bg-primary-500/15 text-primary-300"
          />
          <StatCard
            icon={ShieldCheck}
            label="管理员"
            value={stats.adminCount}
            tone="bg-info-note-bg text-info-note-fg"
          />
          <StatCard
            icon={Mail}
            label="邮箱总数"
            value={stats.totalMailboxes}
            tone="bg-success-note-bg text-success-note-fg"
          />
          <StatCard
            icon={Send}
            label="可发件用户"
            value={stats.activeCount}
            tone="bg-warning-note-bg text-warning-note-fg"
          />
        </div>

        {/* 用户列表 */}
        <Card className="p-3 sm:p-5">
          <div className="flex flex-wrap items-center gap-2 pb-3">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary-500/15 text-primary-300">
              <Icon icon={Users} size="md" />
            </span>
            <h1 className="text-base font-semibold text-fg sm:text-lg">用户管理</h1>
            <Badge variant="secondary">{total} 人</Badge>
            <span className="ml-auto flex flex-wrap items-center gap-1.5">
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Icon icon={UserPlus} />
                创建用户
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setAssignMode("assign")}>
                <Icon icon={Mail} />
                分配邮箱
              </Button>
              <Button variant="outline" size="sm" onClick={() => setAssignMode("unassign")}>
                <Icon icon={UserMinus} />
                取消分配
              </Button>
              <IconButton
                label="刷新用户列表"
                variant="ghost"
                compact
                disabled={loading}
                onClick={() => void loadUsers(page)}
              >
                <Icon icon={RefreshCw} className={cn(loading && "animate-spin")} />
              </IconButton>
            </span>
          </div>

          {usersError ? (
            <EmptyState className="mb-3 border-danger-note-border bg-danger-note-bg text-danger-note-fg">
              {usersError}
            </EmptyState>
          ) : null}

          <TableContainer className="rounded-xl border border-card-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-16">ID</TableHead>
                  <TableHead>用户名</TableHead>
                  <TableHead>角色</TableHead>
                  <TableHead>邮箱</TableHead>
                  <TableHead>发件</TableHead>
                  <TableHead className="hidden md:table-cell">创建时间</TableHead>
                  <TableHead className="w-16 text-right">操作</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading && users.length === 0 ? (
                  Array.from({ length: 5 }).map((_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 7 }).map((__, cellIndex) => (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="py-10 text-center text-sm text-fg-45">
                      暂无用户
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map((user) => {
                    const active = selectedUser?.id === user.id;
                    return (
                      <TableRow
                        key={user.id}
                        onClick={() => selectUser(user)}
                        aria-selected={active}
                        className={cn(
                          "cursor-pointer",
                          active && "bg-selected hover:bg-selected"
                        )}
                      >
                        <TableCell className="text-fg-45">{user.id}</TableCell>
                        <TableCell className="font-medium text-fg">{user.username}</TableCell>
                        <TableCell>
                          <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                            {user.role === "admin" ? "管理员" : "普通用户"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {user.mailbox_count ?? 0} / {user.mailbox_limit ?? 0}
                        </TableCell>
                        <TableCell>
                          <Badge variant={user.can_send ? "success" : "secondary"}>
                            {user.can_send ? "允许" : "禁止"}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap md:table-cell">
                          {formatTs(user.created_at)}
                        </TableCell>
                        <TableCell className="text-right">
                          <IconButton
                            label={`编辑用户 ${user.username}`}
                            variant="ghost"
                            compact
                            onClick={(event) => {
                              event.stopPropagation();
                              setEditTarget(user);
                            }}
                          >
                            <Icon icon={Pencil} />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {total > USER_PAGE_SIZE ? (
            <div className="mt-3 flex items-center justify-between gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                上一页
              </Button>
              <span className="text-xs text-fg-45">
                第 {page} / {totalPages} 页，共 {total} 条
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
        </Card>

        {/* 选中用户的邮箱面板 */}
        <Card className="p-3 sm:p-5">
          <div className="flex flex-wrap items-center gap-2 pb-3">
            <span className="flex size-8 items-center justify-center rounded-lg bg-primary-500/15 text-primary-300">
              <Icon icon={Inbox} size="md" />
            </span>
            <h2 className="text-base font-semibold text-fg">
              {selectedUser ? `${selectedUser.username} 的邮箱` : "用户邮箱"}
            </h2>
            {selectedUser ? <Badge variant="secondary">{mailboxTotal} 个</Badge> : null}
            {selectedUser ? (
              <IconButton
                label="刷新该用户的邮箱"
                variant="ghost"
                compact
                className="ml-auto"
                disabled={mailboxLoading}
                onClick={() => void loadUserMailboxes(selectedUser.id, mailboxPage)}
              >
                <Icon icon={RefreshCw} className={cn(mailboxLoading && "animate-spin")} />
              </IconButton>
            ) : null}
          </div>

          {!selectedUser ? (
            <EmptyState icon={<Icon icon={Users} size="xl" />}>
              点击上方任意用户行，查看该用户的邮箱列表
            </EmptyState>
          ) : mailboxLoading && userMailboxes.length === 0 ? (
            <div className="grid gap-2">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : userMailboxes.length === 0 ? (
            <EmptyState icon={<Icon icon={Inbox} size="xl" />}>该用户暂未分配邮箱</EmptyState>
          ) : (
            <div className="grid gap-1.5">
              {userMailboxes.map((mailbox) => (
                <div
                  key={mailbox.address}
                  className="flex flex-wrap items-center gap-2 rounded-xl border border-card-border bg-surface-subtle px-3 py-2"
                >
                  <span className="min-w-0 flex-1">
                    <span className="mono block truncate text-sm text-fg">{mailbox.address}</span>
                    <span className="mt-0.5 block text-2xs text-fg-35">
                      {formatTs(mailbox.created_at)}
                    </span>
                  </span>
                  <Button variant="ghost" size="sm" asChild>
                    <Link to={`/?mailbox=${encodeURIComponent(mailbox.address)}`}>查看</Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleUnassign(mailbox.address)}
                  >
                    <Icon icon={UserMinus} />
                    取消分配
                  </Button>
                </div>
              ))}
            </div>
          )}

          {selectedUser && mailboxTotal > MAILBOX_PAGE_SIZE ? (
            <div className="mt-3 flex items-center justify-between gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={mailboxPage <= 1 || mailboxLoading}
                onClick={() => {
                  const next = Math.max(1, mailboxPage - 1);
                  setMailboxPage(next);
                  void loadUserMailboxes(selectedUser.id, next);
                }}
              >
                上一页
              </Button>
              <span className="text-2xs text-fg-45">
                {mailboxPage} / {mailboxTotalPages}
              </span>
              <Button
                variant="ghost"
                size="sm"
                disabled={mailboxPage >= mailboxTotalPages || mailboxLoading}
                onClick={() => {
                  const next = mailboxPage + 1;
                  setMailboxPage(next);
                  void loadUserMailboxes(selectedUser.id, next);
                }}
              >
                下一页
              </Button>
            </div>
          ) : null}
        </Card>
      </div>

      <CreateUserDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onDone={() => refreshAfterMutation()}
      />
      <EditUserDialog
        target={editTarget}
        onClose={() => setEditTarget(null)}
        onDone={() => {
          if (editTarget) {
            refreshAfterMutation(editTarget.username);
            if (selectedUser?.id === editTarget.id) {
              setSelectedUser(null);
              setUserMailboxes([]);
            }
          }
        }}
      />
      <AssignDialog
        mode={assignMode}
        onClose={() => setAssignMode(null)}
        onDone={() => refreshAfterMutation()}
      />
    </>
  );
}
