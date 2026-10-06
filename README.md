# WEBP Converter

Convert JPG, PNG, AVIF, BMP, TIFF and GIF images to WEBP in the browser. Images are converted server-side with Sharp and are never stored.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui (Radix) · Lucide · Sharp · JSZip

## Running it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

Set `NEXT_PUBLIC_SITE_URL` in production so Open Graph URLs are absolute.

## How it works

- **`POST /api/convert`** takes `multipart/form-data` with a `quality` field (50–100) and up to 20 `files` (`MAX_FILES_PER_REQUEST`). The UI accepts up to 100 images per batch (`MAX_FILES`). It returns JSON with one result per file. A file that fails conversion gets its own error code and does not fail the rest of the batch.
- The client sends **one request per image** (3 at a time) to get real per-image progress. It assembles the ZIP in the browser, and JSZip is only loaded when it's needed.
- Conversion happens **entirely in memory**. Nothing is written to disk and no temporary files are created.

## Security

- The file type is detected from **magic bytes**. File name, MIME type and extension are only used for a quick first check. SVG and anything else not on the allowlist is rejected before it reaches Sharp.
- Request size is checked from `Content-Length` before the body is read. Decoded images are capped at `MAX_INPUT_PIXELS`, and only `SERVER_CONCURRENCY` decodes run at the same time.
- Output filenames are sanitised: no path components, no control or reserved characters, and Windows reserved names are handled. A suffix is added only on a real name collision (`photo.webp`, `photo-2.webp`).
- Users only see error codes mapped to friendly messages. Raw errors are logged on the server.

## Notes

- Sharp's bundled libvips can't read **BMP**, so [`lib/bmp-decoder.ts`](lib/bmp-decoder.ts) decodes it to raw RGBA. It covers 1/2/4/8-bit palettes, RLE4/RLE8, 16/24/32-bit, bitfields, and top-down and bottom-up row order.
- **Animated GIFs** stay animated. **EXIF orientation** is applied to the pixels, because WEBP output doesn't carry the EXIF tag.
- All limits (file count, file size, quality range, concurrency) are in [`lib/constants.ts`](lib/constants.ts).
