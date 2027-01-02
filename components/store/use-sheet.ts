"use client"

import { useEffect, useRef } from "react"

/** Keyboard and scroll behaviour for any panel that opens over the page. */
export function useSheet<T extends HTMLElement>(open: boolean, close: () => void) {
  const ref = useRef<T>(null)
  const closeRef = useRef(close)
  closeRef.current = close
  useEffect(() => {
    if (!open) return
    const before = document.activeElement as HTMLElement | null
    const overflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const controls = () => [...(ref.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex="0"]') || [])].filter(el => el.offsetParent !== null)
    if (!ref.current?.contains(document.activeElement)) controls()[0]?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); closeRef.current(); return }
      if (e.key !== "Tab") return
      const list = controls()
      if (!list.length) return
      const first = list[0], last = list[list.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
    }
    document.addEventListener("keydown", onKey)
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = overflow; before?.focus?.() }
  }, [open])
  return ref
}
