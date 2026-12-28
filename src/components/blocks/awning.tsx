import { cn } from "@/lib/utils"

// What a coffee cart has over its window: a striped awning with a scalloped
// edge, as wide as what it hangs on.
const WIDTH = 1000
const INSET = 22 // the roof is a little narrower at the back
const FOLD = 60 // where the edge starts to hang
const SCALLOP = 80 // where it starts to curve

function Stripes({ count, className }: { count: number; className?: string }) {
  const x = (i: number) => (i * WIDTH) / count
  const back = (i: number) => INSET + (i * (WIDTH - 2 * INSET)) / count
  const all = Array.from({ length: count }, (_, i) => ({
    roof: `M${back(i)} 0H${back(i + 1)}L${x(i + 1)} ${FOLD}H${x(i)}Z`,
    edge: `M${x(i)} ${FOLD}H${x(i + 1)}V${SCALLOP}A${WIDTH / count / 2} 20 0 0 1 ${x(i)} ${SCALLOP}Z`,
    fill: i % 2 ? "#ffffff" : "var(--wake-teal)",
  }))
  return (
    <svg viewBox={`0 0 ${WIDTH} 100`} preserveAspectRatio="none" className={cn("w-full overflow-visible", className)}>
      {/* Its shadow on what's under it. */}
      <path d={all.map((s) => s.edge).join("")} fill="var(--wake-ink)" opacity="0.18" transform="translate(0 13)" />
      {all.map((s) => (
        <g key={s.roof} fill={s.fill} stroke="var(--wake-ink)" strokeWidth="2" strokeLinejoin="round">
          <path d={s.roof} vectorEffect="non-scaling-stroke" />
          <path d={s.edge} vectorEffect="non-scaling-stroke" />
        </g>
      ))}
    </svg>
  )
}

export function Awning({ wide, className }: { wide?: boolean; className?: string }) {
  return (
    <div aria-hidden className={cn("relative z-10", className)}>
      <Stripes count={9} className={cn("h-16 sm:h-20", wide ? "block sm:hidden" : "block")} />
      {wide && <Stripes count={17} className="hidden h-24 sm:block" />}
    </div>
  )
}

// A photo as the window of the cart: the awning over it, the counter under it.
export function CartWindow({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("relative pb-2", className)}>
      <Awning />
      <div className="relative mx-[5%] -mt-5 sm:-mt-6">{children}</div>
      <div aria-hidden className="relative h-6 rounded-lg border-2 border-(--wake-ink) bg-(--wake-gold) shadow-[0_8px_0_0_var(--wake-ink)] sm:h-7" />
    </div>
  )
}
