/**
 * Minimal, dependency-free BMP decoder.
 *
 * Sharp's bundled libvips has no BMP loader, so BMP files are decoded here to
 * raw RGBA pixels and handed to Sharp as raw input. Supports the variants
 * found in practice: 1/2/4/8-bit palettes, RLE4/RLE8, 16/24/32-bit, and
 * BITFIELDS / ALPHABITFIELDS masks, in both bottom-up and top-down order.
 */

export class BmpDecodeError extends Error {
  constructor(
    message: string,
    readonly tooLarge = false
  ) {
    super(message)
    this.name = "BmpDecodeError"
  }
}

export interface DecodedBitmap {
  data: Buffer
  width: number
  height: number
}

const BI_RGB = 0
const BI_RLE8 = 1
const BI_RLE4 = 2
const BI_BITFIELDS = 3
const BI_ALPHABITFIELDS = 6

interface Channel {
  mask: number
  shift: number
  max: number
}

function channel(mask: number): Channel {
  mask >>>= 0
  if (mask === 0) return { mask: 0, shift: 0, max: 0 }
  let shift = 0
  while (shift < 32 && ((mask >>> shift) & 1) === 0) shift++
  let bits = 0
  while (shift + bits < 32 && ((mask >>> (shift + bits)) & 1) === 1) bits++
  return { mask, shift, max: 2 ** bits - 1 }
}

function extract(value: number, c: Channel): number {
  if (c.max === 0) return 0
  const raw = (value & c.mask) >>> c.shift
  return c.max === 255 ? raw : Math.round((raw * 255) / c.max)
}

