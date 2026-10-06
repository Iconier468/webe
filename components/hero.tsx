import { CheckIcon } from "lucide-react"

const TRUST_POINTS = ["Free", "Fast", "No registration required"]

export function Hero() {
  return (
    <section className="mx-auto max-w-2xl px-4 pt-14 pb-8 text-center sm:pt-20 sm:pb-10">
      <h1 className="font-heading text-4xl font-semibold tracking-[-0.035em] text-balance sm:text-5xl">
        Convert Images to <span className="text-primary">WEBP</span>
      </h1>
      <p className="mx-auto mt-4 max-w-xl text-base text-pretty text-muted-foreground sm:text-lg">
        Convert JPG, PNG, AVIF and other image formats to optimized WEBP files in seconds.
      </p>
      <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-sm text-muted-foreground">
        {TRUST_POINTS.map((point) => (
          <li key={point} className="flex items-center gap-1.5">
            <CheckIcon className="size-3.5 text-success" aria-hidden />
            {point}
          </li>
        ))}
      </ul>
    </section>
  )
}
