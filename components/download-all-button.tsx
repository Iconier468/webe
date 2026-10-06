"use client"

import { useEffect, useRef, useState } from "react"
import { FolderArchiveIcon, LoaderCircleIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ZIP_FILENAME } from "@/lib/constants"
import { triggerDownload } from "@/lib/convert-client"
import { cn } from "@/lib/utils"

interface DownloadAllButtonProps {
  files: { name: string; blob: Blob }[]
  disabled?: boolean
  className?: string
}

export function DownloadAllButton({ files, disabled, className }: DownloadAllButtonProps) {
  const [isPreparing, setIsPreparing] = useState(false)
  const [zip, setZip] = useState<{ key: string; url: string } | null>(null)

  // Identifies the exact set of files, so the ZIP is rebuilt only when it changes.
  const key = files.map((f) => `${f.name}:${f.blob.size}`).join("|")
  const ready = zip?.key === key

  const zipRef = useRef(zip)
  useEffect(() => {
    zipRef.current = zip
  }, [zip])
  useEffect(() => () => {
    if (zipRef.current) URL.revokeObjectURL(zipRef.current.url)
  }, [])

  const handleClick = async () => {
    if (zip && ready) {
      triggerDownload(zip.url, ZIP_FILENAME)
      return
    }

    setIsPreparing(true)
    try {
      // Loaded on demand so it never weighs on the initial page.
      const { default: JSZip } = await import("jszip")
      const archive = new JSZip()
      for (const file of files) archive.file(file.name, file.blob)
      // WEBP is already compressed; storing avoids wasted CPU.
      const blob = await archive.generateAsync({ type: "blob", compression: "STORE" })
      const url = URL.createObjectURL(blob)

      if (zip) URL.revokeObjectURL(zip.url)
      setZip({ key, url })
      triggerDownload(url, ZIP_FILENAME)
      toast.success("Your ZIP is ready", { description: `${files.length} WEBP images in ${ZIP_FILENAME}` })
    } catch {
      toast.error("Couldn't create the ZIP file", {
        description: "Please try again, or download the images individually.",
      })
    } finally {
      setIsPreparing(false)
    }
  }

  return (
    <Button
      size="xl"
      onClick={handleClick}
      disabled={disabled || isPreparing || files.length === 0}
      className={cn("min-w-44", className)}
    >
      {isPreparing ? (
        <>
          <LoaderCircleIcon className="animate-spin" data-icon="inline-start" />
          Preparing download...
        </>
      ) : (
        <>
          <FolderArchiveIcon data-icon="inline-start" />
          {ready ? "Download ZIP" : "Download All"}
        </>
      )}
    </Button>
  )
}
