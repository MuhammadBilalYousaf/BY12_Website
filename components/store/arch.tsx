import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** The cusped haveli arch used across the store. Drawn in a 100 x 125 box. */
export const ARCH_PATH = "M0 125V56L6.0 52.0A8.9 8.9 0 0 1 8.9 36.3A8.9 8.9 0 0 1 17.2 22.6A8.9 8.9 0 0 1 29.9 12.9A8.9 8.9 0 0 1 45.2 8.3Q49.2 5.5 50 0Q50.8 5.5 54.8 8.3A8.9 8.9 0 0 1 70.1 12.9A8.9 8.9 0 0 1 82.8 22.6A8.9 8.9 0 0 1 91.1 36.3A8.9 8.9 0 0 1 94.0 52.0L100 56V125Z"

/** Rendered once in the store layout so CSS can clip any element to the arch. */
export function ArchDefs() {
  return (
    <svg width="0" height="0" className="absolute" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="taaq" clipPathUnits="objectBoundingBox">
          <path d={ARCH_PATH} transform="scale(0.01 0.008)" />
        </clipPath>
      </defs>
    </svg>
  )
}

/** A small niche with a gold edge. Anything inside stands on its floor. */
export function Niche({ tone = "green", className, children }: { tone?: string; className?: string; children?: ReactNode }) {
  return (
    <div className={cn("niche", className)} data-tone={tone}>
      <div className="niche-edge"><div className="niche-wall" /></div>
      <div className="niche-stage">{children}</div>
    </div>
  )
}
