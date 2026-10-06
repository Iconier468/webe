import { CircleAlertIcon, CircleCheckIcon, CircleDotIcon, LoaderCircleIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { ItemStatus } from "@/hooks/use-converter"
import { cn } from "@/lib/utils"

const STATUS = {
  ready: {
    label: "Ready",
    icon: CircleDotIcon,
    className: "bg-secondary text-secondary-foreground",
  },
  converting: {
    label: "Converting",
    icon: LoaderCircleIcon,
    className: "bg-accent text-accent-foreground [&>svg]:animate-spin",
  },
  converted: {
    label: "Converted",
    icon: CircleCheckIcon,
    className: "bg-success-soft text-success",
  },
  error: {
    label: "Failed",
    icon: CircleAlertIcon,
    className: "bg-destructive/10 text-destructive",
  },
} satisfies Record<ItemStatus, { label: string; icon: React.ElementType; className: string }>

export function StatusBadge({ status, className }: { status: ItemStatus; className?: string }) {
  const { label, icon: Icon, className: tone } = STATUS[status]
  return (
    <Badge variant="secondary" className={cn("h-6 gap-1.5 rounded-md px-2", tone, className)}>
      <Icon aria-hidden />
      {label}
    </Badge>
  )
}
