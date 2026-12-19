"use client";

import * as React from "react";
import { cn } from "@freemail/ui/lib/utils";

/**
 * 列表空状态：虚线框 + 居中一句说明（可选图标与操作）。
 */
export type EmptyStateProps = {
  children: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
};

function EmptyState({ children, icon, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 rounded-xl border border-dashed border-card-border px-4 py-8 text-center",
        className
      )}
    >
      {icon ? (
        <span aria-hidden="true" className="text-fg-35">
          {icon}
        </span>
      ) : null}
      <p className="max-w-prose text-sm text-fg-45">{children}</p>
      {action}
    </div>
  );
}

export { EmptyState };
