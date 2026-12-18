"use client";

import * as React from "react";
import { Button, type ButtonProps } from "@freemail/ui/components/ui/button";
import { cn } from "@freemail/ui/lib/utils";

export interface IconButtonProps extends Omit<ButtonProps, "aria-label" | "size"> {
  label: string;
  /** 紧凑方形尺寸，列表/卡片操作区常用 */
  compact?: boolean;
}

const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, title, type = "button", className, compact = false, ...props }, ref) => (
    <Button
      ref={ref}
      size="icon"
      type={type}
      aria-label={label}
      title={title ?? label}
      className={cn(compact && "h-8 w-8 rounded-lg [&_svg]:size-3.5", className)}
      {...props}
    />
  )
);
IconButton.displayName = "IconButton";

export { IconButton };
