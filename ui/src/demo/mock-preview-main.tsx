import * as React from "react";
import { createRoot } from "react-dom/client";
import { ConfirmDialogHost } from "@freemail/ui/components/ui/confirm-dialog";
import { Toaster } from "@freemail/ui/components/ui/toaster";
import { App } from "../app";
import { AppErrorBoundary } from "../components/app-error-boundary";
import { setGuestMode } from "../lib/api";
import "../styles.css";

// 仅用于 mock 预览：先切换到 guest 模式，再挂载应用，所有 /api 请求走内存模拟后端
setGuestMode(true);

// 预览默认选中首个演示邮箱，打开即可看到收件箱与验证码复制按钮
try {
  sessionStorage.setItem("mf:currentMailbox:guest:guest", "demo1@example.com");
} catch {
  // ignore
}

const rootElement = document.getElementById("root");
if (rootElement) {
  createRoot(rootElement).render(
    <React.StrictMode>
      <AppErrorBoundary>
        <App />
      </AppErrorBoundary>
      <Toaster />
      <ConfirmDialogHost />
    </React.StrictMode>
  );
}
