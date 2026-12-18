"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { Icon } from "@freemail/ui/components/ui/icon";
import { cn } from "@freemail/ui/lib/utils";

/** 状态提示（警告 / 失败 / 成功 / 信息）：底色 + 描边 + 前景收成一组主题令牌 */
export type InlineNoteTone = "warning" | "danger" | "success" | "info";

export type InlineNoteVariant = "boxed" | "plain";

export type InlineNoteProps = {
  tone?: InlineNoteTone;
  children: React.ReactNode;
  /** 默认按 tone 取图标；传 null 表示不要图标 */
  icon?: React.ReactNode | null;
  /** 需要立刻朗读的内容传 true，会补 role="alert" */
  alert?: boolean;
  variant?: InlineNoteVariant;
  className?: string;
};

const TONE_META: Record<InlineNoteTone, { icon: LucideIcon; box: string }> = {
  warning: {
    icon: TriangleAlert,
    box: "border-warning-note-border bg-warning-note-bg text-warning-note-fg",
  },
  danger: {
    icon: CircleAlert,
    box: "border-danger-note-border bg-danger-note-bg text-danger-note-fg",
  },
  success: {
    icon: CircleCheck,
    box: "border-success-note-border bg-success-note-bg text-success-note-fg",
  },
  info: {
    icon: Info,
    box: "border-info-note-border bg-info-note-bg text-info-note-fg",
  },
};

function InlineNote({
  tone = "warning",
  children,
  icon,
  alert = false,
  variant = "boxed",
  className,
}: InlineNoteProps) {
  const meta = TONE_META[tone];
  return (
    <div
      role={alert ? "alert" : undefined}
      className={cn(
        "flex items-start gap-1.5 text-2xs leading-relaxed",
        meta.box,
        variant === "boxed" ? "rounded-xl border px-3 py-2" : "border-0 bg-transparent",
        className
      )}
    >
      {icon === null ? null : (
        <span className="mt-px shrink-0">{icon ?? <Icon icon={meta.icon} size="sm" />}</span>
      )}
      <div className="min-w-0 flex-1 break-words">{children}</div>
    </div>
  );
}

export { InlineNote };
