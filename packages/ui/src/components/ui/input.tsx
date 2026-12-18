"use client";

import * as React from "react";
import { cn } from "@freemail/ui/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      ref={ref}
      className={cn(
        // 移动端起于 16px：iOS Safari 对小于 16px 的输入框会在聚焦时自动放大页面
        "flex h-11 w-full rounded-xl border border-field-border bg-field px-3.5 py-2 text-base text-fg placeholder:text-fg-45 transition-[border-color,box-shadow] duration-200 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:text-sm",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export { Input };
