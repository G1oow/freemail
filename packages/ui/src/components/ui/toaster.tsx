"use client";

import * as React from "react";
import * as ToastPrimitives from "@radix-ui/react-toast";
import { CheckCircle, Info, Warning, WarningCircle, X } from "@phosphor-icons/react";
import { Icon } from "@freemail/ui/components/ui/icon";
import { zeroRightClassName } from "react-remove-scroll-bar";
import { cn } from "@freemail/ui/lib/utils";

const ToastProvider = ToastPrimitives.Provider;

const ToastViewport = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Viewport>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Viewport>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Viewport
    ref={ref}
    className={cn(
      // 移动端贴顶单列铺满宽度，桌面落到底部右侧；pointer-events-none 只留给视口本身
      "pointer-events-none fixed inset-x-0 top-[max(0.5rem,env(safe-area-inset-top))] z-[100] flex max-h-screen w-full flex-col gap-2 px-3 sm:inset-x-auto sm:bottom-0 sm:right-0 sm:top-auto sm:max-w-[420px] sm:p-4",
      zeroRightClassName,
      className
    )}
    data-toast-viewport=""
    {...props}
  />
));
ToastViewport.displayName = ToastPrimitives.Viewport.displayName;

type ToastVariant = "default" | "info" | "success" | "warning" | "destructive";

const Toast = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Root> & { variant?: ToastVariant }
>(({ className, variant = "default", ...props }, ref) => (
  <ToastPrimitives.Root
    ref={ref}
    className={cn(
      "anim-layer toast-swipe group pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl border border-card-border bg-surface p-3.5 shadow-(--popover-shadow) transition-colors sm:p-4",
      "data-[state=open]:animate-toast-in data-[state=closed]:animate-toast-out data-[swipe=end]:animate-toast-out",
      "after:pointer-events-none after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:origin-left after:animate-toast-progress after:bg-current after:opacity-30 after:content-[''] group-hover:after:[animation-play-state:paused]",
      variant === "info" && "border-info-note-border",
      variant === "success" && "border-success-note-border",
      variant === "warning" && "border-warning-note-border",
      variant === "destructive" && "border-danger-note-border",
      className
    )}
    {...props}
  />
));
Toast.displayName = ToastPrimitives.Root.displayName;

const ToastClose = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Close>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Close>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Close
    ref={ref}
    className={cn(
      "absolute right-2 top-2 rounded-lg p-1 text-fg-45 opacity-0 transition-opacity hover:bg-ink/5 hover:text-fg focus:opacity-100 focus:outline-none focus:ring-2 focus:ring-focus-ring group-hover:opacity-100",
      className
    )}
    toast-close=""
    {...props}
  >
    <Icon icon={X} size="md" />
  </ToastPrimitives.Close>
));
ToastClose.displayName = ToastPrimitives.Close.displayName;

const ToastTitle = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Title>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Title>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Title
    ref={ref}
    className={cn("text-sm font-semibold text-fg", className)}
    {...props}
  />
));
ToastTitle.displayName = ToastPrimitives.Title.displayName;

const ToastDescription = React.forwardRef<
  React.ElementRef<typeof ToastPrimitives.Description>,
  React.ComponentPropsWithoutRef<typeof ToastPrimitives.Description>
>(({ className, ...props }, ref) => (
  <ToastPrimitives.Description
    ref={ref}
    className={cn("whitespace-pre-wrap text-sm text-fg-60", className)}
    {...props}
  />
));
ToastDescription.displayName = ToastPrimitives.Description.displayName;

type ToastProps = React.ComponentPropsWithoutRef<typeof Toast>;

const TOAST_LIMIT = 5;
const TOAST_REMOVE_DELAY = 5000;
const TOAST_DURATION = 15000;

type ToasterToast = Omit<ToastProps, "title"> & {
  id: string;
  title?: React.ReactNode;
  description?: React.ReactNode;
};

let count = 0;
function genId() {
  count = (count + 1) % Number.MAX_SAFE_INTEGER;
  return count.toString();
}

