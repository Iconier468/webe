import { DownloadIcon, ShieldCheckIcon, SlidersHorizontalIcon, UploadIcon, ZapIcon } from "lucide-react"

import { Card } from "@/components/ui/card"
import { MAX_FILES } from "@/lib/constants"

const STEPS = [
  {
    icon: UploadIcon,
    title: "Upload images",
    text: `Drop up to ${MAX_FILES} images at once, or browse your files.`,
  },
  {
    icon: SlidersHorizontalIcon,
    title: "Choose quality",
    text: "85 is a great default. Lower it for even smaller files.",
  },
  {
    icon: ZapIcon,
    title: "Convert",
    text: "Each image is converted to WEBP at its original dimensions.",
  },
  {
    icon: DownloadIcon,
    title: "Download",
    text: "Save images one by one, or all together as a ZIP.",
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-heading" className="mx-auto max-w-6xl px-4 sm:px-6">
      <div className="mb-8 max-w-xl">
        <h2 id="how-heading" className="text-2xl font-semibold tracking-tight">
          How it works
        </h2>
        <p className="mt-2 text-muted-foreground">
          Four steps, no account, no settings to learn.
        </p>
      </div>

      <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, text }, index) => (
          <li key={title}>
            <Card className="h-full gap-3 rounded-2xl px-5 py-5 shadow-card ring-border">
              <div className="flex items-center justify-between">
                <span className="grid size-9 place-items-center rounded-lg bg-accent text-primary">
                  <Icon className="size-4.5" aria-hidden />
                </span>
                <span className="font-mono text-xs text-muted-foreground">0{index + 1}</span>
              </div>
              <h3 className="font-semibold tracking-tight">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
            </Card>
          </li>
        ))}
      </ol>

      <div
        id="privacy"
        className="mt-4 flex items-start gap-3 rounded-2xl border border-dashed bg-card/60 px-5 py-4 text-sm"
      >
        <ShieldCheckIcon className="mt-0.5 size-4.5 shrink-0 text-success" aria-hidden />
        <p className="text-muted-foreground">
          <strong className="font-medium text-foreground">Private by design.</strong> Images are
          converted in memory and discarded as soon as your WEBP files are sent back. Large images
          pass through temporary storage for a few seconds and are deleted right after conversion.
          Nothing is kept, there&apos;s no database, and no account is needed.
        </p>
      </div>
    </section>
  )
}
