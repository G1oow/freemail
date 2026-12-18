import * as React from "react";
import { cn } from "@freemail/ui/lib/utils";

const SHIMMER_BG =
  "bg-[linear-gradient(90deg,color-mix(in_oklab,var(--ink)_6%,transparent)_25%,color-mix(in_oklab,var(--ink)_12%,transparent)_37%,color-mix(in_oklab,var(--ink)_6%,transparent)_63%)] bg-[length:200%_100%]";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-shimmer rounded-lg", SHIMMER_BG, className)}
      {...props}
    />
  );
}

export { Skeleton };
