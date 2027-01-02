"use client"

import { pictureAlt, resized } from "@/lib/pictures"
import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { Pause, Play } from "lucide-react"
import BottleStage from "@/components/three/bottle-stage"
import type { BottleName } from "@/components/three/bottles"
import { setMotion, useMotion } from "@/lib/motion"
import { rupees } from "@/lib/world"

export interface World { bottle: BottleName; name: string; line: string; href: string; photo: string; from: number }

// A room chosen by hand stays longer before the next one opens.
const STAY = 8000, STAY_CHOSEN = 25000

/** Each perfume has a room of its own. Choosing one opens it through a haveli doorway. */
export default function WorldsHero({ worlds, tester }: { worlds: World[]; tester: number | null }) {
  const [at, setAt] = useState(0)
  const [before, setBefore] = useState<number | null>(null)
  const [chosen, setChosen] = useState(false)
  const [loaded, setLoaded] = useState<number[]>([0])
  const section = useRef<HTMLElement>(null), seen = useRef(true)
  const world = worlds[at]

  const motion = useMotion(), moving = motion === true && worlds.length > 1
  // The other rooms are fetched only once this one has settled.
  useEffect(() => { const t = setTimeout(() => setLoaded(worlds.map((_, i) => i)), 2500); return () => clearTimeout(t) }, [worlds])
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { seen.current = e.intersectionRatio > 0.4 }, { threshold: [0, 0.4, 1] })
    if (section.current) io.observe(section.current)
    return () => io.disconnect()
  }, [])
  const open = (i: number) => { if (i === at) return; setLoaded(l => (l.includes(i) ? l : [...l, i])); setBefore(at); setAt(i) }
  const choose = (i: number) => { setChosen(true); open(i) }
  useEffect(() => {
    if (!moving) return
    const t = setInterval(() => { if (seen.current && !document.hidden) { setChosen(false); open((at + 1) % worlds.length) } }, chosen ? STAY_CHOSEN : STAY)
    return () => clearInterval(t)
  }, [moving, chosen, at, worlds.length]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section ref={section} aria-labelledby="hero" className="worlds on-green relative flex flex-col overflow-hidden text-white md:block" data-world={world.bottle}>
      <div className="worlds-frame relative overflow-hidden">
        {worlds.map((w, i) => loaded.includes(i) && (
          <picture key={w.bottle} className={`world-room ${i === at ? (before === null ? "z-[2]" : "world-open z-[2]") : i === before ? "z-[1]" : "invisible z-0"}`}>
            <source media="(max-width: 767px)" srcSet={`/brand/world-${w.bottle}-phone-860.webp`} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/brand/world-${w.bottle}-2048.webp`} srcSet={`/brand/world-${w.bottle}-1280.webp 1280w, /brand/world-${w.bottle}-2048.webp 2048w`} sizes="100vw" alt={i === at ? pictureAlt(`world-${w.bottle}`) : ""} width={2048} height={1152} fetchPriority={i === 0 ? "high" : "low"} decoding="async" />
          </picture>
        ))}
        <div className="worlds-shade absolute inset-0 z-[3]" />
        <p key={world.name} aria-hidden="true" className="world-name display absolute inset-x-0 z-[4] text-center">{[...world.name].map((c, i) => <span key={i} style={{ animationDelay: `${i * 45 + 120}ms` }}>{c}</span>)}</p>
        <BottleStage bottles={worlds.map(w => w.bottle)} active={world.bottle} photo={world.photo} label={`${world.name} 50ml bottle`} foot={0.256} tall={0.56} cover ingredients margin="0px" photoPriority className="absolute! inset-0 z-[5]" />
      </div>

      <div className="worlds-words relative z-[6] flex flex-col gap-6 px-5 pb-8 pt-6 md:pointer-events-none md:absolute md:inset-x-0 md:bottom-0 md:flex-row md:items-end md:justify-between md:px-10 md:pb-10 lg:px-16">
        <div className="md:pointer-events-auto md:max-w-[29rem]">
          <h1 id="hero" className="display text-[clamp(2.1rem,1.5rem+1.8vw,3.25rem)]">Every scent has its place</h1>
          <p key={world.line} className="settle mt-3 min-h-[3.25rem] text-lg" aria-live={moving ? "off" : "polite"}>{world.line}.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href={world.href} className="btn btn-pale">{world.name}, from {rupees(world.from)}</Link>
            {tester !== null && <Link href="/testers" className="btn btn-glass">Try one for {rupees(tester)}</Link>}
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3 md:pointer-events-auto md:flex-nowrap">
          <div role="group" aria-label="Choose a perfume" className="flex gap-3">
            {worlds.map((w, i) => (
              <button key={w.bottle} type="button" aria-pressed={i === at} onClick={() => choose(i)} className="world-door group flex flex-col items-center gap-2">
                <span className="world-door-arch" data-on={i === at || undefined}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span className="world-door-inside"><img src={`/brand/world-${w.bottle}-phone-860.webp`} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" /><img src={resized(w.photo, 256)} alt="" loading="lazy" className="relative h-[68%] w-auto object-contain" /></span>
                </span>
                <span className={`text-[.9375rem] font-semibold ${i === at ? "underline decoration-gold-light decoration-2 underline-offset-4" : ""}`}>{w.name}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setMotion(motion === false)} className="mb-7 grid size-11 shrink-0 place-items-center rounded-full border border-white/50 bg-black/20 transition-colors hover:bg-white hover:text-ink" aria-label={motion === false ? "Resume movement" : "Pause movement"} title={motion === false ? "Resume" : "Pause"}>{motion === false ? <Play size={16} /> : <Pause size={16} />}</button>
        </div>
      </div>
    </section>
  )
}
