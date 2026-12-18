"use client";

import * as React from "react";
import type { LucideIcon, LucideProps } from "lucide-react";
import { cn } from "@freemail/ui/lib/utils";

/**
 * 全站图标的唯一出口：图标一律来自 lucide-react，业务代码通过本组件渲染。
 * 尺寸只用五档，避免出现 13px、18px 这类一次性尺寸；描边默认 1.75。
 */
export const ICON_STROKE_WIDTH = 1.75;

export const ICON_SIZE_CLASS = {
  xs: "size-3",
  sm: "size-3.5",
  md: "size-4",
  lg: "size-5",
  xl: "size-6",
} as const;

export type IconSize = keyof typeof ICON_SIZE_CLASS;

export interface IconProps extends Omit<LucideProps, "ref" | "size" | "icon" | "iconNode"> {
  icon: LucideIcon;
  size?: IconSize;
  /** 有独立语义时传入（输出 role="img" + aria-label）；装饰性图标不要传 */
  label?: string;
}

const Icon = React.forwardRef<SVGSVGElement, IconProps>(function Icon(
  { icon: Glyph, size, label, className, strokeWidth = ICON_STROKE_WIDTH, ...props },
  ref
) {
  return (
    <Glyph
      ref={ref}
      strokeWidth={strokeWidth}
      className={cn(size && ICON_SIZE_CLASS[size], className)}
      {...(label ? { role: "img" as const, "aria-label": label } : { "aria-hidden": true })}
      {...props}
    />
  );
});
Icon.displayName = "Icon";

export { Icon };
export type { LucideIcon };
