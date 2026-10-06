# Webe

Convert JPG, PNG, AVIF, BMP, TIFF and GIF images to WEBP in the browser. Images are converted server-side with Sharp and are never kept.

**Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui (Radix) · Lucide · Sharp · JSZip

## Running it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

Set `NEXT_PUBLIC_SITE_URL` in production so Open Graph URLs are absolute.

## Deploying to Vercel

Vercel Functions reject request and response bodies over **4.5 MB**. Images larger than that are routed through [Vercel Blob](https://vercel.com/docs/vercel-blob):

1. In the Vercel project, open **Storage → Create → Blob**, choose **Public** access and the **same region as the functions** (`regions` in [vercel.json](vercel.json), currently Mumbai `bom1`), and connect the store to the project. This adds `BLOB_READ_WRITE_TOKEN`. If the store and functions are in different regions, every large image crosses between them and conversion slows down noticeably.
2. Add a `CRON_SECRET` environment variable (any long random string). It protects the daily cleanup job.
3. Redeploy.

Without a Blob store, files under 4 MB still work and larger ones fail with "The upload is too large". Locally there's no size limit, so no Blob store is needed.

## How it works

- **`POST /api/convert`** takes `multipart/form-data` with a `quality` field (50–100) and up to 20 `files` (`MAX_FILES_PER_REQUEST`). The UI accepts up to 100 images per batch (`MAX_FILES`). It returns JSON with one result per file. A file that fails conversion gets its own error code and does not fail the rest of the batch.
- The client sends **one request per image** (3 at a time) to get real per-image progress. It assembles the ZIP in the browser, and JSZip is only loaded when it's needed.
- Conversion happens **entirely in memory**. Nothing is written to disk and no temporary files are created.
- **Files over 4 MB** (when a Blob store is connected) upload directly from the browser to Vercel Blob using a short-lived token from `POST /api/upload`. The browser then sends `POST /api/convert` a JSON body `{ quality, url, name }`. The server converts the file and deletes the original immediately.
- **Results over 3 MB** are returned as a temporary Blob `url` instead of inline base64. The browser downloads the result and then calls `POST /api/cleanup` to delete it.
- **`GET /api/cron/cleanup`** runs daily ([vercel.json](vercel.json)) and deletes anything older than an hour, such as files left behind when a tab was closed mid-conversion. It requires `Authorization: Bearer $CRON_SECRET`.

## Security

- The file type is detected from **magic bytes**. File name, MIME type and extension are only used for a quick first check. SVG and anything else not on the allowlist is rejected before it reaches Sharp.
- Request size is checked from `Content-Length` before the body is read. Decoded images are capped at `MAX_INPUT_PIXELS`, and only `SERVER_CONCURRENCY` decodes run at the same time.
- Output filenames are sanitised: no path components, no control or reserved characters, and Windows reserved names are handled. A suffix is added only on a real name collision (`photo.webp`, `photo-2.webp`).
- Users only see error codes mapped to friendly messages. Raw errors are logged on the server.
- Upload tokens accept only image types in `uploads/`, up to `MAX_FILE_SIZE`, and expire after 10 minutes. The server only reads Blob URLs that `head()` finds in its own store, so it can't be used to fetch arbitrary URLs (SSRF). Blob paths always get a random suffix.

## Notes

- Sharp's bundled libvips can't read **BMP**, so [`lib/bmp-decoder.ts`](lib/bmp-decoder.ts) decodes it to raw RGBA. It covers 1/2/4/8-bit palettes, RLE4/RLE8, 16/24/32-bit, bitfields, and top-down and bottom-up row order.
- **Animated GIFs** stay animated. **EXIF orientation** is applied to the pixels, because WEBP output doesn't carry the EXIF tag.
- All limits (file count, file size, quality range, concurrency) are in [`lib/constants.ts`](lib/constants.ts).