function getToastIcon(variant: ToastVariant) {
  switch (variant) {
    case "success":
      return <Icon icon={CheckCircle} size="md" className="text-success-note-fg" />;
    case "warning":
      return <Icon icon={Warning} size="md" className="text-warning-note-fg" />;
    case "info":
      return <Icon icon={Info} size="md" className="text-info-note-fg" />;
    case "destructive":
      return <Icon icon={WarningCircle} size="md" className="text-danger-note-fg" />;
    default:
      return null;
  }
}

type State = { toasts: ToasterToast[] };

type Action =
  | { type: "ADD_TOAST"; toast: ToasterToast }
  | { type: "DISMISS_TOAST"; toastId?: string }
  | { type: "REMOVE_TOAST"; toastId?: string };

const toastTimeouts = new Map<string, ReturnType<typeof setTimeout>>();

function addToRemoveQueue(toastId: string) {
  if (toastTimeouts.has(toastId)) return;
  const timeout = setTimeout(() => {
    toastTimeouts.delete(toastId);
    dispatch({ type: "REMOVE_TOAST", toastId });
  }, TOAST_REMOVE_DELAY);
  toastTimeouts.set(toastId, timeout);
}

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "ADD_TOAST":
      return { ...state, toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT) };
    case "DISMISS_TOAST": {
      const { toastId } = action;
      if (toastId) addToRemoveQueue(toastId);
      else state.toasts.forEach((t) => addToRemoveQueue(t.id));
      return {
        ...state,
        toasts: state.toasts.map((t) =>
          t.id === toastId || toastId === undefined ? { ...t, open: false } : t
        ),
      };
    }
    case "REMOVE_TOAST":
      if (action.toastId === undefined) return { ...state, toasts: [] };
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.toastId) };
  }
}

const listeners: Array<(state: State) => void> = [];
let memoryState: State = { toasts: [] };

function dispatch(action: Action) {
  memoryState = reducer(memoryState, action);
  listeners.forEach((listener) => listener(memoryState));
}

type ToastInput = Omit<ToasterToast, "id">;

function toast(props: ToastInput) {
  const id = genId();
  dispatch({ type: "ADD_TOAST", toast: { ...props, id, open: true } });
  return {
    id,
    dismiss: () => dispatch({ type: "DISMISS_TOAST", toastId: id }),
  };
}

/** 业务侧统一入口：toast({ title: "...", variant: "success" }) */
export type ToastOptions = {
  title?: React.ReactNode;
  description?: React.ReactNode;
  variant?: ToastVariant;
};

function showToast(title: React.ReactNode, variant: ToastVariant = "default") {
  return toast({ title, variant });
}

function useToast() {
  const [state, setState] = React.useState<State>(memoryState);

  React.useEffect(() => {
    listeners.push(setState);
    return () => {
      const index = listeners.indexOf(setState);
      if (index > -1) listeners.splice(index, 1);
    };
  }, []);

  return {
    ...state,
    toast,
    dismiss: (toastId?: string) => dispatch({ type: "DISMISS_TOAST", toastId }),
  };
}

function Toaster() {
  const { toasts } = useToast();

  return (
    <ToastProvider duration={TOAST_DURATION} swipeDirection="right">
      {toasts.map(({ id, title, description, variant = "default", onOpenChange, ...props }) => {
        const icon = getToastIcon(variant);
        return (
          <Toast
            key={id}
            variant={variant}
            {...props}
            onOpenChange={(open) => {
              onOpenChange?.(open);
              if (!open) dispatch({ type: "DISMISS_TOAST", toastId: id });
            }}
          >
            <div className="flex flex-1 items-start gap-3 pr-8">
              {icon ? <div className="mt-0.5 shrink-0">{icon}</div> : null}
              <div className="grid gap-1">
                {title ? <ToastTitle>{title}</ToastTitle> : null}
                {description ? <ToastDescription>{description}</ToastDescription> : null}
              </div>
            </div>
            <ToastClose />
          </Toast>
        );
      })}
      <ToastViewport />
    </ToastProvider>
  );
}

export { useToast, toast, showToast, Toaster };
export type { ToastVariant };
