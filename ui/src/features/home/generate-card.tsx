import {
  ArrowsClockwise as RefreshCw,
  Copy,
  DiceFive as Dices,
  PaperPlaneTilt as Send,
  ShareFat as Forward,
  SlidersHorizontal as Settings2,
  Sparkle as Sparkles,
  Star,
  Trash as Trash2,
  User,
} from "@phosphor-icons/react";
import { Button } from "@freemail/ui/components/ui/button";
import { Card } from "@freemail/ui/components/ui/card";
import { Icon } from "@freemail/ui/components/ui/icon";
import { Input } from "@freemail/ui/components/ui/input";
import { Label } from "@freemail/ui/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@freemail/ui/components/ui/select";
import { LoadingButton } from "@freemail/ui/motion/loading-button";
import { cn } from "@freemail/ui/lib/utils";
import type { MailboxInfo } from "../../lib/types";

export type GenerateCardProps = {
  current: string | null;
  mailboxInfo: MailboxInfo | null;
  domains: string[];
  domainIndex: number;
  domainsDisabled: boolean;
  onDomainIndexChange: (index: number) => void;
  length: number;
  onLengthChange: (length: number) => void;
  generating: "random" | "name" | "custom" | null;
  onGenerateRandom: () => void;
  onGenerateName: () => void;
  customMode: boolean;
  onToggleCustom: () => void;
  customLocal: string;
  onCustomLocalChange: (value: string) => void;
  onCreateCustom: () => void;
  favoriteBusy: boolean;
  refreshing: boolean;
  onCopy: () => void;
  onCompose: () => void;
  onClear: () => void;
  onRefresh: () => void;
  onForward: () => void;
  onToggleFavorite: () => void;
};

/** 首页主卡片：当前邮箱展示 + 快捷操作 + 生成配置 */
export function GenerateCard({
  current,
  mailboxInfo,
  domains,
  domainIndex,
  domainsDisabled,
  onDomainIndexChange,
  length,
  onLengthChange,
  generating,
  onGenerateRandom,
  onGenerateName,
  customMode,
  onToggleCustom,
  customLocal,
  onCustomLocalChange,
  onCreateCustom,
  favoriteBusy,
  refreshing,
  onCopy,
  onCompose,
  onClear,
  onRefresh,
  onForward,
  onToggleFavorite,
}: GenerateCardProps) {
  const busy = generating !== null || refreshing;
  const favorite = Boolean(mailboxInfo?.is_favorite);
  const domainValue = String(Math.min(domainIndex, Math.max(0, domains.length - 1)));

  return (
    <Card>
      <div className="flex items-center gap-2">
        <span className="flex size-8 items-center justify-center rounded-lg bg-primary-500/15 text-primary-300">
          <Icon icon={Sparkles} size="md" />
        </span>
        <h1 className="text-base font-semibold text-fg sm:text-lg">生成临时邮箱</h1>
      </div>

      {/* 当前邮箱 */}
      <div className="mt-4 rounded-xl border border-card-border bg-surface-subtle p-3.5 sm:p-4">
        <div className="flex items-center gap-1.5 text-2xs font-medium uppercase tracking-wide text-fg-35">
          <Icon icon={Send} size="xs" />
          当前邮箱
        </div>
        {current ? (
          <p className="mono mt-1.5 break-all text-base font-semibold leading-snug text-fg sm:text-xl">
            {current}
          </p>
        ) : (
          <p className="mt-1.5 text-sm text-fg-45">点击下方生成按钮创建邮箱地址，或从历史邮箱中选择</p>
        )}

        {current ? (
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Button variant="secondary" size="sm" onClick={onCopy}>
              <Icon icon={Copy} />
              复制邮箱
            </Button>
            <Button size="sm" onClick={onCompose} disabled={busy}>
              <Icon icon={Send} />
              发邮件
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={onToggleFavorite}
              disabled={favoriteBusy || !mailboxInfo?.id}
            >
              <Icon
                icon={Star}
                weight={favorite ? "fill" : undefined}
                className={cn(favorite && "text-amber-400")}
              />
              {favorite ? "已收藏" : "收藏邮箱"}
            </Button>
            <Button variant="outline" size="sm" onClick={onForward} disabled={!mailboxInfo?.id}>
              <Icon icon={Forward} />
              转发设置
            </Button>
            <Button variant="outline" size="sm" onClick={onRefresh} disabled={refreshing}>
              <Icon icon={RefreshCw} className={cn(refreshing && "animate-spin")} />
              刷新邮件
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={onClear}
              disabled={busy}
            >
              <Icon icon={Trash2} />
              清空邮件
            </Button>
          </div>
        ) : null}
      </div>

      {/* 邮箱配置 */}
      <div className="mt-3 rounded-xl border border-card-border bg-surface-subtle p-3.5 sm:p-4">
        <div className="mb-3 flex items-center gap-1.5 text-sm font-medium text-fg-70">
          <Icon icon={Settings2} size="md" className="text-fg-45" />
          邮箱配置
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <Label htmlFor="domain-select">邮箱后缀</Label>
            <Select
              value={domainValue}
              onValueChange={(value) => onDomainIndexChange(Number(value))}
              disabled={domainsDisabled || domains.length <= 1}
            >
              <SelectTrigger id="domain-select" aria-label="选择邮箱后缀域名">
                <SelectValue placeholder="example.com" />
              </SelectTrigger>
              <SelectContent>
                {domains.map((domain, index) => (
                  <SelectItem key={`${domain}-${index}`} value={String(index)}>
                    {domain}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="length-range">用户名长度</Label>
              <span className="text-xs font-medium text-fg-70">{length} 位</span>
            </div>
            <input
              id="length-range"
              type="range"
              min={8}
              max={30}
              step={1}
              value={length}
              onChange={(event) => onLengthChange(Number(event.target.value))}
              aria-label="设置用户名长度"
              className="mt-2.5 h-2 w-full cursor-pointer appearance-none rounded-full bg-ink/10 accent-[var(--color-primary-500)]"
            />
          </div>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          <LoadingButton
            loading={generating === "random"}
            loadingLabel="生成中…"
            onClick={onGenerateRandom}
            disabled={busy}
            className="w-full"
          >
            <Icon icon={Dices} />
            随机生成
          </LoadingButton>
          <LoadingButton
            variant="secondary"
            loading={generating === "name"}
            loadingLabel="生成中…"
            onClick={onGenerateName}
            disabled={busy}
            className="w-full"
          >
            <Icon icon={User} />
            随机人名
          </LoadingButton>
          <Button
            variant="ghost"
            onClick={onToggleCustom}
            aria-expanded={customMode}
            className="w-full"
          >
            {customMode ? "收起自定义" : "自定义邮箱"}
          </Button>
        </div>

        {customMode ? (
          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
            <Input
              value={customLocal}
              onChange={(event) => onCustomLocalChange(event.target.value)}
              placeholder="仅限字母、数字与 . _ -"
              aria-label="自定义邮箱用户名"
              autoFocus
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  if (generating === null) onCreateCustom();
                }
              }}
            />
            <LoadingButton
              loading={generating === "custom"}
              loadingLabel="创建中…"
              onClick={onCreateCustom}
              disabled={busy}
              className="shrink-0 sm:w-28"
            >
              创建
            </LoadingButton>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
