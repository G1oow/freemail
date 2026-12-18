"use client";

import * as React from "react";
import type {
  Icon as PhosphorIcon,
  IconProps as PhosphorIconProps,
  IconWeight,
} from "@phosphor-icons/react";
import { cn } from "@freemail/ui/lib/utils";

/**
 * 全站图标的唯一出口：图标来自 Phosphor（@phosphor-icons/react），业务代码通过本组件渲染。
 *
 * - 尺寸只用五档，避免出现 13px、18px 这类一次性尺寸。
 * - 重量默认 bold：14–16px 下 regular 偏细、辨识度差，bold 的小尺寸边缘更干净。
 * - 图标默认是装饰性的（aria-hidden）；需要被读屏念出来时传 label。
 */
export const ICON_WEIGHT: IconWeight = "bold";

export const ICON_SIZE_CLASS = {
  xs: "size-3",
  sm: "size-3.5",
  md: "size-4",
  lg: "size-5",
  xl: "size-6",
} as const;

export type IconSize = keyof typeof ICON_SIZE_CLASS;

export interface IconProps
  extends Omit<PhosphorIconProps, "ref" | "children" | "size" | "weight" | "alt" | "color"> {
  icon: PhosphorIcon;
  /** 尺寸档位。容器已经用 `[&_svg]:size-*` 统一控制时不要传。 */
  size?: IconSize;
  weight?: IconWeight;
  /** 有独立语义时传入（输出 role="img" + aria-label）；装饰性图标不要传 */
  label?: string;
}

const Icon = React.forwardRef<SVGSVGElement, IconProps>(function Icon(
  { icon: Glyph, size, label, className, weight = ICON_WEIGHT, ...props },
  ref
) {
  return (
    <Glyph
      ref={ref}
      weight={weight}
      // 不向 Phosphor 传 size：它默认 1em，会和父级字号耦合；宽高统一交给 class 控制
      className={cn(size && ICON_SIZE_CLASS[size], className)}
      {...(label ? { role: "img" as const, "aria-label": label } : { "aria-hidden": true })}
      {...props}
    />
  );
});
Icon.displayName = "Icon";

export { Icon };
export type { PhosphorIcon as IconGlyph };
