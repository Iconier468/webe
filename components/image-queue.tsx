"use client"

import { Trash2Icon } from "lucide-react"

import { ImageCard } from "@/components/image-card"
import { Button } from "@/components/ui/button"
import type { QueueItem } from "@/hooks/use-converter"
import { formatBytes } from "@/lib/file-utils"

interface ImageQueueProps {
  items: QueueItem[]
  isConverting: boolean
  onPreview: (item: QueueItem) => void
  onRemove: (id: string) => void
  onClear: () => void
}

export function ImageQueue({ items, isConverting, onPreview, onRemove, onClear }: ImageQueueProps) {
  const totalSize = items.reduce((sum, item) => sum + item.file.size, 0)

  return (
    <section aria-labelledby="queue-heading" className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h2 id="queue-heading" className="text-base font-semibold tracking-tight">
            {items.length} {items.length === 1 ? "image" : "images"} ready
          </h2>
          <p className="text-sm text-muted-foreground tabular-nums">
            {formatBytes(totalSize)} total
          </p>
        </div>
        <Button
          variant="ghost"
          size="lg"
          onClick={onClear}
          disabled={isConverting}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2Icon data-icon="inline-start" />
          Clear all
        </Button>
      </div>

      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        {items.map((item) => (
          <li key={item.id}>
            <ImageCard
              item={item}
              disabled={isConverting}
              onPreview={() => onPreview(item)}
              onRemove={() => onRemove(item.id)}
            />
          </li>
        ))}
      </ul>
    </section>
  )
}
