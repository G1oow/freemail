import * as React from "react";

export type RouteName = "home" | "login" | "mailboxes" | "mailbox" | "admin";

export type AppRoute = {
  name: RouteName;
  /** 仅首页使用：/?mailbox=xxx 深链 */
  mailboxParam: string | null;
  /** 仅登录页使用：登录成功后的回跳地址 */
  redirect: string | null;
};

const PATH_TO_ROUTE: Record<string, RouteName> = {
  "/": "home",
  "/index.html": "home",
  "/login": "login",
  "/login.html": "login",
  "/mailboxes": "mailboxes",
  "/mailboxes.html": "mailboxes",
  "/mailbox": "mailbox",
  "/mailbox.html": "mailbox",
  "/admin": "admin",
  "/admin.html": "admin",
};

export function parseLocation(pathname: string, search: string): AppRoute {
  const normalized = pathname.replace(/\/+$/, "") || "/";
  const name = PATH_TO_ROUTE[normalized] ?? PATH_TO_ROUTE[pathname] ?? "home";
  const params = new URLSearchParams(search);
  const redirect = params.get("redirect");
  return {
    name,
    mailboxParam: params.get("mailbox"),
    redirect: redirect && redirect.startsWith("/") && !redirect.startsWith("//") ? redirect : null,
  };
}

export function routePath(name: RouteName): string {
  switch (name) {
    case "login":
      return "/login";
    case "mailboxes":
      return "/mailboxes";
    case "mailbox":
      return "/mailbox";
    case "admin":
      return "/admin";
    case "home":
    default:
      return "/";
  }
}

const routeListeners = new Set<() => void>();

function notifyRouteChange() {
  routeListeners.forEach((listener) => listener());
}

export function navigate(to: string, options: { replace?: boolean } = {}): void {
  const current = `${window.location.pathname}${window.location.search}`;
  if (to === current) {
    notifyRouteChange();
    return;
  }
  if (options.replace) window.history.replaceState(null, "", to);
  else window.history.pushState(null, "", to);
  notifyRouteChange();
  if (!options.replace) window.scrollTo({ top: 0 });
}

export function useRoute(): AppRoute {
  const [route, setRoute] = React.useState<AppRoute>(() =>
    parseLocation(window.location.pathname, window.location.search)
  );

  React.useEffect(() => {
    const update = () =>
      setRoute(parseLocation(window.location.pathname, window.location.search));
    routeListeners.add(update);
    window.addEventListener("popstate", update);
    return () => {
      routeListeners.delete(update);
      window.removeEventListener("popstate", update);
    };
  }, []);

  return route;
}

export type LinkProps = React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  to: string;
  replace?: boolean;
};

/** 站内链接：普通左键点击走 SPA 导航，保留中键/新标签等浏览器默认行为 */
export const Link = React.forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, replace, onClick, target, children, ...props },
  ref
) {
  return (
    <a
      ref={ref}
      href={to}
      target={target}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          (target && target !== "_self")
        ) {
          return;
        }
        event.preventDefault();
        navigate(to, { replace });
      }}
    >
      {children}
    </a>
  );
});
