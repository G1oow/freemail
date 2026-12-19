"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@freemail/ui/lib/utils";

/*
 * 动效只走颜色：hover 150ms 渐变，按下瞬间切到更深一档的按压底色，松开再回弹。
 * 按压不做缩放（scale 会让按钮文字发虚），不做全量过渡（避免把阴影纳进每帧过渡）。
 */
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-[color,background-color,border-color,opacity] duration-150 ease-out active:duration-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border border-btn-primary-border bg-btn-primary text-btn-primary-fg hover:bg-btn-primary-hover active:bg-btn-primary-active hover:border-btn-primary-border-hover shadow-(--btn-primary-shadow) hover:shadow-(--btn-primary-shadow-hover)",
        destructive:
          "border border-btn-danger-border bg-btn-danger text-btn-danger-fg hover:bg-btn-danger-hover active:bg-btn-danger-active hover:border-btn-danger-border-hover shadow-(--btn-danger-shadow) hover:shadow-(--btn-danger-shadow-hover)",
        outline:
          "border border-btn-outline-border bg-btn-outline hover:bg-btn-outline-hover active:bg-btn-outline-active text-btn-outline-fg hover:text-btn-outline-fg-hover shadow-(--btn-outline-shadow)",
        secondary:
          "border border-btn-outline-border bg-btn-outline hover:bg-btn-outline-hover active:bg-btn-outline-active text-btn-outline-fg hover:text-btn-outline-fg-hover shadow-(--btn-outline-shadow)",
        ghost:
          "text-fg-60 hover:text-fg hover:bg-ink/5 active:bg-ink/10",
        link: "text-primary-400 underline-offset-4 hover:underline hover:text-primary-300",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-lg px-3.5 text-sm",
        lg: "h-12 rounded-xl px-8 text-base",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, type, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        type={asChild ? undefined : (type ?? "button")}
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
