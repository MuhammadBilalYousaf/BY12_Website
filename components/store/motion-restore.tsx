"use client"

import { useEffect } from "react"
import { restoreMotion } from "@/lib/motion"

export default function MotionRestore() {
  useEffect(restoreMotion, [])
  return null
}
