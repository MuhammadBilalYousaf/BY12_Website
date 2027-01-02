"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import ScentArch, { type Scent } from "@/components/store/scent-arch"
import { COLDEST, HOTTEST, PLACES, weatherAt } from "@/lib/perfume-weather"
import { useMotion } from "@/lib/motion"
import { rupees } from "@/lib/world"

/** Scent leaving the bottle. Faster and wider as it gets hotter, slow and close in the cold. */
function Vapour({ heat }: { heat: number }) {
  const canvas = useRef<HTMLCanvasElement>(null), now = useRef(heat), redraw = useRef<(() => void) | null>(null)
  const motion = useMotion()
  useEffect(() => { now.current = heat; redraw.current?.() }, [heat])
  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d")
    if (!el || !g || motion === null) return
    const bits = Array.from({ length: 90 }, (_, i) => ({ up: ((i * 37) % 90) / 90, side: Math.sin(i * 12.9) , wave: i * 1.7, size: 1 + ((i * 7) % 5) * 0.55 }))
    let frame = 0, last = 0, clock = 0, w = 0, h = 0
    const fit = () => { const d = Math.min(devicePixelRatio, 2); w = el.clientWidth; h = el.clientHeight; el.width = w * d; el.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); paint(0) }
    const paint = (dt: number) => {
      const t = now.current, reach = 0.16 + t * 0.4, count = 30 + t * 60
      clock += dt
      g.clearRect(0, 0, w, h)
      bits.forEach((b, i) => {
        if (i > count) return
        b.up += dt * (0.05 + t * t * 0.62) * (0.7 + b.size * 0.15)
        if (b.up > 1) b.up -= 1
        const y = h * (0.4 - b.up * reach * 1.0), x = w / 2 + b.side * w * (0.05 + b.up * (0.14 + t * 0.34)) + Math.sin(clock * 1.3 + b.wave) * 5
        g.globalAlpha = Math.sin(Math.PI * Math.min(1, b.up + 0.06)) * 0.9
        g.fillStyle = "#fff1cf"
        g.beginPath(); g.arc(x, y, b.size * (1 + b.up), 0, 7); g.fill()
      })
    }
    const loop = (ms: number) => { const dt = last ? Math.min((ms - last) / 1000, 0.05) : 0; last = ms; paint(dt); frame = requestAnimationFrame(loop) }
    const size = new ResizeObserver(fit); size.observe(el)
    redraw.current = () => { if (!frame) paint(0) }
    const near = new IntersectionObserver(([e]) => { cancelAnimationFrame(frame); frame = 0; last = 0; if (e.isIntersecting && motion) frame = requestAnimationFrame(loop) })
    near.observe(el)
    return () => { cancelAnimationFrame(frame); near.disconnect(); size.disconnect(); redraw.current = null }
  }, [motion])
  return <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
}

/** Move the heat and watch what it does to a perfume. */
export default function PerfumeWeather({ scents, standalone }: { scents: Scent[]; standalone?: boolean }) {
  const [degrees, setDegrees] = useState(12)
  const weather = weatherAt(degrees), scent = scents.find(s => s.bottle === weather.bottle) || scents[0]
  if (!scent) return null
  const heat = (degrees - COLDEST) / (HOTTEST - COLDEST)
  const place = PLACES.reduce((a, b) => (Math.abs(b.at - degrees) < Math.abs(a.at - degrees) ? b : a))
  return (
    <section aria-labelledby="weather" className="weather overflow-hidden" style={{ "--heat": heat } as React.CSSProperties}>
      <div className="wrap grid items-center gap-10 py-16 lg:grid-cols-[27rem_1fr] lg:gap-20 lg:py-24">
        <div className="mx-auto w-[min(21rem,80vw)] lg:order-none lg:w-full">
          <ScentArch tint scents={scents} active={scent.bottle} label={`${scent.name} at ${degrees} degrees. ${weather.title}.`}>
            <Vapour heat={heat} />
          </ScentArch>
        </div>
        <div>
          <h2 id="weather" className="title">{standalone ? "Move the heat" : "What does the weather do to your perfume?"}</h2>
          <div className="mt-8 flex flex-wrap items-baseline gap-x-4"><output htmlFor="heat" className="display text-6xl tabular-nums lg:text-7xl">{degrees}°</output><span className="text-lg text-quiet">{place.name}</span></div>
          <input id="heat" type="range" min={COLDEST} max={HOTTEST} value={degrees} onChange={e => setDegrees(Number(e.target.value))} aria-label="Temperature" aria-valuetext={`${degrees} degrees, like ${place.name}`} className="heat mt-4 w-full max-w-[34rem]" />
          <div className="mt-3 flex flex-wrap gap-x-5" role="group" aria-label="Places to try">
            {PLACES.map(p => <button key={p.name} type="button" onClick={() => setDegrees(p.at)} aria-pressed={place.name === p.name} className={`min-h-11 text-[.9375rem] underline-offset-4 hover:underline ${place.name === p.name ? "font-semibold underline decoration-gold decoration-2" : ""}`}>{p.name}</button>)}
          </div>
          <div aria-live="polite" className="mt-6 min-h-[15rem] max-w-[34rem] sm:min-h-[12rem]">
            <div key={weather.title} className="settle">
              <h3 className="subtitle">{weather.title}</h3>
              <p className="mt-2 text-lg">{weather.what}</p>
              <p className="mt-3"><strong>How to wear it:</strong> {weather.how}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href={scent.href} className="btn btn-green">We would wear {scent.name}, from {rupees(scent.from)}</Link>
            {!standalone && <Link href="/perfume-weather" className="link inline-flex min-h-11 items-center">More on wearing perfume</Link>}
          </div>
        </div>
      </div>
    </section>
  )
}
