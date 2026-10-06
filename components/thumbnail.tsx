"use client"

import { useState } from "react"
import { ImageOffIcon } from "lucide-react"

import { cn } from "@/lib/utils"

interface ThumbnailProps {
  src: string
  alt: string
  /** Shown when the browser can't render the source (e.g. TIFF). */
  fallbackLabel?: string
  className?: string
  fit?: "cover" | "contain"
}

export function Thumbnail({ src, alt, fallbackLabel, className, fit = "cover" }: ThumbnailProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex flex-col items-center justify-center gap-1.5 bg-muted text-muted-foreground",
          className
        )}
      >
        <ImageOffIcon className="size-6" aria-hidden />
        {fallbackLabel && <span className="text-xs">{fallbackLabel}</span>}
      </div>
    )
  }

  return (
    // Object URLs of local files: next/image optimisation doesn't apply.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      onError={() => setFailedSrc(src)}
      className={cn("bg-checker", fit === "cover" ? "object-cover" : "object-contain", className)}
    />
  )
}
