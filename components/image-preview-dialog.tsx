"use client"

import { Thumbnail } from "@/components/thumbnail"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export interface PreviewImage {
  src: string
  name: string
  format: string
  size: string
  dimensions?: string
}

interface ImagePreviewDialogProps {
  /** Kept after closing so the content doesn't vanish mid-animation. */
  image: PreviewImage | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function ImagePreviewDialog({ image, open, onOpenChange }: ImagePreviewDialogProps) {
  return (
    <Dialog open={open && image !== null} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-3xl">
        {image && (
          <>
            <div className="bg-checker grid max-h-[65dvh] place-items-center border-b">
              <Thumbnail
                src={image.src}
                alt={image.name}
                fit="contain"
                fallbackLabel="Preview isn't available for this format in your browser"
                className="max-h-[65dvh] min-h-48 w-full"
              />
            </div>
            <DialogHeader className="p-5 pr-12">
              <DialogTitle className="truncate text-base" title={image.name}>
                {image.name}
              </DialogTitle>
              <DialogDescription asChild>
                <div className="flex flex-wrap items-center gap-2 tabular-nums">
                  <Badge variant="secondary" className="rounded-md">
                    {image.format}
                  </Badge>
                  <span>{image.size}</span>
                  {image.dimensions && (
                    <>
                      <span aria-hidden>·</span>
                      <span>{image.dimensions}</span>
                    </>
                  )}
                </div>
              </DialogDescription>
            </DialogHeader>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
