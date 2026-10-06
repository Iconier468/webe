import type { ImageFormat } from "@/lib/constants"
import type { ErrorCode } from "@/lib/errors"

/** Shape of `POST /api/convert` responses, shared by server and client. */

export interface ConvertedFile {
  ok: true
  originalName: string
  /** Sanitised `<name>.webp`, de-duplicated within the request. */
  outputName: string
  originalSize: number
  outputSize: number
  width: number
  height: number
  sourceFormat: ImageFormat
  frames: number
  /** Base64-encoded WEBP bytes, for small results. */
  data?: string
  /**
   * Temporary Vercel Blob URL, for results too large to return inline. The
   * client downloads it and then asks `/api/cleanup` to delete it.
   */
  url?: string
}

/** JSON body for converting an image previously uploaded to Vercel Blob. */
export interface BlobConvertRequest {
  quality: number
  url: string
  name: string
}

export interface FailedFile {
  ok: false
  originalName: string
  code: ErrorCode
  message: string
}

export type FileResult = ConvertedFile | FailedFile

export interface ConvertResponse {
  quality: number
  results: FileResult[]
}

export interface ErrorResponse {
  error: { code: ErrorCode; message: string }
}
