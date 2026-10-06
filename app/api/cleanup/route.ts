import { deleteBlobs, isBlobEnabled, isOwnBlobUrl } from "@/lib/blob-storage"
import { BLOB_PREFIX_CONVERTED } from "@/lib/constants"

/** Deletes a converted image from Vercel Blob once the browser has downloaded it. */
export async function POST(request: Request) {
  if (!isBlobEnabled()) return new Response(null, { status: 204 })

  let url: unknown
  try {
    url = ((await request.json()) as { url?: unknown }).url
  } catch {
    return new Response(null, { status: 400 })
  }
  if (!isOwnBlobUrl(url, BLOB_PREFIX_CONVERTED)) return new Response(null, { status: 400 })

  await deleteBlobs([url])
  return new Response(null, { status: 204 })
}
