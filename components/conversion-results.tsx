"use client"

import {
  ArrowRightIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  DownloadIcon,
  ImagePlusIcon,
  RotateCwIcon,
} from "lucide-react"

import { ConversionProgress } from "@/components/conversion-progress"
import { DownloadAllButton } from "@/components/download-all-button"
import { ResultCard } from "@/components/result-card"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import type { QueueItem, RunProgress } from "@/hooks/use-converter"
import { formatBytes, savingsPercent } from "@/lib/file-utils"
import { cn } from "@/lib/utils"

interface ConversionResultsProps {
  items: QueueItem[]
  outputNames: Map<string, string>
  progress: RunProgress | null
  onPreview: (item: QueueItem) => void
  onDownload: (item: QueueItem) => void
  onRetry: (ids: string[]) => void
  onRemove: (id: string) => void
  onReset: () => void
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

export function ConversionResults({
  items,
  outputNames,
  progress,
  onPreview,
  onDownload,
  onRetry,
  onRemove,
  onReset,
}: ConversionResultsProps) {
  const busy = progress !== null
  const converted = items.filter((item) => item.status === "converted" && item.result)
  const failed = items.filter((item) => item.status === "error")

  const originalTotal = converted.reduce((sum, item) => sum + item.file.size, 0)
  const webpTotal = converted.reduce((sum, item) => sum + (item.result?.size ?? 0), 0)
  const saved = savingsPercent(originalTotal, webpTotal)
  const ratio = originalTotal ? Math.min((webpTotal / originalTotal) * 100, 100) : 0

  const zipFiles = converted.map((item) => ({
    name: outputNames.get(item.id) ?? item.result!.baseName,
    blob: item.result!.blob,
  }))

  const hasConverted = converted.length > 0

  return (
    <section aria-labelledby="results-heading" className="space-y-6">
      <Card className="gap-0 rounded-3xl py-0 shadow-raised ring-border animate-in fade-in-0 zoom-in-[0.98]">
        <div className="grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <span
                aria-hidden
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-full",
                  hasConverted ? "bg-success-soft text-success" : "bg-destructive/10 text-destructive"
                )}
              >
                {hasConverted ? <CircleCheckIcon className="size-6" /> : <CircleAlertIcon className="size-6" />}
              </span>
              <div>
                <h2 id="results-heading" className="text-xl font-semibold tracking-tight sm:text-2xl">
                  {hasConverted ? "Conversion Complete" : "Conversion Failed"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {hasConverted
                    ? `${plural(converted.length, "image")} converted successfully.`
                    : "None of your images could be converted."}
                  {failed.length > 0 && (
                    <span className="text-destructive">
                      {" "}
                      {plural(failed.length, "image")} failed.
                    </span>
                  )}
                </p>
              </div>
            </div>

            {hasConverted && (
              <div className="space-y-3">
                <dl className="flex flex-wrap items-end gap-x-6 gap-y-3">
                  <div>
                    <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Original Size
                    </dt>
                    <dd className="mt-1 font-mono text-2xl font-semibold tracking-tight text-muted-foreground tabular-nums">
                      {formatBytes(originalTotal)}
                    </dd>
                  </div>
                  <ArrowRightIcon className="mb-2 size-5 text-muted-foreground/60" aria-hidden />
                  <div>
                    <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      WEBP Size
                    </dt>
                    <dd className="mt-1 font-mono text-2xl font-semibold tracking-tight tabular-nums">
                      {formatBytes(webpTotal)}
                    </dd>
                  </div>
                  <div className="sm:ml-auto lg:ml-6">
                    <dt className="sr-only">Savings</dt>
                    <dd
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-sm font-semibold tabular-nums",
                        saved >= 0 ? "bg-success-soft text-success" : "bg-secondary text-secondary-foreground"
                      )}
                    >
                      {saved >= 0
                        ? `You saved ${saved.toFixed(1)}%`
                        : `WEBP is ${Math.abs(saved).toFixed(1)}% larger`}
                    </dd>
                  </div>
                </dl>
                <Progress
                  value={ratio}
                  aria-label="WEBP size compared to original"
                  className="h-2 max-w-xl bg-secondary [&>[data-slot=progress-indicator]]:bg-success [&>[data-slot=progress-indicator]]:duration-700"
                />
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
            {converted.length > 1 && <DownloadAllButton files={zipFiles} disabled={busy} />}
            {converted.length === 1 && (
              <Button size="xl" onClick={() => onDownload(converted[0])} disabled={busy}>
                <DownloadIcon data-icon="inline-start" />
                Download
              </Button>
            )}
            {failed.length > 0 && (
              <Button
                variant="outline"
                size="xl"
                onClick={() => onRetry(failed.map((item) => item.id))}
                disabled={busy}
              >
                <RotateCwIcon data-icon="inline-start" />
                Retry failed
              </Button>
            )}
            <Button variant="outline" size="xl" onClick={onReset} disabled={busy}>
              <ImagePlusIcon data-icon="inline-start" />
              Convert More Images
            </Button>
          </div>
        </div>

        {progress && (
          <div className="border-t p-4 sm:px-8">
            <ConversionProgress progress={progress} />
          </div>
        )}
      </Card>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <ResultCard
              item={item}
              outputName={outputNames.get(item.id)}
              busy={busy}
              onPreview={() => onPreview(item)}
              onDownload={() => onDownload(item)}
              onRetry={() => onRetry([item.id])}
              onRemove={() => onRemove(item.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
