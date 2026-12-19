import * as React from "react";
import { confirmDialog } from "@freemail/ui/components/ui/confirm-dialog";
import { EmailViewerDialog } from "../../components/email-viewer-dialog";
import { ForwardDialog } from "../../components/forward-dialog";
import { api } from "../../lib/api";
import { extractCode } from "../../lib/code";
import { copyWithToast, toastError, toastSuccess, toastWarn } from "../../lib/feedback";
import { plainPreview } from "../../lib/format";
import { generateRandomId } from "../../lib/random-name";
import type {
  EmailDetail,
  EmailItem,
  Mailbox,
  MailboxInfo,
  Quota,
  SentDetail,
  Session,
} from "../../lib/types";
import { ComposeDialog } from "./compose-dialog";
import { GenerateCard } from "./generate-card";
import { InboxCard } from "./inbox-card";
import { MailboxSidebar } from "./mailbox-sidebar";

const LENGTH_KEY = "mailfree:lastLen";
const DOMAIN_KEY = "mailfree:lastDomain";
const SIDEBAR_COLLAPSED_KEY = "mailfree:sidebarCollapsed";
const MAILBOX_PAGE_SIZE = 10;
const EMAIL_PAGE_SIZE = 8;
const REFRESH_SECONDS = 15;

function readStoredLength(): number {
  const stored = Number(localStorage.getItem(LENGTH_KEY) ?? "8");
  return Math.max(8, Math.min(30, Number.isFinite(stored) ? stored : 8));
}