export function decodeBmp(buf: Buffer, maxPixels: number): DecodedBitmap {
  if (buf.length < 26 || buf.readUInt16LE(0) !== 0x4d42) {
    throw new BmpDecodeError("Not a BMP file")
  }

  const pixelOffset = buf.readUInt32LE(10)
  const headerSize = buf.readUInt32LE(14)

  let width: number
  let height: number
  let bpp: number
  let compression = BI_RGB
  let colorsUsed = 0
  let topDown = false

  if (headerSize === 12) {
    width = buf.readUInt16LE(18)
    height = buf.readUInt16LE(20)
    bpp = buf.readUInt16LE(24)
  } else if (headerSize >= 40 && buf.length >= 14 + 40) {
    width = buf.readInt32LE(18)
    const rawHeight = buf.readInt32LE(22)
    topDown = rawHeight < 0
    height = Math.abs(rawHeight)
    bpp = buf.readUInt16LE(28)
    compression = buf.readUInt32LE(30)
    colorsUsed = buf.readUInt32LE(46)
  } else {
    throw new BmpDecodeError("Unsupported BMP header")
  }

  if (width <= 0 || height <= 0) throw new BmpDecodeError("Invalid dimensions")
  if (width * height > maxPixels) throw new BmpDecodeError("Image too large", true)
  if (pixelOffset >= buf.length) throw new BmpDecodeError("Missing pixel data")

  // Colour masks for 16/32-bit images.
  let red: Channel
  let green: Channel
  let blue: Channel
  let alpha: Channel = channel(0)
  const hasMasks = compression === BI_BITFIELDS || compression === BI_ALPHABITFIELDS
  if (hasMasks) {
    if (bpp !== 16 && bpp !== 32) throw new BmpDecodeError("Invalid bitfields")
    red = channel(buf.readUInt32LE(54))
    green = channel(buf.readUInt32LE(58))
    blue = channel(buf.readUInt32LE(62))
    if (compression === BI_ALPHABITFIELDS || headerSize >= 56) {
      alpha = channel(buf.readUInt32LE(66))
    }
  } else if (bpp === 16) {
    red = channel(0x7c00)
    green = channel(0x03e0)
    blue = channel(0x001f)
  } else {
    red = channel(0xff0000)
    green = channel(0x00ff00)
    blue = channel(0x0000ff)
  }

  // Palette for indexed images.
  let palette: Uint8Array | null = null
  if (bpp <= 8) {
    if (![1, 2, 4, 8].includes(bpp)) throw new BmpDecodeError("Invalid bit depth")
    const entrySize = headerSize === 12 ? 3 : 4
    const extra = headerSize === 40 && hasMasks ? (compression === BI_ALPHABITFIELDS ? 16 : 12) : 0
    const paletteOffset = 14 + headerSize + extra
    const count = Math.min(colorsUsed || 1 << bpp, 256)
    palette = new Uint8Array(256 * 3)
    for (let i = 0; i < count; i++) {
      const at = paletteOffset + i * entrySize
      if (at + 3 > buf.length) break
      palette[i * 3] = buf[at + 2]
      palette[i * 3 + 1] = buf[at + 1]
      palette[i * 3 + 2] = buf[at]
    }
  } else if (![16, 24, 32].includes(bpp)) {
    throw new BmpDecodeError("Unsupported bit depth")
  }

  const out = Buffer.alloc(width * height * 4)

  const writeIndexed = (indices: Uint8Array) => {
    for (let i = 0, o = 0; i < indices.length; i++, o += 4) {
      const p = indices[i] * 3
      out[o] = palette![p]
      out[o + 1] = palette![p + 1]
      out[o + 2] = palette![p + 2]
      out[o + 3] = 255
    }
  }

  if (compression === BI_RLE8 || compression === BI_RLE4) {
    if ((compression === BI_RLE8 && bpp !== 8) || (compression === BI_RLE4 && bpp !== 4)) {
      throw new BmpDecodeError("Invalid RLE bit depth")
    }
    writeIndexed(decodeRle(buf, pixelOffset, width, height, compression === BI_RLE4))
    return { data: out, width, height }
  }

  if (compression !== BI_RGB && !hasMasks) {
    throw new BmpDecodeError("Unsupported compression")
  }

  const rowSize = Math.floor((bpp * width + 31) / 32) * 4
  const lastRowBytes = Math.ceil((bpp * width) / 8)
  if (pixelOffset + rowSize * (height - 1) + lastRowBytes > buf.length) {
    throw new BmpDecodeError("Truncated pixel data")
  }

  // 32-bit BI_RGB files often store garbage or zeros in the 4th byte; only
  // treat it as alpha when it's actually used.
  const implicitAlpha = bpp === 32 && !hasMasks
  let anyAlpha = false

  for (let y = 0; y < height; y++) {
    const srcRow = topDown ? y : height - 1 - y
    const rowStart = pixelOffset + srcRow * rowSize
    let o = y * width * 4

    if (bpp <= 8) {
      const perByte = 8 / bpp
      const valueMask = (1 << bpp) - 1
      for (let x = 0; x < width; x++, o += 4) {
        const byte = buf[rowStart + Math.floor(x / perByte)]
        const shift = 8 - bpp * ((x % perByte) + 1)
        const p = ((byte >> shift) & valueMask) * 3
        out[o] = palette![p]
        out[o + 1] = palette![p + 1]
        out[o + 2] = palette![p + 2]
        out[o + 3] = 255
      }
    } else if (bpp === 24) {
      for (let x = 0, i = rowStart; x < width; x++, i += 3, o += 4) {
        out[o] = buf[i + 2]
        out[o + 1] = buf[i + 1]
        out[o + 2] = buf[i]
        out[o + 3] = 255
      }
    } else if (implicitAlpha) {
      for (let x = 0, i = rowStart; x < width; x++, i += 4, o += 4) {
        out[o] = buf[i + 2]
        out[o + 1] = buf[i + 1]
        out[o + 2] = buf[i]
        out[o + 3] = buf[i + 3]
        if (buf[i + 3] !== 0) anyAlpha = true
      }
    } else {
      const step = bpp / 8
      for (let x = 0, i = rowStart; x < width; x++, i += step, o += 4) {
        const v = bpp === 16 ? buf.readUInt16LE(i) : buf.readUInt32LE(i)
        out[o] = extract(v, red)
        out[o + 1] = extract(v, green)
        out[o + 2] = extract(v, blue)
        out[o + 3] = alpha.max ? extract(v, alpha) : 255
      }
    }
  }

  if (implicitAlpha && !anyAlpha) {
    for (let o = 3; o < out.length; o += 4) out[o] = 255
  }

  return { data: out, width, height }
}

/** Decodes RLE4/RLE8 data into one palette index per pixel (top-down). */
function decodeRle(
  buf: Buffer,
  offset: number,
  width: number,
  height: number,
  isRle4: boolean
): Uint8Array {
  const indices = new Uint8Array(width * height)
  let x = 0
  let y = 0 // counted from the bottom row
  let p = offset

  const put = (value: number) => {
    if (x < width && y < height) indices[(height - 1 - y) * width + x] = value
    x++
  }

  while (p + 1 < buf.length && y < height) {
    const count = buf[p++]
    const value = buf[p++]

    if (count > 0) {
      for (let i = 0; i < count; i++) {
        put(isRle4 ? (i % 2 === 0 ? value >> 4 : value & 0x0f) : value)
      }
      continue
    }

    if (value === 0) {
      x = 0
      y++
    } else if (value === 1) {
      break
    } else if (value === 2) {
      if (p + 1 >= buf.length) break
      x += buf[p++]
      y += buf[p++]
    } else {
      const bytes = isRle4 ? Math.ceil(value / 2) : value
      if (p + bytes > buf.length) throw new BmpDecodeError("Truncated RLE data")
      for (let i = 0; i < value; i++) {
        if (isRle4) {
          const byte = buf[p + (i >> 1)]
          put(i % 2 === 0 ? byte >> 4 : byte & 0x0f)
        } else {
          put(buf[p + i])
        }
      }
      p += bytes + (bytes % 2)
    }
  }

  return indices
}
