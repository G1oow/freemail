import * as React from "react";
import { EnvelopeSimple as Mail, Key as KeyRound } from "@phosphor-icons/react";
import { BRAND_NAME, BRAND_DESCRIPTION, REPO_URL } from "@freemail/ui/brand";
import { Card } from "@freemail/ui/components/ui/card";
import { FormField } from "@freemail/ui/components/ui/form-field";
import { Icon } from "@freemail/ui/components/ui/icon";
import { InlineNote } from "@freemail/ui/components/ui/inline-note";
import { Input } from "@freemail/ui/components/ui/input";
import { PasswordField } from "@freemail/ui/components/ui/password-field";
import { LoadingButton } from "@freemail/ui/motion/loading-button";
import { ThemeToggle } from "../../components/theme-toggle";
import { api } from "../../lib/api";
import type { LoginResult } from "../../lib/types";

export type LoginPageProps = {
  onLoggedIn: (result: LoginResult) => void | Promise<void>;
};

const NOTICE_KEY = "freemail:login-notice";

export function setLoginNotice(message: string): void {
  try {
    sessionStorage.setItem(NOTICE_KEY, message);
  } catch {
    // ignore
  }
}

function readLoginNotice(): string | null {
  try {
    const message = sessionStorage.getItem(NOTICE_KEY);
    if (message) sessionStorage.removeItem(NOTICE_KEY);
    return message;
  } catch {
    return null;
  }
}

export function LoginPage({ onLoggedIn }: LoginPageProps) {
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [notice] = React.useState<string | null>(() => readLoginNotice());

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    const name = username.trim();
    const pwd = password.trim();
    if (!name) {
      setError("用户名不能为空");
      return;
    }
    if (!pwd) {
      setError("密码不能为空");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const result = await api.login(name, pwd);
      if (!result?.success) {
        setError("登录失败，请检查用户名或密码");
        return;
      }
      await onLoggedIn(result);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "登录失败，请稍后重试");
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="absolute right-3 top-3 sm:right-5 sm:top-5">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md animate-rise anim-layer">
        <div className="mb-7 text-center">
          <span className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,var(--brand-mark-from),var(--brand-mark-to))] text-white shadow-lg">
            <Icon icon={Mail} size="xl" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-fg">登录到 {BRAND_NAME}</h1>
          <p className="mt-1.5 text-sm text-fg-45">{BRAND_DESCRIPTION}</p>
        </div>

        <Card className="p-5 sm:p-6">
          <form onSubmit={handleSubmit} className="grid gap-4" noValidate>
            {notice ? <InlineNote tone="info">{notice}</InlineNote> : null}
            {error ? (
              <InlineNote tone="danger" alert>
                {error}
              </InlineNote>
            ) : null}

            <FormField label="用户名 / 邮箱地址">
              <Input
                name="username"
                autoComplete="username"
                placeholder="用户名或完整邮箱地址"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value);
                  if (error) setError("");
                }}
                autoFocus
              />
            </FormField>

            <PasswordField
              label="密码"
              name="password"
              autoComplete="current-password"
              placeholder="请输入密码"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError("");
              }}
            />

            <LoadingButton
              type="submit"
              loading={submitting}
              loadingLabel="正在登录…"
              className="mt-1 h-11 w-full"
            >
              <Icon icon={KeyRound} />
              登录
            </LoadingButton>
          </form>
        </Card>

        <p className="mt-5 text-center text-xs leading-relaxed text-fg-35">
          管理员、普通用户与已开启登录权限的邮箱均可在此登录 ·{" "}
          <a
            className="text-fg-45 underline-offset-4 hover:text-fg-70 hover:underline"
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
          </a>
        </p>
      </div>
    </div>
  );
}
