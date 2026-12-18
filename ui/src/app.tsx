import * as React from "react";
import { EnvelopeSimple as Mail } from "@phosphor-icons/react";
import { BRAND_NAME } from "@freemail/ui/brand";
import { Icon } from "@freemail/ui/components/ui/icon";
import { LoadingButton } from "@freemail/ui/motion/loading-button";
import { PageShell, isPrivileged, type NavKey } from "./components/page-shell";
import { LoginPage } from "./features/auth/login-page";
import { HomePage } from "./features/home/home-page";
import { MailboxesPage } from "./features/mailboxes/mailboxes-page";
import { MailboxPage } from "./features/mailbox/mailbox-page";
import { AdminPage } from "./features/admin/admin-page";
import { api, setGuestMode, setUnauthorizedHandler } from "./lib/api";
import { navigate, useRoute, type AppRoute } from "./lib/routes";
import type { LoginResult, Session } from "./lib/types";

type SessionState = { status: "loading" } | { status: "ready"; session: Session | null };

/** 登录态与路由共同决定的跳转目标；null 表示当前路由可以渲染 */
function computeRedirect(state: SessionState, route: AppRoute): string | null {
  if (state.status === "loading") return null;
  const session = state.session;
  if (!session) {
    if (route.name === "login") return null;
    const current = `${window.location.pathname}${window.location.search}`;
    return `/login?redirect=${encodeURIComponent(current)}`;
  }
  if (route.name === "login") return "/";
  if (session.role === "mailbox") return route.name === "mailbox" ? null : "/mailbox";
  if (route.name === "mailbox") return "/";
  if ((route.name === "admin" || route.name === "mailboxes") && !isPrivileged(session)) return "/";
  return null;
}

function SplashScreen({ label = "正在加载…" }: { label?: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--brand-mark-from),var(--brand-mark-to))] text-white shadow-lg">
        <Icon icon={Mail} size="xl" />
      </span>
      <LoadingButton loading loadingLabel={label} variant="ghost" disabled className="pointer-events-none" />
      <span className="sr-only">{BRAND_NAME}</span>
    </div>
  );
}

export function App() {
  const route = useRoute();
  const [state, setState] = React.useState<SessionState>({ status: "loading" });
  const [sessionEpoch, setSessionEpoch] = React.useState(0);

  const loadSession = React.useCallback(async (): Promise<Session | null> => {
    try {
      const session = await api.session();
      if (!session?.authenticated) {
        setGuestMode(false);
        setState({ status: "ready", session: null });
        return null;
      }
      setGuestMode(session.role === "guest");
      setState({ status: "ready", session });
      return session;
    } catch {
      setGuestMode(false);
      setState({ status: "ready", session: null });
      return null;
    }
  }, []);

  React.useEffect(() => {
    setUnauthorizedHandler(() => {
      setGuestMode(false);
      setState({ status: "ready", session: null });
    });
    void loadSession();
    return () => setUnauthorizedHandler(null);
  }, [loadSession]);

  const redirectTarget = computeRedirect(state, route);
  React.useEffect(() => {
    if (redirectTarget) navigate(redirectTarget, { replace: true });
  }, [redirectTarget]);

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // 登出接口失败也照常本地退出，避免用户被困在已失效的会话里
    }
    setGuestMode(false);
    setState({ status: "ready", session: null });
    setSessionEpoch((value) => value + 1);
    navigate("/login", { replace: true });
  };

  const handleLoggedIn = async (result: LoginResult) => {
    const session = await loadSession();
    setSessionEpoch((value) => value + 1);
    const role = session?.role ?? result.role;
    if (role === "mailbox") navigate("/mailbox", { replace: true });
    else navigate(route.redirect ?? "/", { replace: true });
  };

  if (state.status === "loading" || redirectTarget) return <SplashScreen />;

  const session = state.session;
  if (!session) {
    return <LoginPage onLoggedIn={handleLoggedIn} />;
  }

  const navKey: NavKey =
    route.name === "mailboxes" || route.name === "admin" || route.name === "mailbox"
      ? route.name
      : "home";

  return (
    <PageShell session={session} active={navKey} onLogout={handleLogout}>
      {route.name === "home" ? (
        <HomePage key={sessionEpoch} session={session} mailboxParam={route.mailboxParam} />
      ) : null}
      {route.name === "mailboxes" ? <MailboxesPage key={sessionEpoch} /> : null}
      {route.name === "admin" ? <AdminPage key={sessionEpoch} /> : null}
      {route.name === "mailbox" ? (
        <MailboxPage key={sessionEpoch} session={session} onLogout={handleLogout} />
      ) : null}
    </PageShell>
  );
}
