"use client"

import { useSyncExternalStore } from "react"

const KEY = "by12-motion", EVENT = "by12-motion"

/** The shop moves by default. A visitor can pause all of it, and that choice is remembered. */
export const motionOn = () => document.documentElement.dataset.motion !== "off"

export function setMotion(on: boolean) {
  try { if (on) localStorage.removeItem(KEY); else localStorage.setItem(KEY, "off") } catch {}
  if (on) delete document.documentElement.dataset.motion; else document.documentElement.dataset.motion = "off"
  window.dispatchEvent(new Event(EVENT))
}

export function restoreMotion() {
  try { if (localStorage.getItem(KEY) === "off") setMotion(false) } catch {}
}

function subscribe(change: () => void) {
  window.addEventListener(EVENT, change)
  return () => window.removeEventListener(EVENT, change)
}

/** null until the page is running in the browser. */
export const useMotion = () => useSyncExternalStore<boolean | null>(subscribe, motionOn, () => null)
