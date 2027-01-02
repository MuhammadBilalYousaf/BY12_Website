"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import BottleStage from "@/components/three/bottle-stage"
import type { BottleName } from "@/components/three/bottles"

interface Props { bottle: BottleName; name: string; photo: string; chapters: [string, string][]; cta?: { href: string; label: string } }

/** The page stays still while scrolling opens the bottle and lets out what is inside, one thing at a time. */
export default function OpenBottle({ bottle, name, photo, chapters, cta }: Props) {
  const section = useRef<HTMLElement>(null), progress = useRef(0)
  const [step, setStep] = useState(0)
  useEffect(() => {
    const el = section.current
    if (!el) return
    let queued = 0
    const read = () => {
      queued = 0
      const r = el.getBoundingClientRect(), p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)))
      progress.current = p
      el.style.setProperty("--p", p.toFixed(4))
      setStep(p < 0.15 ? 0 : p < 0.36 ? 1 : p < 0.56 ? 2 : p < 0.78 ? 3 : 4)
    }
    const scroll = () => { queued ||= requestAnimationFrame(read) }
    read()
    window.addEventListener("scroll", scroll, { passive: true }); window.addEventListener("resize", scroll)
    return () => { cancelAnimationFrame(queued); window.removeEventListener("scroll", scroll); window.removeEventListener("resize", scroll) }
  }, [])
  const panels: [string, string][] = [[`Open ${name}`, "Scroll, and see what is inside."], ...chapters, [`That is ${name}`, "All of it together, on your skin."]]
  return (
    <section ref={section} aria-labelledby={`open-${bottle}`} className="worlds open-bottle on-green relative text-white" data-world={bottle}>
      <div className="sticky top-0 h-svh overflow-hidden">
        <picture className="world-room open-room">
          <source media="(max-width: 767px)" srcSet={`/brand/world-${bottle}-phone-860.webp`} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/brand/world-${bottle}-2048.webp`} srcSet={`/brand/world-${bottle}-1280.webp 1280w, /brand/world-${bottle}-2048.webp 2048w`} sizes="100vw" alt="" width={2048} height={1152} loading="lazy" decoding="async" />
        </picture>
        <div className="open-shade absolute inset-0" />
        <BottleStage bottles={[bottle]} active={bottle} photo={photo} label={`${name} 50ml bottle`} foot={0.256} tall={0.46} cover ingredients progress={progress} margin="600px" className="absolute! inset-0" />
        {/* On a product page the "Add to bag" bar sits below, so the words start above it. */}
        <div className={`pointer-events-none absolute inset-x-5 ${cta ? "bottom-7" : "bottom-[5.75rem]"} md:inset-x-auto md:bottom-auto md:left-[6vw] md:top-1/2 md:w-[24rem] md:-translate-y-1/2`}>
          <h2 id={`open-${bottle}`} className="sr-only">What is inside {name}</h2>
          <ol className="grid">
            {panels.map(([title, text], i) => (
              <li key={title} data-on={i === step || undefined} className="open-panel col-start-1 row-start-1 self-end md:self-center">
                <h3 className="display text-[clamp(2.75rem,1.9rem+3.6vw,5.25rem)]">{title}</h3>
                <p className="mt-3 max-w-[26ch] text-lg md:text-xl">{text}</p>
                {i === 4 && cta && <Link href={cta.href} tabIndex={step === 4 ? 0 : -1} className="btn btn-pale pointer-events-auto mt-6">{cta.label}</Link>}
              </li>
            ))}
          </ol>
          <div aria-hidden="true" className="mt-6 flex gap-2">{panels.map(([t], i) => <span key={t} className={`h-1 rounded-full transition-all duration-500 ${i === step ? "w-9 bg-gold-light" : "w-3 bg-white/40"}`} />)}</div>
        </div>
      </div>
    </section>
  )
}
