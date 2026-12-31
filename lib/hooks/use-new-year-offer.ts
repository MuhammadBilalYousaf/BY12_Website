"use client"

import { useSyncExternalStore } from "react"
import { isOfferActive, OFFER_ENDS_AT } from "@/lib/new-year-offer"

function subscribe(onChange: () => void) {
  const timer = setTimeout(onChange, Math.min(Math.max(0, OFFER_ENDS_AT - Date.now()) + 50, 2 ** 31 - 1))
  // Phones pause timers in the background, so check again when the page is reopened
  document.addEventListener("visibilitychange", onChange)
  return () => {
    clearTimeout(timer)
    document.removeEventListener("visibilitychange", onChange)
  }
}

const snapshot = () => isOfferActive()

/** True while the New Year offer runs; flips to false on open pages the moment it ends. */
export function useNewYearOffer() {
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}
