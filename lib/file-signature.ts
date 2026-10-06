import type { ImageFormat } from "@/lib/constants"

/** Number of leading bytes needed to identify every supported format. */
export const SIGNATURE_BYTES = 64

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length))
}

function isAvif(bytes: Uint8Array): boolean {
  if (ascii(bytes, 4, 4) !== "ftyp") return false
  const boxSize = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0
  const end = Math.min(boxSize || bytes.length, bytes.length)
  const brands = ["avif", "avis"]
  if (brands.includes(ascii(bytes, 8, 4))) return true
  // Compatible brands follow the major brand and minor version.
  for (let offset = 16; offset + 4 <= end; offset += 4) {
    if (brands.includes(ascii(bytes, offset, 4))) return true
  }
  return false
}

/**
 * Identifies an image by its magic bytes. File names and MIME types are
 * supplied by the client and can't be trusted; the content can.
 */
export function detectImageFormat(bytes: Uint8Array): ImageFormat | null {
  if (bytes.length < 16) return null

  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg"

  if (
    bytes[0] === 0x89 &&
    ascii(bytes, 1, 3) === "PNG" &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png"
  }

  const gif = ascii(bytes, 0, 6)
  if (gif === "GIF87a" || gif === "GIF89a") return "gif"

  if (
    (bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a && bytes[3] === 0x00) ||
    (bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a)
  ) {
    return "tiff"
  }

  if (bytes[0] === 0x42 && bytes[1] === 0x4d && bytes.length >= 18) {
    // "BM" followed by a known DIB header size.
    const dibSize = bytes[14] | (bytes[15] << 8) | (bytes[16] << 16) | (bytes[17] << 24)
    if ([12, 40, 52, 56, 64, 108, 124].includes(dibSize)) return "bmp"
  }

  if (isAvif(bytes)) return "avif"

  return null
}
