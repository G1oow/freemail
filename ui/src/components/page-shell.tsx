import * as React from "react";
import { EnvelopeSimple as Mail, GithubLogo, House, Package, SignOut as LogOut, Users } from "@phosphor-icons/react";
import { BRAND_NAME, REPO_URL } from "@freemail/ui/brand";
import { Badge, type BadgeProps } from "@freemail/ui/components/ui/badge";
import { Icon, type IconGlyph } from "@freemail/ui/components/ui/icon";
import { IconButton } from "@freemail/ui/components/ui/icon-button";
import { InlineNote } from "@freemail/ui/components/ui/inline-note";
import { cn } from "@freemail/ui/lib/utils";
import { Link } from "../lib/routes";
import type { Session } from "../lib/types";
import { ThemeToggle } from "./theme-toggle";

export type NavKey = "home" | "mailboxes" | "admin" | "mailbox";

type NavItem = { key: NavKey; label: string; to: string; icon: IconGlyph };

export function isPrivileged(session: Session | null): boolean {
  return Boolean(session && (session.strictAdmin === true || session.role === "guest"));
}

export function roleBadgeMeta(session: Session): {
  label: string;
  variant: NonNullable<BadgeProps["variant"]>;
} {
  if (session.role === "mailbox") {
    return { label: `邮箱：${session.mailboxAddress ?? ""}`, variant: "info" };
  }
  if (session.strictAdmin) return { label: "超级管理员", variant: "default" };
  if (session.role === "admin") return { label: `高级用户：${session.username}`, variant: "default" };
  if (session.role === "user") return { label: `用户：${session.username}`, variant: "secondary" };
  return { label: "演示模式", variant: "warning" };
}

export type PageShellProps = {
  session: Session;
  active: NavKey;
  onLogout: () => void | Promise<void>;
  children: React.ReactNode;
};

export function PageShell({ session, active, onLogout, children }: PageShellProps) {
  const [loggingOut, setLoggingOut] = React.useState(false);
  const privileged = isPrivileged(session);
  const isMailboxRole = session.role === "mailbox";
  const badge = roleBadgeMeta(session);

  const navItems: NavItem[] = isMailboxRole
    ? []
    : [
        { key: "home", label: "首页", to: "/", icon: House },
        ...(privileged
          ? [
              { key: "mailboxes" as const, label: "所有邮箱", to: "/mailboxes", icon: Package },
              { key: "admin" as const, label: "用户管理", to: "/admin", icon: Users },
            ]
          : []),
      ];

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-40 border-b border-card-border bg-header">
        <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-1 px-3 sm:gap-3 sm:px-6">
          <Link
            to={isMailboxRole ? "/mailbox" : "/"}
            className="flex items-center gap-2 rounded-lg px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <span className="flex size-8 items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--brand-mark-from),var(--brand-mark-to))] text-white shadow-sm">
              <Icon icon={Mail} size="md" />
            </span>
            <span className="text-sm font-semibold tracking-tight text-fg">{BRAND_NAME}</span>
          </Link>

          {navItems.length > 0 ? (
            <nav className="ml-2 hidden items-center gap-1 md:flex" aria-label="主导航">
              {navItems.map((item) => (
                <Link
                  key={item.key}
                  to={item.to}
                  aria-current={active === item.key ? "page" : undefined}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm transition-colors duration-150",
                    active === item.key
                      ? "bg-ink/10 font-medium text-fg"
                      : "text-fg-60 hover:bg-ink/5 hover:text-fg"
                  )}
                >
                  <Icon icon={item.icon} size="md" />
                  {item.label}
                </Link>
              ))}
            </nav>
          ) : null}

          <div className="ml-auto flex items-center gap-0.5 sm:gap-1">
            <Badge variant={badge.variant} className="hidden max-w-[240px] truncate sm:inline-flex" title={badge.label}>
              <span className="truncate">{badge.label}</span>
            </Badge>
            <IconButton label="GitHub 开源仓库" variant="ghost" compact asChild>
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                <Icon icon={GithubLogo} />
              </a>
            </IconButton>
            <ThemeToggle />
            <IconButton
              label="退出登录"
              variant="ghost"
              compact
              disabled={loggingOut}
              onClick={handleLogout}
            >
              <Icon icon={LogOut} />
            </IconButton>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-3 pb-24 pt-5 sm:px-6 sm:pt-6 md:pb-10">
        {session.role === "guest" ? (
          <InlineNote tone="info" className="mb-4">
            当前为演示模式（模拟数据，仅用于展示界面），所有操作不会保存。
          </InlineNote>
        ) : null}
        <div className="anim-layer animate-page-in">{children}</div>
      </main>

      <footer className="border-t border-card-border py-4 text-center text-2xs text-fg-35 md:pb-4">
        © {new Date().getFullYear()} {BRAND_NAME} ·{" "}
        <a className="hover:text-fg-70" href={REPO_URL} target="_blank" rel="noopener noreferrer">
          GitHub
        </a>
      </footer>

      {navItems.length > 0 ? (
        <nav
          className="fixed inset-x-0 bottom-0 z-40 border-t border-card-border bg-header pb-[env(safe-area-inset-bottom)] md:hidden"
          aria-label="底部导航"
        >
          <div className="flex items-stretch justify-around">
            {navItems.map((item) => (
              <Link
                key={item.key}
                to={item.to}
                aria-current={active === item.key ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 py-2.5 text-2xs transition-colors",
                  active === item.key ? "text-primary-400" : "text-fg-45"
                )}
              >
                <Icon icon={item.icon} size="lg" />
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}
    </div>
  );
}
