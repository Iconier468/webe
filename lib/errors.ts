import {
  MAX_FILE_SIZE,
  MAX_FILES,
  MAX_FILES_PER_REQUEST,
  QUALITY_MAX,
  QUALITY_MIN,
} from "@/lib/constants"
import { formatBytes } from "@/lib/file-utils"

/**
 * Every error the user can see. The API only ever returns these codes, and
 * the client maps them to friendly copy, so raw server errors never leak.
 */
export const ERROR_MESSAGES = {
  UNSUPPORTED_TYPE: "This file type isn't supported.",
  FILE_TOO_LARGE: `This image is larger than the ${formatBytes(MAX_FILE_SIZE, 0)} limit.`,
  EMPTY_FILE: "This file is empty.",
  DIMENSIONS_TOO_LARGE: "This image's dimensions are too large to convert to WEBP.",
  CONVERSION_FAILED:
    "Couldn't convert this image. The file may be corrupted or unsupported.",
  DUPLICATE_FILE: "This image has already been added.",
  TOO_MANY_FILES: `You can convert up to ${MAX_FILES} images at a time.`,
  TOO_MANY_FILES_IN_REQUEST: `Send at most ${MAX_FILES_PER_REQUEST} images per request.`,
  NO_FILES: "No images were uploaded.",
  INVALID_QUALITY: `Please choose a quality between ${QUALITY_MIN} and ${QUALITY_MAX}.`,
  PAYLOAD_TOO_LARGE: "The upload is too large. Try fewer or smaller images.",
  BAD_REQUEST: "Something was wrong with the upload. Please try again.",
  SERVER_ERROR: "Something went wrong on our side. Please try again.",
  NETWORK_ERROR: "Couldn't reach the server. Check your connection and try again.",
  UPLOAD_FAILED: "Couldn't upload this image. Check your connection and try again.",
} as const

export type ErrorCode = keyof typeof ERROR_MESSAGES

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === "string" && Object.hasOwn(ERROR_MESSAGES, value)
}

export function messageFor(code: unknown): string {
  return isErrorCode(code) ? ERROR_MESSAGES[code] : ERROR_MESSAGES.SERVER_ERROR
}
