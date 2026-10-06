import { after } from "next/server"

import type { ConvertResponse, ErrorResponse, FileResult } from "@/lib/api-types"
import {
  deleteBlobs,
  isBlobEnabled,
  isOwnBlobUrl,
  readBlob,
  storeConverted,
} from "@/lib/blob-storage"
import {
  BLOB_PREFIX_UPLOADS,
  INLINE_RESPONSE_LIMIT,
  MAX_FILE_SIZE,
  MAX_FILES_PER_REQUEST,
  MAX_REQUEST_SIZE,
  QUALITY_MAX,
  QUALITY_MIN,
} from "@/lib/constants"
import { ERROR_MESSAGES, type ErrorCode } from "@/lib/errors"
import { isAllowedExtension, toWebpName, uniqueName } from "@/lib/file-utils"
import { ConversionError, convertToWebp } from "@/lib/image-converter"

export const maxDuration = 60

const NO_STORE = { "Cache-Control": "no-store" }

function errorResponse(code: ErrorCode, status: number) {
  const body: ErrorResponse = { error: { code, message: ERROR_MESSAGES[code] } }
  return Response.json(body, { status, headers: NO_STORE })
}

function parseQuality(value: unknown): number | null {
  const text = typeof value === "number" ? String(value) : value
  if (typeof text !== "string" || !/^\d{1,3}$/.test(text.trim())) return null
  const quality = Number(text)
  return quality >= QUALITY_MIN && quality <= QUALITY_MAX ? quality : null
}

function fail(originalName: string, code: ErrorCode): FileResult {
  return { ok: false, originalName, code, message: ERROR_MESSAGES[code] }
}

/**
 * Converts one image and packages the result. Large results go back through
 * Vercel Blob, since a Vercel Function can't return more than 4.5 MB.
 */
async function convertOne(
  input: Buffer,
  originalName: string,
  outputName: string,
  quality: number
): Promise<FileResult> {
  try {
    const output = await convertToWebp(input, quality)
    const result = {
      ok: true as const,
      originalName,
      outputName,
      originalSize: input.length,
      outputSize: output.data.length,
      width: output.width,
      height: output.height,
      sourceFormat: output.sourceFormat,
      frames: output.frames,
    }
    if (output.data.length > INLINE_RESPONSE_LIMIT && isBlobEnabled()) {
      return { ...result, url: await storeConverted(outputName, output.data) }
    }
    return { ...result, data: output.data.toString("base64") }
  } catch (error) {
    if (error instanceof ConversionError) return fail(originalName, error.code)
    console.error("[convert] unexpected error:", error)
    return fail(originalName, "CONVERSION_FAILED")
  }
}

function respond(quality: number, results: FileResult[]) {
  const body: ConvertResponse = { quality, results }
  return Response.json(body, { headers: NO_STORE })
}

/** Converts an image the browser already uploaded to Vercel Blob. */
async function handleBlobRequest(request: Request) {
  if (!isBlobEnabled()) return errorResponse("BAD_REQUEST", 400)

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return errorResponse("BAD_REQUEST", 400)
  }

  const quality = parseQuality(body.quality)
  if (quality === null) return errorResponse("INVALID_QUALITY", 400)
  if (!isOwnBlobUrl(body.url, BLOB_PREFIX_UPLOADS)) return errorResponse("BAD_REQUEST", 400)

  const url = body.url
  const originalName = (typeof body.name === "string" ? body.name : "image").slice(0, 255)

  try {
    if (!isAllowedExtension(originalName)) return respond(quality, [fail(originalName, "UNSUPPORTED_TYPE")])

    const input = await readBlob(url)
    // Missing (or, despite the upload token's cap, oversized) upload.
    if (!input) return respond(quality, [fail(originalName, "UPLOAD_FAILED")])
    if (input.length === 0) return respond(quality, [fail(originalName, "EMPTY_FILE")])

    const result = await convertOne(input, originalName, toWebpName(originalName), quality)
    return respond(quality, [result])
  } catch (error) {
    console.error("[convert] blob request failed:", error)
    return errorResponse("SERVER_ERROR", 500)
  } finally {
    // The original is never kept, whatever happened above. Deleting after the
    // response is sent keeps it off the user's wait time.
    after(() => deleteBlobs([url]))
  }
}

export async function POST(request: Request) {
  const contentType = (request.headers.get("content-type") ?? "").toLowerCase()
  if (contentType.startsWith("application/json")) return handleBlobRequest(request)
  if (!contentType.startsWith("multipart/form-data")) return errorResponse("BAD_REQUEST", 400)

  // Reject oversized bodies before buffering them into memory.
  const contentLength = Number(request.headers.get("content-length"))
  if (!contentLength) return errorResponse("BAD_REQUEST", 411)
  if (contentLength > MAX_REQUEST_SIZE) return errorResponse("PAYLOAD_TOO_LARGE", 413)

  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return errorResponse("BAD_REQUEST", 400)
  }

  const quality = parseQuality(form.get("quality"))
  if (quality === null) return errorResponse("INVALID_QUALITY", 400)

  const entries = form.getAll("files")
  if (entries.some((entry) => typeof entry === "string")) {
    return errorResponse("BAD_REQUEST", 400)
  }
  const files = entries as File[]
  if (files.length === 0) return errorResponse("NO_FILES", 400)
  if (files.length > MAX_FILES_PER_REQUEST) return errorResponse("TOO_MANY_FILES_IN_REQUEST", 400)

  const takenNames = new Set<string>()
  const outputNames = files.map((file) => uniqueName(toWebpName(file.name), takenNames))

  try {
    const results = await Promise.all(
      files.map(async (file, index): Promise<FileResult> => {
        const originalName = file.name.slice(0, 255)
        if (file.size === 0) return fail(originalName, "EMPTY_FILE")
        if (file.size > MAX_FILE_SIZE) return fail(originalName, "FILE_TOO_LARGE")
        if (!isAllowedExtension(file.name)) return fail(originalName, "UNSUPPORTED_TYPE")

        const input = Buffer.from(await file.arrayBuffer())
        return convertOne(input, originalName, outputNames[index], quality)
      })
    )
    return respond(quality, results)
  } catch (error) {
    console.error("[convert] request failed:", error)
    return errorResponse("SERVER_ERROR", 500)
  }
}
