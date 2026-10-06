import { del, head, list, put } from "@vercel/blob"

import { BLOB_MAX_AGE_MS, BLOB_PREFIX_CONVERTED, MAX_FILE_SIZE } from "@/lib/constants"

/**
 * Temporary storage for images too large for a Vercel Function's 4.5 MB
 * request/response limit. Everything written here is deleted as soon as it
 * has been used, with a scheduled sweep as a safety net.
 */

export function isBlobEnabled(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN)
}

/**
 * Cheap syntactic check that a URL points into Vercel Blob under the given
 * prefix. Ownership is then confirmed by `readBlob` via the Blob API.
 */
export function isOwnBlobUrl(value: unknown, prefix: string): value is string {
  if (typeof value !== "string") return false
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return false
  }
  return (
    url.protocol === "https:" &&
    url.hostname.endsWith(".public.blob.vercel-storage.com") &&
    url.pathname.startsWith(`/${prefix}`) &&
    !url.pathname.includes("..")
  )
}

/**
 * Downloads an uploaded original. `head` goes through the Blob API with our
 * token, so it only succeeds for blobs in our own store — the server never
 * fetches arbitrary URLs (SSRF). Returns null if missing or too large.
 */
export async function readBlob(url: string): Promise<Buffer | null> {
  let meta: Awaited<ReturnType<typeof head>>
  try {
    meta = await head(url)
  } catch {
    return null
  }
  if (meta.size > MAX_FILE_SIZE) return null

  const response = await fetch(meta.url, { cache: "no-store" })
  if (!response.ok) return null
  const data = Buffer.from(await response.arrayBuffer())
  return data.length > MAX_FILE_SIZE ? null : data
}

export async function storeConverted(name: string, data: Buffer): Promise<string> {
  const blob = await put(`${BLOB_PREFIX_CONVERTED}${name}`, data, {
    access: "public",
    addRandomSuffix: true,
    contentType: "image/webp",
    cacheControlMaxAge: 60,
  })
  return blob.url
}

/** Best-effort delete; a failure here must never fail the conversion. */
export async function deleteBlobs(urls: string[]): Promise<void> {
  if (urls.length === 0) return
  try {
    await del(urls)
  } catch (error) {
    console.error("[blob] delete failed:", error instanceof Error ? error.message : error)
  }
}

/** Deletes every blob older than BLOB_MAX_AGE_MS. Returns how many were removed. */
export async function sweepExpiredBlobs(): Promise<number> {
  const cutoff = Date.now() - BLOB_MAX_AGE_MS
  let cursor: string | undefined
  let removed = 0
  do {
    const page = await list({ cursor, limit: 1000 })
    const expired = page.blobs
      .filter((blob) => new Date(blob.uploadedAt).getTime() < cutoff)
      .map((blob) => blob.url)
    if (expired.length > 0) {
      await del(expired)
      removed += expired.length
    }
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)
  return removed
}
