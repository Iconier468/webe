import { handleUpload, type HandleUploadBody } from "@vercel/blob/client"

import { isBlobEnabled } from "@/lib/blob-storage"
import { ALLOWED_MIME_TYPES, BLOB_PREFIX_UPLOADS, MAX_FILE_SIZE } from "@/lib/constants"
import { isAllowedExtension } from "@/lib/file-utils"

/**
 * Issues short-lived tokens so the browser can upload large images straight
 * to Vercel Blob, bypassing the 4.5 MB Vercel Function body limit. Responds
 * 503 when no Blob store is connected, and the client then posts directly.
 */
export async function POST(request: Request) {
  if (!isBlobEnabled()) {
    return Response.json({ error: "Blob storage is not configured" }, { status: 503 })
  }

  let body: HandleUploadBody
  try {
    body = (await request.json()) as HandleUploadBody
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 })
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(BLOB_PREFIX_UPLOADS) || !isAllowedExtension(pathname)) {
          throw new Error("Invalid upload path")
        }
        return {
          // Some browsers report no type (e.g. AVIF); the content is
          // sniffed server-side before conversion either way.
          allowedContentTypes: [...ALLOWED_MIME_TYPES, "application/octet-stream"],
          maximumSizeInBytes: MAX_FILE_SIZE,
          addRandomSuffix: true,
          validUntil: Date.now() + 10 * 60 * 1000,
        }
      },
    })
    return Response.json(result)
  } catch (error) {
    console.error("[upload] token request refused:", error instanceof Error ? error.message : error)
    return Response.json({ error: "Upload not allowed" }, { status: 400 })
  }
}
