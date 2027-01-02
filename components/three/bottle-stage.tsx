"use client"

import { useEffect, useRef, useState, type RefObject } from "react"
import { motionOn, useMotion } from "@/lib/motion"
import { resized } from "@/lib/pictures"
import { cn } from "@/lib/utils"
import type { BottleName } from "./bottles"
import type { Stage } from "./stage"

const SIGNS = ["pointerdown", "pointermove", "touchstart", "wheel", "scroll", "keydown"] as const

/** Runs once the page has loaded and gone quiet, or at the visitor's first touch, whichever comes first. */
function whenSettled(run: () => void) {
  let timer = 0, done = false
  const stop = () => { done = true; clearTimeout(timer); removeEventListener("load", wait); SIGNS.forEach(s => removeEventListener(s, go)) }
  const go = () => { if (!done) { stop(); run() } }
  const wait = () => { timer = window.setTimeout(() => ("requestIdleCallback" in window ? requestIdleCallback(go, { timeout: 1500 }) : go()), matchMedia("(max-width: 767px)").matches ? 2200 : 700) }
  SIGNS.forEach(s => addEventListener(s, go, { passive: true }))
  if (document.readyState === "complete") wait(); else addEventListener("load", wait)
  return stop
}

interface Props {
  bottles: BottleName[]
  active: BottleName
  /** the photo shown until the 3D is ready, and for good where 3D cannot run */
  photo: string
  label: string
  foot?: number
  tall?: number
  ingredients?: boolean
  /** the background is a 16:9 picture that fills this box from the bottom; keep the bottle on its plinth */
  cover?: boolean
  progress?: RefObject<number>
  /** start downloading only when this close to the screen */
  margin?: string
  className?: string
  photoPriority?: boolean
}

/** A real 3D bottle that turns under the finger. Loads after the page is readable and steps aside if anything fails. */
export default function BottleStage({ bottles, active, photo, label, foot = 0.12, tall = 0.7, ingredients, cover, progress, margin = "300px", className, photoPriority }: Props) {
  const host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null), wanted = useRef(active)
  const [ready, setReady] = useState(false)
  const names = bottles.join(), motion = useMotion(), started = motion !== null
  useEffect(() => { wanted.current = active; stage.current?.show(active) }, [active])
  useEffect(() => {
    const el = host.current
    if (!el || !started) return
    const net = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (net?.saveData) return
    let gone = false, stop = () => {}
    const begin = async () => {
      try {
        const { createStage } = await import("./stage")
        if (gone || !host.current) return
        const list = names.split(",") as BottleName[]
        stage.current = createStage(host.current, {
          bottles: [wanted.current, ...list.filter(b => b !== wanted.current)], foot, tall, cover, ingredients, progress,
          still: !motionOn(),
          onReady: () => !gone && setReady(true), onLost: () => !gone && setReady(false),
        })
      } catch { setReady(false) }
    }
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); stop = whenSettled(begin) } }, { rootMargin: margin })
    near.observe(el)
    return () => { gone = true; near.disconnect(); stop(); stage.current?.dispose(); stage.current = null; setReady(false) }
  }, [names, foot, tall, cover, ingredients, progress, margin, started])
  useEffect(() => { if (motion !== null) stage.current?.still(!motion) }, [motion])
  const unit = cover ? "var(--cover)" : "100cqh"
  return (
    <div className={cn("relative [container-type:size]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img key={photo} src={resized(photo, 640)} alt={label} fetchPriority={photoPriority ? "high" : "auto"} style={{ bottom: `calc(${foot} * ${unit})`, height: cover ? `min(calc(${tall * 0.88} * ${unit}), calc(88cqh - ${foot} * ${unit}))` : `calc(${tall * 0.88} * ${unit})` }} className={`absolute left-1/2 w-auto max-w-[80%] -translate-x-1/2 object-contain object-bottom transition-opacity duration-500 ${ready ? "opacity-0" : ""}`} />
      <div ref={host} className={`absolute inset-0 cursor-grab transition-opacity duration-700 active:cursor-grabbing ${ready ? "" : "opacity-0"}`} aria-hidden="true" />
    </div>
  )
}
