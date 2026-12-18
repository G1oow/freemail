import * as React from "react";
import {
  DownloadSimple as Download,
  EnvelopeSimple as Mail,
  PaperPlaneTilt as Send,
  Trash as Trash2,
} from "@phosphor-icons/react";
import { Badge } from "@freemail/ui/components/ui/badge";
import { Button } from "@freemail/ui/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@freemail/ui/components/ui/dialog";
import { Icon } from "@freemail/ui/components/ui/icon";
import { InlineNote } from "@freemail/ui/components/ui/inline-note";
import { Skeleton } from "@freemail/ui/components/ui/skeleton";
import { extractCode } from "../lib/code";
import { copyWithToast } from "../lib/feedback";
import { formatTs, sentStatusMeta } from "../lib/format";
import type { EmailDetail, SentDetail } from "../lib/types";

export type EmailViewerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: "inbox" | "sent";
  loading: boolean;
  error: string | null;
  detail: EmailDetail | SentDetail | null;
  onDelete?: (id: number) => void;
};

function MetaItem({ label, value }: { label: string; value: React.ReactNode }) {
  if (!value) return null;
  return (
    <span className="inline-flex min-w-0 max-w-full items-baseline gap-1">
      <span className="shrink-0 text-fg-35">{label}</span>
      <span className="truncate text-fg-70">{value}</span>
    </span>
  );
}

/** 邮件详情弹窗：首页收件箱 / 发件箱与邮箱用户页共用 */
export function EmailViewerDialog({
  open,
  onOpenChange,
  kind,
  loading,
  error,
  detail,
  onDelete,
}: EmailViewerDialogProps) {
  const code = detail
    ? (detail.verification_code || extractCode(detail.content || detail.html_content || "")).toString().trim()
    : "";

  const sentMeta = kind === "sent" && detail ? sentStatusMeta(detail.status) : null;
  const html = detail?.html_content ?? "";
  const plain = detail?.content || detail?.text_content || "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-start gap-2 pr-2 text-base sm:text-lg">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary-500/15 text-primary-300">
              <Icon icon={kind === "sent" ? Send : Mail} size="md" />
            </span>
            <span className="min-w-0 break-words">
              {loading ? "加载中…" : detail?.subject || "(无主题)"}
            </span>
          </DialogTitle>
          {!loading && detail ? (
            <DialogDescription className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
              {kind === "inbox" ? (
                <>
                  <MetaItem label="发件人" value={detail.sender} />
                  <MetaItem label="收件人" value={detail.to_addrs} />
                </>
              ) : (
                <>
                  <MetaItem label="收件人" value={detail.recipients || detail.to_addrs} />
                  {sentMeta ? <Badge variant={sentMeta.tone}>{sentMeta.label}</Badge> : null}
                </>
              )}
              <MetaItem label="时间" value={formatTs(detail.received_at || detail.created_at)} />
            </DialogDescription>
          ) : null}
        </DialogHeader>

        {loading ? (
          <div className="grid gap-3">
            <Skeleton className="h-10 w-40" />
            <Skeleton className="h-[42vh] min-h-[240px] w-full" />
          </div>
        ) : error ? (
          <InlineNote tone="danger" alert>
            {error}
          </InlineNote>
        ) : detail ? (
          <div className="grid gap-3">
            {code ? (
              <button
                type="button"
                onClick={() => void copyWithToast(code, `验证码 ${code} 已复制`)}
                title="点击复制验证码"
                className="flex w-fit items-center gap-2 rounded-xl border border-primary-500/40 bg-primary-500/15 px-4 py-2 text-lg font-semibold tracking-widest text-primary-200 transition-colors hover:bg-primary-500/25 focus:outline-none focus:ring-2 focus:ring-focus-ring"
              >
                {code}
                <span className="text-2xs font-normal tracking-normal text-fg-45">点击复制</span>
              </button>
            ) : null}

            {html ? (
              <iframe
                title="邮件正文"
                sandbox="allow-popups allow-popups-to-escape-sandbox"
                srcDoc={html}
                className="h-[52vh] min-h-[280px] w-full rounded-xl border border-ink/10 bg-white"
              />
            ) : (
              <pre className="max-h-[52vh] min-h-[160px] overflow-auto whitespace-pre-wrap break-words rounded-xl border border-ink/10 bg-surface-subtle p-4 text-sm leading-relaxed text-fg-80 custom-scrollbar">
                {plain || "（无正文）"}
              </pre>
            )}
          </div>
        ) : null}

        <DialogFooter>
          {detail?.download ? (
            <Button variant="secondary" asChild>
              <a href={detail.download} download>
                <Icon icon={Download} />
                下载 EML
              </a>
            </Button>
          ) : null}
          {onDelete && detail ? (
            <Button variant="destructive" onClick={() => onDelete(detail.id)}>
              <Icon icon={Trash2} />
              删除邮件
            </Button>
          ) : null}
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            关闭
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
