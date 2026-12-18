"use client";

import * as React from "react";
import { cn } from "@freemail/ui/lib/utils";

/**
 * 品牌标记：黑底圆角块 + 白色信封 + 主色提示点。
 * 几何与 `ui/static/favicon.svg` 保持一致，站点图标与页面 Logo 是同一个东西。
 */
export const BrandMark = React.forwardRef<SVGSVGElement, React.SVGProps<SVGSVGElement>>(
  function BrandMark({ className, ...props }, ref) {
    const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
    const tileId = `brand-mark-tile-${uid}`;
    return (
      <svg
        ref={ref}
        viewBox="0 0 64 64"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className={cn("shrink-0", className)}
        {...props}
      >
        <defs>
          <linearGradient id={tileId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#202127" />
            <stop offset="1" stopColor="#0A0A0C" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="15" fill={`url(#${tileId})`} />
        <rect
          x="0.75"
          y="0.75"
          width="62.5"
          height="62.5"
          rx="14.25"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.16"
          strokeWidth="1.5"
        />
        <rect x="13" y="21" width="38" height="24" rx="6" fill="#F5F5F7" />
        <path
          d="M16.5 25.5 32 37l15.5-11.5"
          fill="none"
          stroke="#0A0A0C"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M16.5 41.5 25.5 34M47.5 41.5 38.5 34"
          fill="none"
          stroke="#0A0A0C"
          strokeOpacity="0.5"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="49" cy="17.5" r="5.2" fill="#6366F1" stroke="#0B0B0E" strokeWidth="2.4" />
      </svg>
    );
  }
);
BrandMark.displayName = "BrandMark";
