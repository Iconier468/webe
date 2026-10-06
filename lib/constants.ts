/**
 * Central configuration. Shared by the client and the API route, so limits
 * only ever need to be changed here.
 */

export const APP_NAME = "Webe"
export const COPYRIGHT_YEAR = 2026

/** Maximum number of images per batch. */
export const MAX_FILES = 100

/**
 * Maximum number of files in a single API request. The UI sends one image per
 * request, so this only bounds direct API use — and the memory one request
 * can buffer. Keep it well below MAX_FILES.
 */
export const MAX_FILES_PER_REQUEST = 20

/** Maximum size of a single image, in bytes. */
export const MAX_FILE_SIZE = 20 * 1024 * 1024

/** Hard cap for a single request body (all files plus multipart overhead). */
export const MAX_REQUEST_SIZE = MAX_FILES_PER_REQUEST * MAX_FILE_SIZE + 1024 * 1024

/**
 * Vercel Functions reject request and response bodies over 4.5 MB. Files
 * larger than this are uploaded to Vercel Blob instead of posted directly
 * (when a Blob store is connected).
 */
export const DIRECT_UPLOAD_LIMIT = 4 * 1024 * 1024

/**
 * Converted images larger than this are handed back through Vercel Blob
 * rather than inline, since base64 inflates them by a third.
 */
export const INLINE_RESPONSE_LIMIT = 3 * 1024 * 1024

export const BLOB_PREFIX_UPLOADS = "uploads/"
export const BLOB_PREFIX_CONVERTED = "converted/"

/** Leftover blobs older than this are removed by the scheduled cleanup. */
export const BLOB_MAX_AGE_MS = 60 * 60 * 1000

/** Largest decoded image we accept, in pixels (protects server memory). */
export const MAX_INPUT_PIXELS = 100_000_000

/** WEBP cannot encode images larger than this in either dimension. */
export const MAX_WEBP_DIMENSION = 16383

/**
 * libwebp encoder effort (0–6). 2 is about twice as fast as Sharp's default
 * of 4 on large photos, for files roughly 1% larger.
 */
export const WEBP_EFFORT = 2

export const QUALITY_MIN = 50
export const QUALITY_MAX = 100
export const DEFAULT_QUALITY = 85

/** Number of conversion requests the browser keeps in flight at once. */
export const CLIENT_CONCURRENCY = 3

/** Number of images the server converts at the same time. */
export const SERVER_CONCURRENCY = 3

export const ZIP_FILENAME = "webp-converted-images.zip"

export type ImageFormat = "jpeg" | "png" | "avif" | "bmp" | "tiff" | "gif"

export interface FormatInfo {
  format: ImageFormat
  label: string
  description: string
  extensions: string[]
  mimeTypes: string[]
}

export const SUPPORTED_FORMATS: FormatInfo[] = [
  {
    format: "jpeg",
    label: "JPG",
    description: "Photos from cameras and phones",
    extensions: [".jpg", ".jpeg", ".jfif"],
    mimeTypes: ["image/jpeg", "image/pjpeg"],
  },
  {
    format: "png",
    label: "PNG",
    description: "Graphics and screenshots, transparency kept",
    extensions: [".png"],
    mimeTypes: ["image/png"],
  },
  {
    format: "avif",
    label: "AVIF",
    description: "Modern AV1-based images",
    extensions: [".avif"],
    mimeTypes: ["image/avif"],
  },
  {
    format: "bmp",
    label: "BMP",
    description: "Uncompressed Windows bitmaps",
    extensions: [".bmp", ".dib"],
    mimeTypes: ["image/bmp", "image/x-bmp", "image/x-ms-bmp"],
  },
  {
    format: "tiff",
    label: "TIFF",
    description: "Print and scanner output",
    extensions: [".tif", ".tiff"],
    mimeTypes: ["image/tiff", "image/tiff-fx"],
  },
  {
    format: "gif",
    label: "GIF",
    description: "Animations stay animated",
    extensions: [".gif"],
    mimeTypes: ["image/gif"],
  },
]

export const ALLOWED_EXTENSIONS = SUPPORTED_FORMATS.flatMap((f) => f.extensions)
export const ALLOWED_MIME_TYPES = SUPPORTED_FORMATS.flatMap((f) => f.mimeTypes)

/** Value for the file input's `accept` attribute. */
export const ACCEPT_ATTRIBUTE = [...ALLOWED_EXTENSIONS, ...ALLOWED_MIME_TYPES].join(",")

export const FORMAT_LIST_LABEL = SUPPORTED_FORMATS.map((f) => f.label).join(" · ")
