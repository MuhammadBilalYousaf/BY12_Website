"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import BottleStage from "@/components/three/bottle-stage"
import type { Scent } from "@/components/store/scent-arch"
import { readCard, type CardWords } from "@/lib/scent-card"
import { rupees } from "@/lib/world"

/** A sealed card. Opening it opens the haveli door on the perfume. */
export default function CardOpen({ scent }: { scent: Scent }) {
  const [words, setWords] = useState<CardWords>({ to: "", from: "", say: "" })
  const [open, setOpen] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const read = () => setWords(readCard(location.hash))
    read(); addEventListener("hashchange", read)
    return () => removeEventListener("hashchange", read)
  }, [])
  useEffect(() => { if (open) heading.current?.focus({ preventScroll: true }) }, [open])
  return (
    <section className="worlds on-green relative overflow-hidden text-white" data-world={scent.bottle} aria-label="Scent card">
      <div className={open ? "world-open relative z-[2] bg-[var(--room)]" : "invisible relative"} aria-hidden={!open}>
        <div className="worlds-frame relative overflow-hidden">
          <picture className="world-room">
            <source media="(max-width: 767px)" srcSet={`/brand/world-${scent.bottle}-phone-860.webp`} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/brand/world-${scent.bottle}-2048.webp`} srcSet={`/brand/world-${scent.bottle}-1280.webp 1280w, /brand/world-${scent.bottle}-2048.webp 2048w`} sizes="100vw" alt="" width={2048} height={1152} />
          </picture>
          <div className="worlds-shade absolute inset-0 z-[3]" />
          <p aria-hidden="true" className="world-name display absolute inset-x-0 z-[4] text-center">{scent.name}</p>
          <BottleStage bottles={[scent.bottle]} active={scent.bottle} photo={scent.photo} label={`${scent.name} 50ml bottle`} foot={0.256} tall={0.56} cover ingredients margin="0px" className="absolute! inset-0 z-[5]" />
        </div>
        <div className="relative z-[6] px-5 pb-12 pt-6 [overflow-wrap:anywhere] md:pointer-events-none md:absolute md:inset-x-0 md:bottom-0 md:px-10 md:pb-10 lg:px-16">
          <div className="md:pointer-events-auto md:max-w-[27rem]">
            <h1 ref={heading} tabIndex={-1} className="display text-[clamp(2.4rem,1.8rem+2vw,3.75rem)] outline-none">{words.to ? `For ${words.to}` : "For you"}</h1>
            {words.say && <p className="mt-3 text-xl">{words.say}</p>}
            {words.from && <p className="mt-2 text-white/85">From {words.from}</p>}
            <p className="mt-4 text-white/85">{scent.name}: {scent.line.charAt(0).toLowerCase() + scent.line.slice(1)}.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={scent.href} className="btn btn-pale">{scent.name}, from {rupees(scent.from)}</Link>
              <Link href={`/card?perfume=${scent.bottle}`} className="btn btn-glass">Send a card back</Link>
            </div>
          </div>
        </div>
      </div>
      <div className={`absolute inset-0 grid place-items-center bg-green-deep px-5 text-center ${open ? "z-[1]" : "z-[3]"}`} aria-hidden={open} inert={open}>
        <div className="[overflow-wrap:anywhere]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <button type="button" onClick={() => setOpen(true)} className="card-seal finder-door mx-auto block w-[min(17rem,62vw)]" aria-label="Open your card"><span className="door-inside"><img src="/brand/by12-seal-900.webp" alt="" width={900} height={900} data-on /></span></button>
          <p className="display mt-7 text-4xl">{words.to ? `${words.to}, a card for you` : "A card for you"}</p>
          <p className="mt-2 text-lg text-white/85">{words.from ? `${words.from} chose a scent with you in mind.` : "Someone chose a scent with you in mind."}</p>
          <button type="button" onClick={() => setOpen(true)} className="btn btn-pale mt-6">Open the door</button>
        </div>
      </div>
    </section>
  )
}
