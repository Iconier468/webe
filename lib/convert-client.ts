import type { ConvertResponse, ErrorResponse } from "@/lib/api-types"
import { messageFor } from "@/lib/errors"

export interface ConvertedImage {
  blob: Blob
  url: string
  /** Name suggested by the server, before batch-wide de-duplication. */
  baseName: string
  size: number
  width: number
  height: number
  frames: number
}

export type ConversionOutcome =
  | { ok: true; image: ConvertedImage }
  | { ok: false; message: string }

function base64ToBlob(base64: string, type: string): Blob {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type })
}

/**
 * Converts a single file through `POST /api/convert`. One request per file
 * gives real per-image progress and keeps one bad image from affecting others.
 * Never throws: every failure becomes a friendly message.
 */
export async function convertFile(file: File, quality: number): Promise<ConversionOutcome> {
  const body = new FormData()
  body.append("quality", String(quality))
  body.append("files", file, file.name)

  let response: Response
  try {
    response = await fetch("/api/convert", { method: "POST", body })
  } catch {
    return { ok: false, message: messageFor("NETWORK_ERROR") }
  }

  const json: unknown = await response.json().catch(() => null)

  if (!response.ok || !json) {
    const code =
      (json as ErrorResponse | null)?.error?.code ??
      (response.status === 413 ? "PAYLOAD_TOO_LARGE" : "SERVER_ERROR")
    return { ok: false, message: messageFor(code) }
  }

  const result = (json as ConvertResponse).results?.[0]
  if (!result) return { ok: false, message: messageFor("SERVER_ERROR") }
  if (!result.ok) return { ok: false, message: messageFor(result.code) }

  const blob = base64ToBlob(result.data, "image/webp")
  return {
    ok: true,
    image: {
      blob,
      url: URL.createObjectURL(blob),
      baseName: result.outputName,
      size: blob.size,
      width: result.width,
      height: result.height,
      frames: result.frames,
    },
  }
}

export function triggerDownload(url: string, filename: string) {
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.rel = "noopener"
  document.body.appendChild(link)
  link.click()
  link.remove()
}
