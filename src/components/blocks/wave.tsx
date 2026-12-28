import { cn } from "@/lib/utils"

// The wave of the logo, from edge to edge. The color is under the line, or
// over it when the wave is cut into the top of a photo.
const LINE = "M0 74C96 30 196 12 312 36S536 110 676 88S904 14 1052 20S1312 98 1440 58"

export function Wave({ color, over, className }: { color: string; over?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden className={cn("block w-full overflow-visible", className)}>
      <path d={`${LINE}V${over ? -2 : 122}H0Z`} fill={color} />
      <path d={LINE} fill="none" stroke="var(--wake-ink)" strokeWidth="3" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

// Lines in the water under it, like the ones in the logo: pieces of the same line.
export function Ripples({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden className={cn("w-full overflow-visible", className)}>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="3">
        <path d="M88 72C157 53 231 49 312 66C353 74 392 86 433 97" vectorEffect="non-scaling-stroke" />
        <path d="M186 80C226 78 268 81 312 90C326 93 340 96 353 100" vectorEffect="non-scaling-stroke" />
        <path d="M826 83C896 64 963 46 1052 50C1119 53 1178 69 1235 82" vectorEffect="non-scaling-stroke" />
        <path d="M939 81C974 75 1011 72 1052 74C1082 75 1110 79 1137 84" vectorEffect="non-scaling-stroke" />
      </g>
    </svg>
  )
}
