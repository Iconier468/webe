import { Progress } from "@/components/ui/progress"
import type { RunProgress } from "@/hooks/use-converter"

export function ConversionProgress({ progress }: { progress: RunProgress }) {
  const percent = progress.total ? (progress.completed / progress.total) * 100 : 0

  return (
    <div className="space-y-2.5 rounded-xl bg-accent/60 p-4 animate-in fade-in-0 slide-in-from-top-1">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <p className="font-medium text-accent-foreground">Converting your images...</p>
        <p className="text-muted-foreground tabular-nums">
          {progress.completed} / {progress.total} completed
        </p>
      </div>
      <Progress
        value={percent}
        aria-label="Conversion progress"
        className="h-1.5 bg-background [&>[data-slot=progress-indicator]]:duration-500"
      />
    </div>
  )
}
