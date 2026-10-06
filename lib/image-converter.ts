import sharp, { type Sharp } from "sharp"

import { BmpDecodeError, decodeBmp } from "@/lib/bmp-decoder"
import {
  MAX_INPUT_PIXELS,
  MAX_WEBP_DIMENSION,
  SERVER_CONCURRENCY,
  WEBP_EFFORT,
  type ImageFormat,
} from "@/lib/constants"
import type { ErrorCode } from "@/lib/errors"
import { detectImageFormat } from "@/lib/file-signature"

// Don't keep decoded images in libvips' operation cache between requests.
sharp.cache(false)

export class ConversionError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code)
    this.name = "ConversionError"
  }
}

/** Caps how many images are decoded at once, bounding peak memory. */
class Limiter {
  private active = 0
  private waiting: Array<() => void> = []

  constructor(private readonly limit: number) {}

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.active >= this.limit) {
      // The releasing task hands its slot over directly, so `active` is unchanged.
      await new Promise<void>((resolve) => this.waiting.push(resolve))
    } else {
      this.active++
    }
    try {
      return await task()
    } finally {
      const next = this.waiting.shift()
      if (next) next()
      else this.active--
    }
  }
}

const limiter = new Limiter(SERVER_CONCURRENCY)

export interface WebpOutput {
  data: Buffer
  width: number
  height: number
  sourceFormat: ImageFormat
  frames: number
}

function createPipeline(input: Buffer, format: ImageFormat): Sharp {
  if (format === "bmp") {
    try {
      const bmp = decodeBmp(input, MAX_INPUT_PIXELS)
      return sharp(bmp.data, {
        raw: { width: bmp.width, height: bmp.height, channels: 4 },
        limitInputPixels: MAX_INPUT_PIXELS,
      })
    } catch (error) {
      throw new ConversionError(
        error instanceof BmpDecodeError && error.tooLarge
          ? "DIMENSIONS_TOO_LARGE"
          : "CONVERSION_FAILED"
      )
    }
  }

  const animated = format === "gif"
  const image = sharp(input, {
    animated,
    limitInputPixels: MAX_INPUT_PIXELS,
    // Tolerate minor warnings (common in camera JPEGs), fail on real errors.
    failOn: "error",
  })
  // Apply EXIF orientation, since WEBP output doesn't carry the EXIF tag.
  return animated ? image : image.autoOrient()
}

/**
 * Converts one image to WEBP entirely in memory — nothing is written to disk,
 * so there are no temporary files to clean up. Dimensions are preserved.
 */
export async function convertToWebp(input: Buffer, quality: number): Promise<WebpOutput> {
  // Trust only the file's actual bytes. Anything else (including SVG, which
  // Sharp could otherwise load) is rejected before it reaches the decoder.
  const sourceFormat = detectImageFormat(input)
  if (!sourceFormat) throw new ConversionError("UNSUPPORTED_TYPE")

  return limiter.run(async () => {
    try {
      const image = createPipeline(input, sourceFormat)
      const meta = await image.metadata()
      const frameHeight = meta.pageHeight ?? meta.height ?? 0
      if (
        !meta.width ||
        !frameHeight ||
        meta.width > MAX_WEBP_DIMENSION ||
        frameHeight > MAX_WEBP_DIMENSION
      ) {
        throw new ConversionError(
          meta.width && frameHeight ? "DIMENSIONS_TOO_LARGE" : "CONVERSION_FAILED"
        )
      }

      const { data, info } = await image
        .webp({ quality, effort: WEBP_EFFORT })
        .toBuffer({ resolveWithObject: true })

      return {
        data,
        width: info.width,
        height: info.pageHeight ?? info.height,
        sourceFormat,
        frames: info.pages ?? 1,
      }
    } catch (error) {
      if (error instanceof ConversionError) throw error
      const message = error instanceof Error ? error.message : String(error)
      if (/pixel limit|too large/i.test(message)) {
        throw new ConversionError("DIMENSIONS_TOO_LARGE")
      }
      // Log for operators without echoing anything to the user.
      console.error("[convert] sharp failed:", message)
      throw new ConversionError("CONVERSION_FAILED")
    }
  })
}
