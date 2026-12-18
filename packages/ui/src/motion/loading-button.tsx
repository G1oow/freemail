"use client";

import * as React from "react";
import { SpinnerGap } from "@phosphor-icons/react";
import { Button, type ButtonProps } from "@freemail/ui/components/ui/button";
import { Icon } from "@freemail/ui/components/ui/icon";
import { cn } from "@freemail/ui/lib/utils";

export interface LoadingButtonProps extends ButtonProps {
  loading?: boolean;
  loadingLabel?: React.ReactNode;
}

/** 带加载态的按钮：loading 期间禁用并显示旋转图标，宽度不因文案变化而跳动 */
const LoadingButton = React.forwardRef<HTMLButtonElement, LoadingButtonProps>(
  ({ loading = false, loadingLabel, disabled, children, className, ...props }, ref) => (
    <Button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(className)}
      {...props}
    >
      {loading ? (
        <>
          <Icon icon={SpinnerGap} className="animate-spin" />
          {loadingLabel ?? children}
        </>
      ) : (
        children
      )}
    </Button>
  )
);
LoadingButton.displayName = "LoadingButton";

export { LoadingButton };
