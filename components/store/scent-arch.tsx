import type { ReactNode } from "react"
import type { BottleName } from "@/components/three/bottles"
import { resized } from "@/lib/pictures"

export interface Scent { bottle: BottleName; name: string; line: string; href: string; photo: string; from: number }

/** A perfume standing in its own room, seen through a haveli arch. */
export default function ScentArch({ scents, active, label, tint, children }: { tint?: boolean; scents: Scent[]; active: BottleName; label: string; children?: ReactNode }) {
  return (
    <div className="finder-door" role="img" aria-label={label}>
      <div className="door-inside">
        {/* eslint-disable @next/next/no-img-element */}
        {scents.map(s => (
          <div key={s.bottle} className={`absolute inset-0 transition-opacity duration-700 ${s.bottle === active ? "" : "opacity-0"}`}>
            <span className="scent-room"><img src={`/brand/world-${s.bottle}-phone-860.webp`} alt="" width={860} height={1152} loading="lazy" decoding="async" data-on />{tint && <span className="weather-tint" />}</span>
            <span className="scent-bottle"><img src={resized(s.photo, 384)} alt="" loading="lazy" decoding="async" /></span>
          </div>
        ))}
        {children}
      </div>
    </div>
  )
}
