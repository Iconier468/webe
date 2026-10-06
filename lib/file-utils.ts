import {
  ALLOWED_EXTENSIONS,
  ALLOWED_MIME_TYPES,
  SUPPORTED_FORMATS,
  type ImageFormat,
} from "@/lib/constants"

/** Isomorphic helpers — safe to import from both client and server code. */

const UNITS = ["B", "KB", "MB", "GB"]

export function formatBytes(bytes: number, fractionDigits = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B"
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length - 1)
  const value = bytes / 1024 ** exponent
  const digits = exponent === 0 || value >= 100 ? 0 : fractionDigits
  return `${value.toFixed(digits)} ${UNITS[exponent]}`
}

/** Percentage saved going from `original` to `converted` (negative = grew). */
export function savingsPercent(original: number, converted: number): number {
  if (original <= 0) return 0
  return ((original - converted) / original) * 100
}

/** Strips any directory components a client may have sent in the name. */
function basename(filename: string): string {
  const parts = filename.split(/[\\/]/)
  return parts[parts.length - 1] ?? ""
}

export function getExtension(filename: string): string {
  const name = basename(filename)
  const dot = name.lastIndexOf(".")
  return dot > 0 ? name.slice(dot).toLowerCase() : ""
}

export function isAllowedExtension(filename: string): boolean {
  return ALLOWED_EXTENSIONS.includes(getExtension(filename))
}

/** Browsers sometimes report an empty MIME type (e.g. AVIF on older systems). */
export function isAllowedMimeType(mimeType: string): boolean {
  return mimeType === "" || ALLOWED_MIME_TYPES.includes(mimeType.toLowerCase())
}

export function formatFromExtension(filename: string): ImageFormat | null {
  const ext = getExtension(filename)
  return SUPPORTED_FORMATS.find((f) => f.extensions.includes(ext))?.format ?? null
}

export function formatLabel(format: ImageFormat | null): string {
  return SUPPORTED_FORMATS.find((f) => f.format === format)?.label ?? "Image"
}

const WINDOWS_RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)$/i
const MAX_BASENAME_LENGTH = 120

/**
 * Produces a safe file name stem from an untrusted file name: no paths,
 * no control or reserved characters, no leading dots, bounded length.
 */
export function sanitizeBaseName(filename: string): string {
  let name = basename(filename).normalize("NFKC")
  const dot = name.lastIndexOf(".")
  if (dot > 0) name = name.slice(0, dot)

  name = name
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^[\s.-]+|[\s.-]+$/g, "")
    .slice(0, MAX_BASENAME_LENGTH)
    .trim()

  if (!name) return "image"
  if (WINDOWS_RESERVED.test(name)) return `${name}_`
  return name
}

export function toWebpName(filename: string): string {
  return `${sanitizeBaseName(filename)}.webp`
}

/**
 * Returns `name` unchanged unless it is already taken, in which case a
 * numeric suffix is added (`photo.webp` → `photo-2.webp`). Comparison is
 * case-insensitive because most desktop file systems are.
 */
export function uniqueName(name: string, taken: Set<string>): string {
  const dot = name.lastIndexOf(".")
  const stem = dot > 0 ? name.slice(0, dot) : name
  const ext = dot > 0 ? name.slice(dot) : ""

  let candidate = name
  for (let n = 2; taken.has(candidate.toLowerCase()); n++) {
    candidate = `${stem}-${n}${ext}`
  }
  taken.add(candidate.toLowerCase())
  return candidate
}
