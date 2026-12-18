import * as React from "react";
import { ArrowCounterClockwise as RotateCcw, Warning as TriangleAlert } from "@phosphor-icons/react";
import { Button } from "@freemail/ui/components/ui/button";
import { Icon } from "@freemail/ui/components/ui/icon";

/**
 * 顶层错误边界：兜住渲染异常，给「重试」与「刷新页面」两个动作。
 * 兜底界面只显示错误名，不显示 message 原文与堆栈（接口报错里可能带凭据片段）。
 */
export type AppErrorBoundaryProps = {
  children: React.ReactNode;
  resetKey?: unknown;
};

type AppErrorBoundaryState = { error: Error | null };

export class AppErrorBoundary extends React.Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return { error: error instanceof Error ? error : new Error("未知错误") };
  }

  componentDidCatch(error: unknown): void {
    const name = error instanceof Error ? error.name : typeof error;
    console.error(`[AppErrorBoundary] 渲染异常：${name}`);
  }

  componentDidUpdate(prevProps: AppErrorBoundaryProps): void {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  private handleRetry = (): void => {
    this.setState({ error: null });
  };

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): React.ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4 py-24">
        <div
          role="alert"
          className="w-full max-w-md rounded-xl border border-card-border bg-surface-raised p-6 text-center shadow-(--surface-shadow)"
        >
          <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-ink/5 text-warning-note-fg">
            <Icon icon={TriangleAlert} size="lg" />
          </span>
          <h1 className="mt-3 text-base font-semibold text-fg">界面出错了</h1>
          <p className="mt-1 break-words text-sm text-fg-45">
            某个面板渲染失败，页面已停止更新。可以重试，或刷新页面重新加载。
          </p>
          <p className="mt-2 text-2xs text-fg-35">错误类型：{error.name}</p>
          <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
            <Button variant="secondary" onClick={this.handleRetry}>
              <Icon icon={RotateCcw} />
              重试
            </Button>
            <Button onClick={this.handleReload}>刷新页面</Button>
          </div>
        </div>
      </div>
    );
  }
}
