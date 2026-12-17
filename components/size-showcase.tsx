"use client"

import Image from "next/image"

// Soft oval fade hides each photo's own background box
const FADE = "radial-gradient(ellipse 46% 50% at 50% 50%, #000 62%, transparent 100%)"

type ShowcaseItem = { size: number; image: string; disabled?: boolean }

/**
 * Two-bottle scene: the selected size stands big in front, the other size sits
 * smaller behind it. Picking the other size swaps them with a smooth orbit move.
 */
export default function SizeShowcase({
  items,
  selected,
  turns,
  alt,
}: {
  items: ShowcaseItem[]
  selected?: number
  turns: number
  alt: string
}) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_45%_40%,#ffffff_0%,#eef0f5_55%,#dfe3ec_100%)]">
      {/* Glowing ring */}
      <div
        className="absolute left-1/2 top-[44%] w-[78%] aspect-square rounded-full transition-transform duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
        style={{
          transform: `translate(-50%, -50%) rotate(${turns * 180}deg)`,
          border: "3px solid rgba(255,255,255,0.95)",
          boxShadow: "0 0 28px 6px rgba(255,214,170,0.55), inset 0 0 24px 4px rgba(255,214,170,0.45)",
          borderTopColor: "rgba(255,190,130,0.9)",
        }}
      />
      {/* Floor reflection */}
      <div className="absolute left-0 right-0 bottom-0 h-[28%] bg-gradient-to-t from-white/70 to-transparent" />

      {items.map((it) => {
        const front = it.size === selected
        return (
          <div
            key={it.size}
            className="absolute transition-all duration-[900ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
            style={
              front
                ? { left: "5%", top: "1%", width: "72%", height: "86%", zIndex: 2, opacity: 1, filter: "none", mixBlendMode: "multiply" }
                : { left: "58%", top: "26%", width: "36%", height: "48%", zIndex: 1, opacity: 0.92, filter: "blur(0.6px) saturate(0.95)", mixBlendMode: "multiply" }
            }
          >
            <Image
              src={it.image}
              alt={`${alt} ${it.size}ml`}
              fill
              priority
              sizes="(max-width: 768px) 70vw, 35vw"
              className="object-contain"
              style={{ WebkitMaskImage: FADE, maskImage: FADE }}
            />
          </div>
        )
      })}
    </div>
  )
}
