"use client"

import { useEffect, useRef } from "react"
import { useNewYearOffer } from "@/lib/hooks/use-new-year-offer"

const COLORS = ["#ffd76a", "#fff3c4", "#ff5d5d", "#7cc7ff", "#c69bff", "#7df0b2"]
const TRAIL = 16

type Rocket = { x: number; y: number; vy: number; burstAt: number; color: string }
type Spark = { x: number; y: number; vx: number; vy: number; age: number; life: number; color: string; trail: number[] }

/** Fireworks behind the home hero text. Only drawn while the New Year offer runs and the hero is on screen. */
export default function NewYearFireworks() {
  const active = useNewYearOffer()
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext("2d")
    if (!active || !canvas || !ctx || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    let width = 0
    let height = 0
    let frame = 0
    let last = 0
    let nextLaunch = 0
    let rockets: Rocket[] = []
    let sparks: Spark[] = []

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5)
      width = canvas.clientWidth
      height = canvas.clientHeight
      canvas.width = width * ratio
      canvas.height = height * ratio
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.lineCap = "round"
      ctx.globalCompositeOperation = "lighter"
    }

    const launch = () => {
      const burstAt = height * (0.08 + Math.random() * (width < 768 ? 0.14 : 0.24))
      rockets.push({
        // On desktop, burst above the bottles and keep the heading readable
        x: width * (width < 1024 ? 0.08 + Math.random() * 0.84 : 0.52 + Math.random() * 0.44),
        y: height,
        // Just enough speed to reach the burst height against gravity
        vy: -Math.sqrt(2 * 260 * (height - burstAt)) * 1.03,
        burstAt,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
      })
    }

    const burst = (rocket: Rocket) => {
      const small = width < 768
      const count = small ? 70 : 100
      const speed = (small ? 190 : 300) * (0.8 + Math.random() * 0.4)
      const second = COLORS[Math.floor(Math.random() * COLORS.length)]
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2
        const v = speed * (i % 3 ? 0.85 + Math.random() * 0.15 : 0.45 + Math.random() * 0.15)
        sparks.push({
          x: rocket.x, y: rocket.y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v,
          age: 0, life: 1.7 + Math.random() * 0.9, color: i % 3 ? rocket.color : second, trail: [],
        })
      }
    }

    const draw = (time: number) => {
      const dt = Math.min((time - last) / 1000, 0.05)
      last = time
      ctx.clearRect(0, 0, width, height)

      if (time >= nextLaunch) {
        launch()
        if (Math.random() < 0.5) launch()
        nextLaunch = time + 650 + Math.random() * 650
      }

      rockets = rockets.filter((rocket) => {
        rocket.vy += 260 * dt
        rocket.y += rocket.vy * dt
        if (rocket.y <= rocket.burstAt || rocket.vy >= 0) {
          burst(rocket)
          return false
        }
        ctx.globalAlpha = 0.8
        ctx.strokeStyle = rocket.color
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(rocket.x, rocket.y)
        ctx.lineTo(rocket.x, rocket.y + 16)
        ctx.stroke()
        return true
      })

      ctx.lineWidth = 2.4
      sparks = sparks.filter((spark) => {
        spark.age += dt
        if (spark.age >= spark.life) return false
        spark.trail.push(spark.x, spark.y)
        if (spark.trail.length > TRAIL * 2) spark.trail.splice(0, 2)
        const drag = Math.exp(-1.5 * dt)
        spark.vx *= drag
        spark.vy = spark.vy * drag + 70 * dt
        spark.x += spark.vx * dt
        spark.y += spark.vy * dt
        ctx.globalAlpha = Math.min(1, 1.8 * (1 - spark.age / spark.life))
        ctx.strokeStyle = spark.color
        ctx.beginPath()
        ctx.moveTo(spark.trail[0], spark.trail[1])
        for (let i = 2; i < spark.trail.length; i += 2) ctx.lineTo(spark.trail[i], spark.trail[i + 1])
        ctx.lineTo(spark.x, spark.y)
        ctx.stroke()
        // Bright tip
        ctx.fillStyle = "#fff"
        ctx.fillRect(spark.x - 1.2, spark.y - 1.2, 2.4, 2.4)
        return true
      })
      ctx.globalAlpha = 1
      frame = requestAnimationFrame(draw)
    }

    const resizer = new ResizeObserver(resize)
    resizer.observe(canvas)
    // Stop drawing once the hero is scrolled away; browsers already pause hidden tabs
    const watcher = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting) {
        last = performance.now()
        frame = requestAnimationFrame(draw)
      }
    })
    watcher.observe(canvas)

    return () => {
      cancelAnimationFrame(frame)
      resizer.disconnect()
      watcher.disconnect()
    }
  }, [active])

  if (!active) return null
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
