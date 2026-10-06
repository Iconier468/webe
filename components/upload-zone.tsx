"use client"

import { useRef, useState } from "react"
import { ImagePlusIcon, LoaderCircleIcon, ShieldCheckIcon, UploadCloudIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { ACCEPT_ATTRIBUTE, FORMAT_LIST_LABEL, MAX_FILE_SIZE, MAX_FILES } from "@/lib/constants"
import { formatBytes } from "@/lib/file-utils"
import { cn } from "@/lib/utils"

interface UploadZoneProps {
  onFiles: (files: File[]) => void
  isAdding: boolean
  disabled?: boolean
  /** Compact single-row variant shown once images are queued. */
  compact?: boolean
  fileCount?: number
}

const hasFiles = (event: React.DragEvent) => event.dataTransfer.types.includes("Files")

export function UploadZone({ onFiles, isAdding, disabled, compact, fileCount = 0 }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const [isDragging, setIsDragging] = useState(false)
  const isFull = fileCount >= MAX_FILES
  const inactive = disabled || isAdding || isFull

  const openPicker = () => {
    if (!inactive) inputRef.current?.click()
  }

  const handleDragEnter = (event: React.DragEvent) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    dragDepth.current++
    if (!inactive) setIsDragging(true)
  }

  const handleDragOver = (event: React.DragEvent) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = inactive ? "none" : "copy"
  }

  const handleDragLeave = () => {
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setIsDragging(false)
  }

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault()
    dragDepth.current = 0
    setIsDragging(false)
    if (inactive) return
    onFiles(Array.from(event.dataTransfer.files))
  }

  const input = (
    <input
      ref={inputRef}
      type="file"
      multiple
      accept={ACCEPT_ATTRIBUTE}
      className="hidden"
      tabIndex={-1}
      onChange={(event) => {
        onFiles(Array.from(event.target.files ?? []))
        // Allow picking the same file again after removing it.
        event.target.value = ""
      }}
    />
  )

  const dropHandlers = {
    onDragEnter: handleDragEnter,
    onDragOver: handleDragOver,
    onDragLeave: handleDragLeave,
    onDrop: handleDrop,
  }

  if (compact) {
    return (
      <Card
        {...dropHandlers}
        role="group"
        aria-label="Add more images"
        className={cn(
          "flex-row items-center gap-3 border border-dashed border-input bg-card/70 px-4 py-3 shadow-none ring-0 transition-colors sm:gap-4",
          isDragging && "border-primary bg-accent"
        )}
      >
        {input}
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
          {isAdding ? (
            <LoaderCircleIcon className="size-4 animate-spin" aria-hidden />
          ) : (
            <ImagePlusIcon className="size-4" aria-hidden />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {isDragging
              ? "Drop images to convert"
              : isAdding
                ? "Adding images..."
                : isFull
                  ? "Batch is full"
                  : "Drop more images here"}
          </p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {fileCount} of {MAX_FILES} images · {formatBytes(MAX_FILE_SIZE, 0)} each
          </p>
        </div>
        <Button variant="outline" size="lg" onClick={openPicker} disabled={inactive} className="shrink-0">
          Add images
        </Button>
      </Card>
    )
  }

  return (
    <div className="space-y-3">
      <Card
        {...dropHandlers}
        onClick={openPicker}
        role="group"
        aria-label="Image upload area"
        aria-describedby="upload-hint"
        className={cn(
          "group/zone relative cursor-pointer items-center gap-0 overflow-hidden rounded-3xl border-2 border-dashed border-input bg-card px-6 py-12 text-center shadow-raised ring-0 transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/40 sm:py-16",
          isDragging && "border-primary bg-accent/60 shadow-[0_0_0_6px_color-mix(in_oklch,var(--primary)_12%,transparent)]",
          inactive && "cursor-default"
        )}
      >
        {input}
        <div
          aria-hidden
          className={cn(
            "mb-5 grid size-16 place-items-center rounded-2xl bg-accent text-primary ring-1 ring-primary/10 transition-transform duration-200 group-hover/zone:-translate-y-0.5",
            isDragging && "-translate-y-1 scale-105"
          )}
        >
          {isAdding ? (
            <LoaderCircleIcon className="size-7 animate-spin" />
          ) : (
            <UploadCloudIcon className="size-7" strokeWidth={1.75} />
          )}
        </div>

        <p className="text-lg font-semibold tracking-tight sm:text-xl" aria-live="polite">
          {isDragging ? "Drop images to convert" : isAdding ? "Adding images..." : "Drop your images here"}
        </p>
        <p className="mt-1.5 mb-5 text-sm text-muted-foreground">or</p>

        <Button
          size="xl"
          onClick={(event) => {
            event.stopPropagation()
            openPicker()
          }}
          disabled={inactive}
          className="min-w-40"
        >
          Browse Files
        </Button>

        <div id="upload-hint" className="mt-7 space-y-1.5">
          <p className="font-mono text-xs font-medium tracking-wide text-foreground/70">
            {FORMAT_LIST_LABEL}
          </p>
          <p className="text-xs text-muted-foreground">
            Maximum {MAX_FILES} images · {formatBytes(MAX_FILE_SIZE, 0)} each
          </p>
        </div>
      </Card>

      <p id="privacy-note" className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <ShieldCheckIcon className="size-3.5 shrink-0 text-success" aria-hidden />
        <span>
          <strong className="font-medium text-foreground/80">
            Your images are processed temporarily and are not permanently stored.
          </strong>
        </span>
      </p>
    </div>
  )
}
