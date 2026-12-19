"use client";

import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "@phosphor-icons/react";
import { Icon } from "@freemail/ui/components/ui/icon";
import { cn } from "@freemail/ui/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      // 100vw 含滚动条宽度，锁定滚动期间右边缘不会漏出一条没变暗的缝
      "fixed inset-y-0 left-0 z-50 w-screen bg-overlay backdrop-blur-sm",
      "data-[state=open]:animate-overlay-in data-[state=closed]:animate-overlay-out",
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

// 居中容器用 grid place-items，不依赖 translate-*（Tailwind v4 的 translate 属性会与动画里的 translate 互相覆盖）
const DialogContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <div className="pointer-events-none fixed inset-y-0 left-0 z-50 grid w-screen place-items-end p-0 sm:place-items-center sm:p-4">
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          // 窄屏贴底抽屉形态；不透明的 surface 面板不再叠 backdrop-blur（看不出效果又拖慢开合）
          "anim-layer pointer-events-auto relative grid max-h-[92dvh] w-full max-w-lg gap-4 overflow-y-auto rounded-t-2xl border border-ink/10 bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-(--popover-shadow) custom-scrollbar stable-scrollbar sm:max-h-[85vh] sm:rounded-2xl sm:p-6 sm:pb-6",
          "data-[state=open]:animate-modal-in data-[state=closed]:animate-modal-out",
          className
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close className="absolute right-2 top-2 rounded-lg p-2 opacity-70 transition-[opacity,background-color] duration-150 hover:bg-ink/5 hover:opacity-100 focus:outline-none focus:ring-2 focus:ring-focus-ring sm:right-4 sm:top-4">
          <Icon icon={X} size="md" className="text-fg-60" />
          <span className="sr-only">关闭</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </div>
  </DialogPortal>
));
DialogContent.displayName = DialogPrimitive.Content.displayName;

const DialogHeader = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex flex-col space-y-1.5 pr-8 text-left", className)}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className)}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-lg font-semibold leading-none tracking-tight text-fg", className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-fg-45", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
