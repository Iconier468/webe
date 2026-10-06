import type { ConvertResponse, ErrorResponse } from "@/lib/api-types"
import { BLOB_PREFIX_UPLOADS, DIRECT_UPLOAD_LIMIT } from "@/lib/constants"
import { messageFor } from "@/lib/errors"
import { getExtension, sanitizeBaseName } from "@/lib/file-utils"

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

const failure = (code: Parameters<typeof messageFor>[0]): ConversionOutcome => ({
  ok: false,
  message: messageFor(code),
})

function base64ToBlob(base64: string, type: string): Blob {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type })
}

/**
 * Whether the server has a Vercel Blob store for large uploads. Asked once
 * per page load: `/api/upload` answers 503 when Blob isn't configured (e.g.
 * local development, where there's no body size limit to work around).
 */
let blobSupport: Promise<boolean> | null = null
function blobUploadsAvailable(): Promise<boolean> {
  blobSupport ??= fetch("/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{}",
  })
    .then((response) => response.status !== 503 && response.status !== 404)
    .catch(() => false)
  return blobSupport
}

/** Uploads straight from the browser to Vercel Blob and returns the blob URL. */
async function uploadToBlob(file: File): Promise<string> {
  const { upload } = await import("@vercel/blob/client")
  const ext = getExtension(file.name)
  const blob = await upload(`${BLOB_PREFIX_UPLOADS}${sanitizeBaseName(file.name)}${ext}`, file, {
    access: "public",
    handleUploadUrl: "/api/upload",
    contentType: file.type || "application/octet-stream",
  })
  return blob.url
}

/** Fetches a large result from temporary storage, then has it deleted. */
async function downloadFromBlob(url: string): Promise<Blob | null> {
  try {
    const response = await fetch(url, { cache: "no-store" })
    return response.ok ? await response.blob() : null
  } catch {
    return null
  } finally {
    void fetch("/api/cleanup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
      keepalive: true,
    }).catch(() => {})
  }
}

/**
 * Converts a single file. One request per file gives real per-image progress
 * and keeps one bad image from affecting others. Files over 4 MB go via Vercel
 * Blob when available, because Vercel Functions cap request bodies at 4.5 MB.
 * Never throws: every failure becomes a friendly message.
 */
export async function convertFile(file: File, quality: number): Promise<ConversionOutcome> {
  let request: RequestInit

  if (file.size > DIRECT_UPLOAD_LIMIT && (await blobUploadsAvailable())) {
    let url: string
    try {
      url = await uploadToBlob(file)
    } catch {
      return failure("UPLOAD_FAILED")
    }
    request = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quality, url, name: file.name }),
    }
  } else {
    const body = new FormData()
    body.append("quality", String(quality))
    body.append("files", file, file.name)
    request = { method: "POST", body }
  }

  let response: Response
  try {
    response = await fetch("/api/convert", request)
  } catch {
    return failure("NETWORK_ERROR")
  }

  const json: unknown = await response.json().catch(() => null)

  if (!response.ok || !json) {
    const code =
      (json as ErrorResponse | null)?.error?.code ??
      (response.status === 413 ? "PAYLOAD_TOO_LARGE" : "SERVER_ERROR")
    return failure(code)
  }

  const result = (json as ConvertResponse).results?.[0]
  if (!result) return failure("SERVER_ERROR")
  if (!result.ok) return failure(result.code)

  let blob: Blob | null = null
  if (result.data) blob = base64ToBlob(result.data, "image/webp")
  else if (result.url) blob = await downloadFromBlob(result.url)
  if (!blob) return failure("NETWORK_ERROR")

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
