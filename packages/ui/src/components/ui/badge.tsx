"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@freemail/ui/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-2xs font-semibold leading-none",
  {
    variants: {
      variant: {
        default: "border-primary-500/50 bg-primary-500/20 text-primary-200",
        secondary: "border-ink/15 bg-ink/5 text-fg-70",
        destructive: "border-danger-note-border bg-danger-note-bg text-danger-note-fg",
        outline: "border-ink/20 bg-transparent text-fg-70",
        success: "border-success-note-border bg-success-note-bg text-success-note-fg",
        warning: "border-warning-note-border bg-warning-note-bg text-warning-note-fg",
        info: "border-info-note-border bg-info-note-bg text-info-note-fg",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
