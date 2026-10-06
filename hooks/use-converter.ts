"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import {
  CLIENT_CONCURRENCY,
  DEFAULT_QUALITY,
  MAX_FILE_SIZE,
  MAX_FILES,
  type ImageFormat,
} from "@/lib/constants"
import { convertFile, type ConvertedImage } from "@/lib/convert-client"
import { ERROR_MESSAGES, type ErrorCode } from "@/lib/errors"
import { detectImageFormat, SIGNATURE_BYTES } from "@/lib/file-signature"
import {
  isAllowedExtension,
  isAllowedMimeType,
  uniqueName,
} from "@/lib/file-utils"

export type ItemStatus = "ready" | "converting" | "converted" | "error"

export interface QueueItem {
  id: string
  file: File
  previewUrl: string
  format: ImageFormat | null
  status: ItemStatus
  error?: string
  result?: ConvertedImage
}

export interface RejectedFile {
  name: string
  reason: string
}

export interface RunProgress {
  total: number
  completed: number
}

export type ConverterView = "queue" | "results"

let nextId = 0

const fileKey = (file: File) => `${file.name}:${file.size}:${file.lastModified}`

function revoke(item: QueueItem) {
  URL.revokeObjectURL(item.previewUrl)
  if (item.result) URL.revokeObjectURL(item.result.url)
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`

export function useConverter() {
  const [items, setItems] = useState<QueueItem[]>([])
  const [quality, setQuality] = useState(DEFAULT_QUALITY)
  const [isAdding, setIsAdding] = useState(false)
  const [rejected, setRejected] = useState<RejectedFile[]>([])
  const [progress, setProgress] = useState<RunProgress | null>(null)
  const [view, setView] = useState<ConverterView>("queue")

  // Latest items for async callbacks and unmount cleanup.
  const itemsRef = useRef(items)
  useEffect(() => {
    itemsRef.current = items
  }, [items])
  useEffect(() => () => itemsRef.current.forEach(revoke), [])

  const busyRef = useRef(false)
  const isConverting = progress !== null

  const patch = useCallback((id: string, changes: Partial<QueueItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...changes } : item)))
  }, [])

  const addFiles = useCallback(async (incoming: File[]) => {
    if (incoming.length === 0 || busyRef.current) return
    busyRef.current = true
    setIsAdding(true)

    const current = itemsRef.current
    const seen = new Set(current.map((item) => fileKey(item.file)))
    const accepted: QueueItem[] = []
    const rejectedNow: RejectedFile[] = []
    const reject = (file: File, code: ErrorCode) =>
      rejectedNow.push({ name: file.name, reason: ERROR_MESSAGES[code] })

    try {
      for (const file of incoming) {
        if (!isAllowedExtension(file.name) || !isAllowedMimeType(file.type)) {
          reject(file, "UNSUPPORTED_TYPE")
          continue
        }
        if (file.size === 0) {
          reject(file, "EMPTY_FILE")
          continue
        }
        if (file.size > MAX_FILE_SIZE) {
          reject(file, "FILE_TOO_LARGE")
          continue
        }
        if (seen.has(fileKey(file))) {
          reject(file, "DUPLICATE_FILE")
          continue
        }
        if (current.length + accepted.length >= MAX_FILES) {
          reject(file, "TOO_MANY_FILES")
          continue
        }

        // Check the real content, not just the name (e.g. a renamed .txt).
        let format: ImageFormat | null = null
        try {
          const head = await file.slice(0, SIGNATURE_BYTES).arrayBuffer()
          format = detectImageFormat(new Uint8Array(head))
        } catch {
          format = null
        }
        if (!format) {
          reject(file, "UNSUPPORTED_TYPE")
          continue
        }

        seen.add(fileKey(file))
        accepted.push({
          id: `img-${++nextId}`,
          file,
          previewUrl: URL.createObjectURL(file),
          format,
          status: "ready",
        })
      }
    } finally {
      busyRef.current = false
      setIsAdding(false)
    }

    if (accepted.length > 0) setItems((prev) => [...prev, ...accepted])
    setRejected(rejectedNow)
    if (rejectedNow.length > 0 && accepted.length === 0) {
      toast.error(
        rejectedNow.length === 1
          ? rejectedNow[0].reason
          : `${plural(rejectedNow.length, "file")} couldn't be added.`
      )
    }
  }, [])

  const removeItem = useCallback((id: string) => {
    const target = itemsRef.current.find((item) => item.id === id)
    if (target) revoke(target)
    if (itemsRef.current.length <= 1) setView("queue")
    setItems((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const reset = useCallback(() => {
    itemsRef.current.forEach(revoke)
    setItems([])
    setRejected([])
    setProgress(null)
    setView("queue")
  }, [])

  const dismissRejected = useCallback(() => setRejected([]), [])

  /** Converts the given items, or every item that isn't converted yet. */
  const convert = useCallback(
    async (ids?: string[]) => {
      if (busyRef.current) return
      const targets = itemsRef.current.filter((item) =>
        ids ? ids.includes(item.id) : item.status !== "converted"
      )
      if (targets.length === 0) return

      busyRef.current = true
      setRejected([])
      setProgress({ total: targets.length, completed: 0 })
      setItems((prev) =>
        prev.map((item) =>
          targets.some((t) => t.id === item.id)
            ? { ...item, status: "ready", error: undefined }
            : item
        )
      )

      let succeeded = 0
      let failed = 0
      let cursor = 0

      const worker = async () => {
        while (cursor < targets.length) {
          const item = targets[cursor++]
          patch(item.id, { status: "converting" })
          const outcome = await convertFile(item.file, quality)
          if (outcome.ok) {
            succeeded++
            patch(item.id, { status: "converted", result: outcome.image })
          } else {
            failed++
            patch(item.id, { status: "error", error: outcome.message })
          }
          setProgress((p) => p && { ...p, completed: p.completed + 1 })
        }
      }

      await Promise.all(
        Array.from({ length: Math.min(CLIENT_CONCURRENCY, targets.length) }, worker)
      )

      busyRef.current = false
      setProgress(null)
      setView("results")

      if (failed === 0) {
        toast.success("Conversion complete", {
          description: `${plural(succeeded, "image")} converted to WEBP.`,
        })
      } else if (succeeded > 0) {
        toast.warning(`${plural(succeeded, "image")} converted, ${failed} failed`, {
          description: "You can retry or remove the failed images.",
        })
      } else {
        toast.error(failed === 1 ? "The image couldn't be converted" : "No images could be converted", {
          description: "Check the errors below and try again.",
        })
      }
    },
    [patch, quality]
  )

  /** Final download names: original names, suffixed only on a real collision. */
  const outputNames = useMemo(() => {
    const taken = new Set<string>()
    const names = new Map<string, string>()
    for (const item of items) {
      if (item.result) names.set(item.id, uniqueName(item.result.baseName, taken))
    }
    return names
  }, [items])

  return {
    items,
    quality,
    setQuality,
    isAdding,
    isConverting,
    progress,
    rejected,
    view,
    outputNames,
    addFiles,
    removeItem,
    reset,
    convert,
    dismissRejected,
  }
}