function readStoredFlag(key: string): boolean {
  try {
    return localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

export type HomePageProps = {
  session: Session;
  mailboxParam: string | null;
};

type ViewMode = "inbox" | "sent";

export function HomePage({ session, mailboxParam }: HomePageProps) {
  const userKey = `${session.role}:${session.username}`;
  const mailboxStorageKey = `mf:currentMailbox:${userKey}`;

  // ---- 配置 ----
  const [domains, setDomains] = React.useState<string[]>([]);
  const [domainIndex, setDomainIndex] = React.useState(0);
  const [length, setLength] = React.useState(readStoredLength);
  const [quota, setQuota] = React.useState<Quota | null>(null);
  const [customMode, setCustomMode] = React.useState(false);
  const [customLocal, setCustomLocal] = React.useState("");
  const [generating, setGenerating] = React.useState<"random" | "name" | "custom" | null>(null);
  const [favoriteBusy, setFavoriteBusy] = React.useState(false);

  // ---- 侧栏 ----
  const [mailboxes, setMailboxes] = React.useState<Mailbox[]>([]);
  const [mbTotal, setMbTotal] = React.useState(0);
  const [mbPage, setMbPage] = React.useState(1);
  const [mbSearch, setMbSearch] = React.useState("");
  const [mbQuery, setMbQuery] = React.useState("");
  const [mbLoading, setMbLoading] = React.useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(() =>
    readStoredFlag(SIDEBAR_COLLAPSED_KEY)
  );

  // ---- 当前邮箱与邮件 ----
  const [current, setCurrent] = React.useState<string | null>(null);
  const [mailboxInfo, setMailboxInfo] = React.useState<MailboxInfo | null>(null);
  const [view, setView] = React.useState<ViewMode>("inbox");
  const [inbox, setInbox] = React.useState<EmailItem[]>([]);
  const [sent, setSent] = React.useState<EmailItem[]>([]);
  const [emailPage, setEmailPage] = React.useState(1);
  const [listLoading, setListLoading] = React.useState(false);
  const [countdown, setCountdown] = React.useState(REFRESH_SECONDS);
  const emailRequestRef = React.useRef(0);

  // ---- 弹窗 ----
  const [composeOpen, setComposeOpen] = React.useState(false);
  const [forwardOpen, setForwardOpen] = React.useState(false);
  const [detailOpen, setDetailOpen] = React.useState(false);
  const [detailKind, setDetailKind] = React.useState<ViewMode>("inbox");
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [detailError, setDetailError] = React.useState<string | null>(null);
  const [detail, setDetail] = React.useState<EmailDetail | SentDetail | null>(null);
  const [detailId, setDetailId] = React.useState<number | null>(null);

  const mailboxQueryRef = React.useRef({ page: 1, query: "" });
  const fetchMailboxes = React.useCallback(async (page: number, query: string) => {
    mailboxQueryRef.current = { page, query };
    setMbLoading(true);
    try {
      const data = await api.mailboxes({
        page,
        size: MAILBOX_PAGE_SIZE,
        ...(query ? { q: query } : {}),
      });
      const list = Array.isArray(data) ? data : (data?.list ?? []);
      const total = typeof data?.total === "number" ? data.total : list.length;
      setMailboxes(list);
      setMbTotal(total);
      if (list.length === 0 && page > 1 && total > 0) {
        setMbPage((currentPage) => Math.max(1, currentPage - 1));
      }
    } catch (err) {
      toastError(err, "加载邮箱列表失败");
    } finally {
      setMbLoading(false);
    }
  }, []);

  const loadQuota = React.useCallback(async () => {
    try {
      setQuota(await api.quota());
    } catch {
      // 配额展示失败不影响主流程
    }
  }, []);

  /** 清理当前选中邮箱（邮箱被删除 / 删除后） */
  const clearSelection = React.useCallback(
    (options: { forgetStorage?: boolean } = {}) => {
      emailRequestRef.current += 1;
      setCurrent(null);
      setMailboxInfo(null);
      setInbox([]);
      setSent([]);
      setEmailPage(1);
      setListLoading(false);
      setComposeOpen(false);
      setForwardOpen(false);
      setDetailOpen(false);
      if (options.forgetStorage) {
        try {
          sessionStorage.removeItem(mailboxStorageKey);
        } catch {
          // ignore
        }
      }
    },
    [mailboxStorageKey]
  );

  const handleMailboxGone = React.useCallback(
    (address: string) => {
      clearSelection({ forgetStorage: true });
      setMailboxes((list) => list.filter((item) => item.address !== address));
      setMbTotal((total) => Math.max(0, total - 1));
      toastWarn("该邮箱已被管理员删除，请重新生成");
      void fetchMailboxes(mailboxQueryRef.current.page, mailboxQueryRef.current.query);
      void loadQuota();
    },
    [clearSelection, fetchMailboxes, loadQuota]
  );

  const refreshEmails = React.useCallback(
    async (options: { silent?: boolean } = {}) => {
      if (!current) return;
      const requestView = view;
      const requestId = ++emailRequestRef.current;
      if (!options.silent) setListLoading(true);
      try {
        if (requestView === "inbox") {
          const { data, headers } = await api.emails(current);
          if (requestId !== emailRequestRef.current) return;
          if (headers.get("X-Mailbox-Missing") === "1") {
            handleMailboxGone(current);
            return;
          }
          setInbox(Array.isArray(data) ? data : []);
        } else {
          const data = await api.sentEmails(current);
          if (requestId !== emailRequestRef.current) return;
          setSent(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!options.silent && requestId === emailRequestRef.current) {
          toastError(err, "加载邮件失败");
        }
      } finally {
        if (requestId === emailRequestRef.current) {
          setListLoading(false);
          setCountdown(REFRESH_SECONDS);
        }
      }
    },
    [current, view, handleMailboxGone]
  );

  /** 选中邮箱：先通过 mailbox/info 确认仍存在，再切换并拉取邮件 */
  const selectMailbox = React.useCallback(
    async (address: string): Promise<boolean> => {
      let info: MailboxInfo | null = null;
      try {
        info = await api.mailboxInfo(address);
      } catch {
        // 网络异常时保持乐观展示，交给后续列表请求兜底
      }
      if (info && (info.id === null || info.id === undefined)) {
        clearSelection({ forgetStorage: true });
        toastWarn("该邮箱已被管理员删除，请重新生成");
        return false;
      }
      setCurrent((prev) => (prev === address ? prev : address));
      setMailboxInfo(info);
      setEmailPage(1);
      try {
        sessionStorage.setItem(mailboxStorageKey, address);
      } catch {
        // ignore
      }
      return true;
    },
    [clearSelection, mailboxStorageKey]
  );

  // 首次加载：域名、配额、历史邮箱、恢复上次选中的邮箱（或 ?mailbox= 深链）
  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      let list: string[] = [];
      try {
        list = await api.domains();
      } catch {
        list = [];
      }
      if (!Array.isArray(list) || list.length === 0) {
        list = [session.role === "guest" ? "example.com" : window.location.hostname || "example.com"];
      }
      if (cancelled) return;
      setDomains(list);
      const storedDomain = localStorage.getItem(DOMAIN_KEY) ?? "";
      const storedIndex = storedDomain ? list.indexOf(storedDomain) : -1;
      setDomainIndex(storedIndex >= 0 ? storedIndex : 0);
    })();

    void loadQuota();
    void fetchMailboxes(1, "");

    void (async () => {
      let target: string | null = mailboxParam;
      if (!target) {
        try {
          target = sessionStorage.getItem(mailboxStorageKey);
        } catch {
          target = null;
        }
      }
      if (mailboxParam) {
        // 清除地址栏里的 ?mailbox=，避免刷新时重复选中
        window.history.replaceState(null, "", window.location.pathname);
      }
      if (target) {
        const ok = await selectMailbox(target);
        if (!ok) {
          try {
            sessionStorage.removeItem(mailboxStorageKey);
          } catch {
            // ignore
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // 仅在进入首页时初始化一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 搜索防抖：输入 300ms 后回到第 1 页请求
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setMbPage(1);
      setMbQuery(mbSearch.trim());
    }, 300);
    return () => clearTimeout(timer);
  }, [mbSearch]);

  // 侧栏分页 / 搜索词变化 → 重新加载
  React.useEffect(() => {
    void fetchMailboxes(mbPage, mbQuery);
  }, [fetchMailboxes, mbPage, mbQuery]);

  // 选中邮箱或切换收/发件箱 → 拉取列表
  React.useEffect(() => {
    if (!current) return;
    setEmailPage(1);
    void refreshEmails();
  }, [current, view, refreshEmails]);

  // 自动刷新倒计时（每秒 -1）
  React.useEffect(() => {
    if (!current) return;
    setCountdown(REFRESH_SECONDS);
    const timer = setInterval(() => setCountdown((value) => Math.max(0, value - 1)), 1000);
    return () => clearInterval(timer);
  }, [current]);

  // 倒计时归零 → 静默刷新；页面隐藏时顺延
  React.useEffect(() => {
    if (!current || countdown > 0) return;
    if (document.visibilityState === "visible") void refreshEmails({ silent: true });
    else setCountdown(REFRESH_SECONDS);
  }, [countdown, current, refreshEmails]);

  // 页面重新可见时立即补一次刷新
  React.useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible" && current) void refreshEmails({ silent: true });
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [current, refreshEmails]);

  const adoptMailbox = async (email: string, message: string) => {
    const ok = await selectMailbox(email);
    if (ok) toastSuccess(message);
    setMbPage(1);
    void fetchMailboxes(1, mbQuery);
    void loadQuota();
  };

  const handleGenerateRandom = async () => {
    if (generating !== null) return;
    setGenerating("random");
    try {
      localStorage.setItem(LENGTH_KEY, String(length));
      const data = await api.generateMailbox(length, domainIndex);
      if (!data?.email) throw new Error("生成失败");
      setCustomMode(false);
      await adoptMailbox(data.email, "邮箱生成成功");
    } catch (err) {
      toastError(err, "生成失败");
    } finally {
      setGenerating(null);
    }
  };

  const handleGenerateName = async () => {
    if (generating !== null) return;
    setGenerating("name");
    try {
      localStorage.setItem(LENGTH_KEY, String(length));
      const data = await api.createMailbox(generateRandomId(length), domainIndex);
      if (!data?.email) throw new Error("生成失败");
      setCustomMode(false);
      await adoptMailbox(data.email, "随机人名邮箱生成成功");
    } catch (err) {
      toastError(err, "生成失败");
    } finally {
      setGenerating(null);
    }
  };

  const handleCreateCustom = async () => {
    if (generating !== null) return;
    const local = customLocal.trim();
    if (!/^[A-Za-z0-9._-]{1,64}$/.test(local)) {
      toastWarn("用户名不合法，仅限字母、数字与 . _ -");
      return;
    }
    setGenerating("custom");
    try {
      const data = await api.createMailbox(local, domainIndex);
      if (!data?.email) throw new Error("创建失败");
      setCustomLocal("");
      setCustomMode(false);
      await adoptMailbox(data.email, `已创建邮箱：${data.email}`);
    } catch (err) {
      toastError(err, "创建失败");
    } finally {
      setGenerating(null);
    }
  };

  const handleCopyAddress = () => {
    if (!current) {
      toastWarn("请先生成或选择一个邮箱");
      return;
    }
    void copyWithToast(current, `已复制：${current}`);
  };

  const handleClearEmails = async () => {
    if (!current) {
      toastWarn("请先选择一个邮箱");
      return;
    }
    const confirmed = await confirmDialog({
      title: "清空邮件",
      description: `确定清空 ${current} 的所有邮件？此操作不可恢复。`,
      confirmText: "清空",
      variant: "destructive",
    });
    if (!confirmed) return;
    try {
      await api.clearEmails(current);
      toastSuccess("邮件已清空");
      setInbox([]);
      void refreshEmails({ silent: true });
    } catch (err) {
      toastError(err, "清空失败");
    }
  };

  const handleToggleFavorite = async () => {
    if (!mailboxInfo?.id) {
      toastWarn("请先选择一个邮箱");
      return;
    }
    setFavoriteBusy(true);
    try {
      const result = await api.toggleFavorite(mailboxInfo.id);
      const next = Boolean(result.is_favorite);
      setMailboxInfo((prev) => (prev ? { ...prev, is_favorite: next } : prev));
      toastSuccess(next ? "已收藏" : "已取消收藏");
      void fetchMailboxes(mbPage, mbQuery);
    } catch (err) {
      toastError(err, "操作失败");
    } finally {
      setFavoriteBusy(false);
    }
  };

  const handlePin = async (address: string) => {
    try {
      await api.pinMailbox(address);
      toastSuccess("置顶状态已更新");
      void fetchMailboxes(mbPage, mbQuery);
    } catch (err) {
      toastError(err, "操作失败");
    }
  };

  const handleDeleteMailbox = async (address: string) => {
    const isCurrent = current === address;
    const confirmed = await confirmDialog({
      title: "删除邮箱",
      description: `确定删除邮箱 ${address}？所有邮件将被清空。`,
      confirmText: "删除",
      variant: "destructive",
    });
    if (!confirmed) return;
    try {
      await api.deleteMailbox(address);
      toastSuccess("邮箱已删除");
      if (isCurrent) clearSelection({ forgetStorage: true });
      void fetchMailboxes(mbPage, mbQuery);
      void loadQuota();
    } catch (err) {
      toastError(err, "删除失败");
    }
  };

  const handleCopyEmail = async (email: EmailItem) => {
    const rawText = email.preview || email.content || email.html_content || "";
    const code = (email.verification_code || extractCode(rawText) || "").toString().trim();
    if (code) {
      void copyWithToast(code, `验证码 ${code} 已复制`);
      return;
    }
    try {
      const detailData = await api.emailDetail(email.id);
      const text = (detailData.content || plainPreview(detailData.html_content, 500) || "").slice(0, 500);
      await copyWithToast(text || "(空内容)", "邮件内容已复制");
    } catch (err) {
      toastError(err, "复制失败");
    }
  };

  const openEmail = async (email: EmailItem, kind: ViewMode) => {
    setDetailKind(kind);
    setDetailId(email.id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    setDetailOpen(true);
    try {
      if (kind === "inbox") {
        const data = await api.emailDetail(email.id);
        setDetail(data);
        setInbox((list) => list.map((item) => (item.id === email.id ? { ...item, is_read: 1 } : item)));
      } else {
        const data = await api.sentDetail(email.id);
        setDetail(data);
      }
    } catch (err) {
      setDetailError(err instanceof Error && err.message ? err.message : "加载邮件详情失败");
    } finally {
      setDetailLoading(false);
    }
  };

  const deleteEmailItem = async (email: EmailItem, kind: ViewMode) => {
    const confirmed = await confirmDialog({
      title: kind === "sent" ? "删除发送记录" : "删除邮件",
      description: kind === "sent" ? "确定删除这条发送记录？" : "确定删除这封邮件？",
      confirmText: "删除",
      variant: "destructive",
    });
    if (!confirmed) return;
    try {
      if (kind === "sent") await api.deleteSent(email.id);
      else await api.deleteEmail(email.id);
      toastSuccess(kind === "sent" ? "记录已删除" : "邮件已删除");
      if (detailId === email.id) setDetailOpen(false);
      void refreshEmails({ silent: true });
    } catch (err) {
      toastError(err, "删除失败");
    }
  };

  const toggleSidebar = () => {
    setSidebarCollapsed((value) => {
      const next = !value;
      try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, next ? "1" : "0");
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleDomainChange = (index: number) => {
    setDomainIndex(index);
    const domain = domains[index];
    if (domain) {
      try {
        localStorage.setItem(DOMAIN_KEY, domain);
      } catch {
        // ignore
      }
    }
  };

  const activeList = view === "inbox" ? inbox : sent;
  const totalPages = Math.max(1, Math.ceil(activeList.length / EMAIL_PAGE_SIZE));
  const safePage = Math.min(emailPage, totalPages);
  const pageItems = activeList.slice(
    (safePage - 1) * EMAIL_PAGE_SIZE,
    safePage * EMAIL_PAGE_SIZE
  );

  const quotaText = quota
    ? quota.limit < 0
      ? `${quota.used} 个邮箱`
      : `${quota.used} / ${quota.limit}`
    : null;

  return (
    <>
      <div
        className={
          sidebarCollapsed
            ? "grid gap-4 lg:grid-cols-[3rem_minmax(0,1fr)] lg:items-start"
            : "grid gap-4 lg:grid-cols-[18.75rem_minmax(0,1fr)] lg:items-start"
        }
      >
        <MailboxSidebar
          mailboxes={mailboxes}
          total={mbTotal}
          page={mbPage}
          pageSize={MAILBOX_PAGE_SIZE}
          loading={mbLoading}
          search={mbSearch}
          onSearchChange={setMbSearch}
          current={current}
          quotaText={quotaText}
          collapsed={sidebarCollapsed}
          onToggleCollapsed={toggleSidebar}
          onSelect={(address) => void selectMailbox(address)}
          onPin={(address) => void handlePin(address)}
          onDelete={(address) => void handleDeleteMailbox(address)}
          onRefresh={() => void fetchMailboxes(mbPage, mbQuery)}
          onPageChange={setMbPage}
        />

        <div className="grid min-w-0 content-start gap-4">
          <GenerateCard
            current={current}
            mailboxInfo={mailboxInfo}
            domains={domains}
            domainIndex={domainIndex}
            domainsDisabled={session.role === "guest"}
            onDomainIndexChange={handleDomainChange}
            length={length}
            onLengthChange={setLength}
            generating={generating}
            onGenerateRandom={() => void handleGenerateRandom()}
            onGenerateName={() => void handleGenerateName()}
            customMode={customMode}
            onToggleCustom={() => setCustomMode((value) => !value)}
            customLocal={customLocal}
            onCustomLocalChange={setCustomLocal}
            onCreateCustom={() => void handleCreateCustom()}
            favoriteBusy={favoriteBusy}
            refreshing={listLoading}
            onCopy={handleCopyAddress}
            onCompose={() => {
              if (!current) {
                toastWarn("请先选择或生成一个邮箱");
                return;
              }
              setComposeOpen(true);
            }}
            onClear={() => void handleClearEmails()}
            onRefresh={() => void refreshEmails()}
            onForward={() => {
              if (!mailboxInfo?.id) {
                toastWarn("请先选择一个邮箱");
                return;
              }
              setForwardOpen(true);
            }}
            onToggleFavorite={() => void handleToggleFavorite()}
          />

          <InboxCard
            current={current}
            view={view}
            onViewChange={setView}
            items={pageItems}
            totalCount={activeList.length}
            page={safePage}
            pageSize={EMAIL_PAGE_SIZE}
            loading={listLoading}
            countdown={countdown}
            onPageChange={setEmailPage}
            onCopy={(email) => void handleCopyEmail(email)}
            onOpen={(email, kind) => void openEmail(email, kind)}
            onDelete={(email, kind) => void deleteEmailItem(email, kind)}
            onRefresh={() => void refreshEmails()}
          />
        </div>
      </div>

      {current ? (
        <>
          <ComposeDialog open={composeOpen} onOpenChange={setComposeOpen} from={current} />
          <ForwardDialog
            open={forwardOpen}
            onOpenChange={setForwardOpen}
            mailboxId={mailboxInfo?.id ?? null}
            address={current}
            currentForwardTo={mailboxInfo?.forward_to ?? null}
            onSaved={(forwardTo) => {
              setMailboxInfo((prev) => (prev ? { ...prev, forward_to: forwardTo } : prev));
              void fetchMailboxes(mbPage, mbQuery);
            }}
          />
        </>
      ) : null}

      <EmailViewerDialog
        open={detailOpen}
        onOpenChange={setDetailOpen}
        kind={detailKind}
        loading={detailLoading}
        error={detailError}
        detail={detail}
        onDelete={
          detail && detailKind === "inbox"
            ? (id) => void deleteEmailItem({ id } as EmailItem, "inbox")
            : undefined
        }
      />
    </>
  );
}
