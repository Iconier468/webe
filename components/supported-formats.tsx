import { ArrowRightIcon } from "lucide-react"

import { Card } from "@/components/ui/card"
import { MAX_FILE_SIZE, MAX_FILES, SUPPORTED_FORMATS } from "@/lib/constants"
import { formatBytes } from "@/lib/file-utils"

export function SupportedFormats() {
  return (
    <section id="formats" aria-labelledby="formats-heading" className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="mb-8 max-w-xl">
        <h2 id="formats-heading" className="text-2xl font-semibold tracking-tight">
          Supported formats
        </h2>
        <p className="mt-2 text-muted-foreground">
          Everything converts to WEBP. Up to {MAX_FILES} images per batch,{" "}
          {formatBytes(MAX_FILE_SIZE, 0)} each.
        </p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SUPPORTED_FORMATS.map((format) => (
          <li key={format.format}>
            <Card className="h-full flex-row items-center gap-4 rounded-2xl px-5 py-4 shadow-card ring-border">
              <span className="flex shrink-0 items-center gap-1.5 font-mono text-sm font-semibold">
                <span className="w-11">{format.label}</span>
                <ArrowRightIcon className="size-3.5 text-muted-foreground" aria-label="to" />
                <span className="text-primary">WEBP</span>
              </span>
              <span className="min-w-0 text-sm text-muted-foreground">
                {format.description}
                <span className="sr-only">
                  {" "}
                  (file extensions: {format.extensions.join(", ")})
                </span>
              </span>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
