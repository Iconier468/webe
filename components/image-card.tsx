"use client"

import { LoaderCircleIcon, XIcon } from "lucide-react"

import { StatusBadge } from "@/components/status-badge"
import { Thumbnail } from "@/components/thumbnail"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { QueueItem } from "@/hooks/use-converter"
import { formatBytes, formatLabel } from "@/lib/file-utils"
import { cn } from "@/lib/utils"

interface ImageCardProps {
  item: QueueItem
  onPreview: () => void
  onRemove: () => void
  disabled?: boolean
}

export function ImageCard({ item, onPreview, onRemove, disabled }: ImageCardProps) {
  const label = formatLabel(item.format)
  const isConverting = item.status === "converting"

  return (
    <Card className="group/item gap-0 rounded-2xl py-0 shadow-card ring-border transition-[box-shadow,transform] duration-200 animate-in fade-in-0 zoom-in-95 hover:-translate-y-0.5 hover:shadow-raised">
      <button
        type="button"
        onClick={onPreview}
        aria-label={`Preview ${item.file.name}`}
        className="relative block aspect-[4/3] w-full overflow-hidden outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <Thumbnail
          src={item.previewUrl}
          alt=""
          fallbackLabel={`${label} preview unavailable`}
          className="size-full transition-transform duration-300 group-hover/item:scale-[1.03]"
        />
        {isConverting && (
          <span className="absolute inset-0 grid place-items-center bg-background/60 backdrop-blur-[2px] animate-in fade-in-0">
            <LoaderCircleIcon className="size-6 animate-spin text-primary" aria-hidden />
          </span>
        )}
      </button>

      <div className="space-y-3 border-t p-3.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium" title={item.file.name}>
            {item.file.name}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {label} · {formatBytes(item.file.size)}
          </p>
        </div>
        <div className="flex items-center justify-between gap-2">
          <StatusBadge status={item.status} />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={onRemove}
                disabled={disabled}
                aria-label={`Remove ${item.file.name}`}
                className={cn("text-muted-foreground hover:bg-destructive/10 hover:text-destructive")}
              >
                <XIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Remove</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </Card>
  )
}
