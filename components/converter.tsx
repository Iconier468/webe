"use client"

import { useEffect, useState } from "react"
import { CheckIcon, TriangleAlertIcon, XIcon } from "lucide-react"

import { ConversionResults } from "@/components/conversion-results"
import { ConversionSettings } from "@/components/conversion-settings"
import { ImagePreviewDialog, type PreviewImage } from "@/components/image-preview-dialog"
import { ImageQueue } from "@/components/image-queue"
import { UploadZone } from "@/components/upload-zone"
import { Alert, AlertAction, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useConverter, type QueueItem } from "@/hooks/use-converter"
import { triggerDownload } from "@/lib/convert-client"
import { formatBytes, formatLabel } from "@/lib/file-utils"
import { cn } from "@/lib/utils"

const STEPS = ["Upload", "Quality", "Convert", "Download"]

function Steps({ current }: { current: number }) {
  return (
    <ol aria-label="Progress" className="flex items-center justify-center gap-1.5 sm:gap-2">
      {STEPS.map((step, index) => {
        const done = index < current
        const active = index === current
        return (
          <li key={step} className="flex items-center gap-1.5 sm:gap-2">
            {index > 0 && (
              <span
                aria-hidden
                className={cn("h-px w-4 sm:w-8", done || active ? "bg-primary/40" : "bg-border")}
              />
            )}
            <span
              aria-current={active ? "step" : undefined}
              className={cn(
                "flex items-center gap-1.5 rounded-full p-1 text-xs font-medium transition-colors sm:pr-2.5",
                active && "pr-2.5",
                active && "bg-accent text-accent-foreground",
                done && "text-foreground",
                !active && !done && "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "grid size-5 place-items-center rounded-full text-[11px] tabular-nums",
                  active && "bg-primary text-primary-foreground",
                  done && "bg-success-soft text-success",
                  !active && !done && "bg-secondary"
                )}
              >
                {done ? <CheckIcon className="size-3" aria-label="done" /> : index + 1}
              </span>
              <span className={cn(!active && "sr-only sm:not-sr-only")}>{step}</span>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function toPreview(item: QueueItem, outputName?: string): PreviewImage {
  if (item.result) {
    return {
      src: item.result.url,
      name: outputName ?? item.result.baseName,
      format: "WEBP",
      size: formatBytes(item.result.size),
      dimensions: `${item.result.width} × ${item.result.height}`,
    }
  }
  return {
    src: item.previewUrl,
    name: item.file.name,
    format: formatLabel(item.format),
    size: formatBytes(item.file.size),
  }
}

export function Converter() {
  const converter = useConverter()
  const { items, view, progress, isConverting, rejected, outputNames } = converter
  const [preview, setPreview] = useState<PreviewImage | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  // Dropping a file outside the drop zone shouldn't navigate away from the app.
  useEffect(() => {
    const prevent = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes("Files")) event.preventDefault()
    }
    window.addEventListener("dragover", prevent)
    window.addEventListener("drop", prevent)
    return () => {
      window.removeEventListener("dragover", prevent)
      window.removeEventListener("drop", prevent)
    }
  }, [])

  const openPreview = (item: QueueItem) => {
    setPreview(toPreview(item, outputNames.get(item.id)))
    setPreviewOpen(true)
  }

  const download = (item: QueueItem) => {
    if (!item.result) return
    triggerDownload(item.result.url, outputNames.get(item.id) ?? item.result.baseName)
  }

  const hasItems = items.length > 0
  const step = view === "results" ? 3 : isConverting ? 2 : hasItems ? 1 : 0

  const statusMessage = isConverting
    ? `Converting ${progress!.completed} of ${progress!.total} images`
    : view === "results"
      ? "Conversion complete"
      : hasItems
        ? `${items.length} ${items.length === 1 ? "image" : "images"} ready`
        : ""

  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <p className="sr-only" role="status" aria-live="polite">
        {statusMessage}
      </p>

      <div className="mb-6">
        <Steps current={step} />
      </div>

      {view === "results" ? (
        <ConversionResults
          items={items}
          outputNames={outputNames}
          progress={progress}
          onPreview={openPreview}
          onDownload={download}
          onRetry={converter.convert}
          onRemove={converter.removeItem}
          onReset={converter.reset}
        />
      ) : (
        <div className={cn("mx-auto space-y-4", !hasItems && "max-w-3xl")}>
          {rejected.length > 0 && (
            <Alert variant="destructive" className="rounded-xl border-destructive/25 bg-destructive/5 px-4 py-3 animate-in fade-in-0 slide-in-from-top-1">
              <TriangleAlertIcon />
              <AlertTitle>
                {rejected.length === 1
                  ? "1 file couldn't be added"
                  : `${rejected.length} files couldn't be added`}
              </AlertTitle>
              <AlertDescription>
                <ScrollArea className={cn(rejected.length > 4 && "h-28")}>
                  <ul className="space-y-0.5 pr-3">
                    {rejected.map((file, index) => (
                      <li key={`${file.name}-${index}`} className="text-pretty">
                        <span className="font-medium text-foreground/80">{file.name}</span> —{" "}
                        {file.reason}
                      </li>
                    ))}
                  </ul>
                </ScrollArea>
              </AlertDescription>
              <AlertAction>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={converter.dismissRejected}
                  aria-label="Dismiss"
                >
                  <XIcon />
                </Button>
              </AlertAction>
            </Alert>
          )}

          {!hasItems ? (
            <UploadZone onFiles={converter.addFiles} isAdding={converter.isAdding} />
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
              <div className="order-2 space-y-4 lg:order-1">
                <UploadZone
                  compact
                  onFiles={converter.addFiles}
                  isAdding={converter.isAdding}
                  disabled={isConverting}
                  fileCount={items.length}
                />
                <ImageQueue
                  items={items}
                  isConverting={isConverting}
                  onPreview={openPreview}
                  onRemove={converter.removeItem}
                  onClear={converter.reset}
                />
              </div>
              <aside className="order-1 lg:sticky lg:top-24 lg:order-2" aria-label="Conversion settings">
                <ConversionSettings
                  quality={converter.quality}
                  onQualityChange={converter.setQuality}
                  imageCount={items.length}
                  progress={progress}
                  onConvert={() => converter.convert()}
                  disabled={converter.isAdding}
                />
              </aside>
            </div>
          )}
        </div>
      )}

      <ImagePreviewDialog image={preview} open={previewOpen} onOpenChange={setPreviewOpen} />
    </div>
  )
}
