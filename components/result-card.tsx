"use client"

import { ArrowRightIcon, DownloadIcon, LoaderCircleIcon, RotateCwIcon, XIcon } from "lucide-react"

import { StatusBadge } from "@/components/status-badge"
import { Thumbnail } from "@/components/thumbnail"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { QueueItem } from "@/hooks/use-converter"
import { formatBytes, formatLabel, savingsPercent } from "@/lib/file-utils"
import { cn } from "@/lib/utils"

interface ResultCardProps {
  item: QueueItem
  outputName?: string
  busy: boolean
  onPreview: () => void
  onDownload: () => void
  onRetry: () => void
  onRemove: () => void
}

export function ResultCard({
  item,
  outputName,
  busy,
  onPreview,
  onDownload,
  onRetry,
  onRemove,
}: ResultCardProps) {
  const { result } = item
  const converted = item.status === "converted" && result
  const pending = item.status === "converting" || item.status === "ready"
  const saved = result ? savingsPercent(item.file.size, result.size) : 0
  const displayName = converted && outputName ? outputName : item.file.name

  return (
    <Card
      className={cn(
        "group/result gap-0 rounded-2xl py-0 shadow-card ring-border transition-[box-shadow,transform] duration-200 animate-in fade-in-0 slide-in-from-bottom-1 hover:shadow-raised",
        item.status === "error" && "ring-destructive/25"
      )}
    >
      <button
        type="button"
        onClick={onPreview}
        aria-label={`Preview ${displayName}`}
        className="relative block aspect-[16/10] w-full overflow-hidden outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <Thumbnail
          src={result?.url ?? item.previewUrl}
          alt=""
          fallbackLabel={`${formatLabel(item.format)} preview unavailable`}
          className={cn(
            "size-full transition-transform duration-300 group-hover/result:scale-[1.03]",
            item.status === "error" && "opacity-60 grayscale"
          )}
        />
        {pending && (
          <span className="absolute inset-0 grid place-items-center bg-background/60 backdrop-blur-[2px]">
            <LoaderCircleIcon className="size-6 animate-spin text-primary" aria-hidden />
          </span>
        )}
        {converted && (
          <Badge className="absolute top-2.5 left-2.5 h-6 rounded-md bg-background/90 font-mono text-foreground shadow-card backdrop-blur">
            WEBP
          </Badge>
        )}
      </button>

      <div className="space-y-3 border-t p-4">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium" title={displayName}>
            {displayName}
          </p>
          {converted ? (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
              <span>{formatBytes(item.file.size)}</span>
              <ArrowRightIcon className="size-3" aria-label="to" />
              <span className="font-medium text-foreground">{formatBytes(result.size)}</span>
              <span aria-hidden>·</span>
              <span>
                {result.width}×{result.height}
              </span>
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground tabular-nums">
              {formatLabel(item.format)} · {formatBytes(item.file.size)}
            </p>
          )}
        </div>

        {item.status === "error" && (
          <p role="alert" className="text-xs leading-relaxed text-destructive">
            {item.error}
          </p>
        )}

        <div className="flex items-center justify-between gap-2">
          {converted ? (
            <>
              <Badge
                className={cn(
                  "h-6 rounded-md tabular-nums",
                  saved >= 0 ? "bg-success-soft text-success" : "bg-secondary text-secondary-foreground"
                )}
              >
                {saved >= 0
                  ? `${Math.round(saved)}% smaller`
                  : `${Math.round(Math.abs(saved))}% larger`}
              </Badge>
              <Button size="lg" onClick={onDownload} aria-label={`Download ${displayName}`}>
                <DownloadIcon data-icon="inline-start" />
                Download
              </Button>
            </>
          ) : item.status === "error" ? (
            <>
              <Button
                variant="ghost"
                size="lg"
                onClick={onRemove}
                disabled={busy}
                className="text-muted-foreground"
              >
                <XIcon data-icon="inline-start" />
                Remove
              </Button>
              <Button variant="outline" size="lg" onClick={onRetry} disabled={busy}>
                <RotateCwIcon data-icon="inline-start" />
                Retry
              </Button>
            </>
          ) : (
            <StatusBadge status={item.status} />
          )}
        </div>
      </div>
    </Card>
  )
}
