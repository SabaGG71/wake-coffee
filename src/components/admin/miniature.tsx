"use client"

import { useLayoutEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"

// A small picture of a part of the site: the real thing, as wide as on a
// computer, scaled down to the box it's in. Nothing in it can be clicked,
// focused or read out.
const WIDTH = 1280

export function Miniature({ className, children }: { className?: string; children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState(0)

  useLayoutEffect(() => {
    const element = box.current!
    const fit = () => setZoom(element.clientWidth / WIDTH)
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={box} inert aria-hidden className={cn("flex size-full flex-col [justify-content:safe_center] overflow-hidden bg-paper", className)}>
      {zoom > 0 && <div style={{ width: WIDTH, zoom }}>{children}</div>}
    </div>
  )
}
