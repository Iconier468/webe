"use client"

import { ArrowRightIcon, LoaderCircleIcon, LockIcon } from "lucide-react"

import { ConversionProgress } from "@/components/conversion-progress"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Slider } from "@/components/ui/slider"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { RunProgress } from "@/hooks/use-converter"
import { QUALITY_MAX, QUALITY_MIN } from "@/lib/constants"

interface ConversionSettingsProps {
  quality: number
  onQualityChange: (quality: number) => void
  imageCount: number
  progress: RunProgress | null
  onConvert: () => void
  disabled?: boolean
}

export function ConversionSettings({
  quality,
  onQualityChange,
  imageCount,
  progress,
  onConvert,
  disabled,
}: ConversionSettingsProps) {
  const isConverting = progress !== null
  const noun = imageCount === 1 ? "Image" : "Images"
  const current = progress ? Math.min(progress.completed + 1, progress.total) : 0

  return (
    <Card className="gap-0 rounded-2xl py-0 shadow-raised ring-border">
      <CardHeader className="px-5 pt-5 pb-4">
        <CardTitle className="text-base font-semibold tracking-tight">Conversion Settings</CardTitle>
      </CardHeader>

      <CardContent className="space-y-5 px-5 pb-5">
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Output format</span>
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge
                tabIndex={0}
                className="h-6 gap-1 rounded-md px-2 font-mono tracking-wide"
                aria-label="Output format: WEBP"
              >
                <LockIcon aria-hidden />
                WEBP
              </Badge>
            </TooltipTrigger>
            <TooltipContent>Every image is converted to WEBP</TooltipContent>
          </Tooltip>
        </div>

        <Separator />

        <div className="space-y-4">
          <div className="flex items-baseline justify-between">
            <Label htmlFor="quality" className="text-sm font-medium">
              WEBP Quality
            </Label>
            <output
              htmlFor="quality"
              aria-live="polite"
              className="font-mono text-2xl font-semibold tracking-tight text-primary tabular-nums"
            >
              {quality}
            </output>
          </div>
          <Slider
            id="quality"
            aria-label="WEBP Quality"
            min={QUALITY_MIN}
            max={QUALITY_MAX}
            step={1}
            value={[quality]}
            onValueChange={([value]) => onQualityChange(value)}
            disabled={isConverting || disabled}
            className="py-2"
          />
          <div className="flex justify-between font-mono text-xs text-muted-foreground tabular-nums">
            <span>{QUALITY_MIN}</span>
            <span>{QUALITY_MAX}</span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Higher quality produces better image quality but larger file sizes.
          </p>
        </div>

        {progress && <ConversionProgress progress={progress} />}

        <Button
          size="xl"
          className="w-full"
          onClick={onConvert}
          disabled={isConverting || disabled || imageCount === 0}
        >
          {isConverting ? (
            <>
              <LoaderCircleIcon className="animate-spin" data-icon="inline-start" />
              <span className="tabular-nums">
                Converting {current} of {progress.total} {progress.total === 1 ? "image" : "images"}
                ...
              </span>
            </>
          ) : (
            <>
              Convert {imageCount} {noun} to WEBP
              <ArrowRightIcon data-icon="inline-end" />
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  )
}
