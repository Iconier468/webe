import type { ConvertResponse, ErrorResponse, FileResult } from "@/lib/api-types"
import {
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

function parseQuality(value: FormDataEntryValue | null): number | null {
  if (typeof value !== "string" || !/^\d{1,3}$/.test(value.trim())) return null
  const quality = Number(value)
  return quality >= QUALITY_MIN && quality <= QUALITY_MAX ? quality : null
}

function fail(originalName: string, code: ErrorCode): FileResult {
  return { ok: false, originalName, code, message: ERROR_MESSAGES[code] }
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? ""
  if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
    return errorResponse("BAD_REQUEST", 400)
  }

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

        try {
          const input = Buffer.from(await file.arrayBuffer())
          const output = await convertToWebp(input, quality)
          return {
            ok: true,
            originalName,
            outputName: outputNames[index],
            originalSize: file.size,
            outputSize: output.data.length,
            width: output.width,
            height: output.height,
            sourceFormat: output.sourceFormat,
            frames: output.frames,
            data: output.data.toString("base64"),
          }
        } catch (error) {
          if (error instanceof ConversionError) return fail(originalName, error.code)
          console.error("[convert] unexpected error:", error)
          return fail(originalName, "CONVERSION_FAILED")
        }
      })
    )

    const body: ConvertResponse = { quality, results }
    return Response.json(body, { headers: NO_STORE })
  } catch (error) {
    console.error("[convert] request failed:", error)
    return errorResponse("SERVER_ERROR", 500)
  }
}
