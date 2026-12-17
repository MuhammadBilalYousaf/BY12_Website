"use client"

import { useEffect } from "react"
import { trackFormSnapshot, trackFormSubmission } from "@/lib/tracking"
import type { FormType } from "@/lib/visitor-profile"

// Catches typing in every other form on the site (reviews, sign up, track order, profile, blog
// newsletter...). Checkout, contact and tester request forms are tracked by their own pages.
const OWN_TRACKING = ["/checkout", "/contact", "/tester-request"]

function formTypeFor(form: HTMLFormElement): FormType | null {
  const path = window.location.pathname
  if (path.startsWith("/admin") || path.startsWith("/sign-in")) return null
  if (OWN_TRACKING.some(p => path.startsWith(p)) && !form.closest("footer")) return null
  if (form.closest("footer")) return null // footer newsletter is tracked in the footer itself
  const explicit = form.dataset.trackForm as FormType | undefined
  if (explicit) return explicit
  if (path.startsWith("/sign-up")) return "sign_up_form"
  if (path.startsWith("/track-order")) return "track_order_form"
  if (path.startsWith("/profile")) return "profile_form"
  if (form.closest("[role=dialog]") || /review/i.test(form.className + form.id)) return "review_form"
  if (form.querySelector("input[type=email]") && form.elements.length <= 3) return "newsletter"
  return "other_form"
}

function fieldsOf(form: HTMLFormElement) {
  const out: Record<string, string> = {}
  for (const el of Array.from(form.elements) as HTMLInputElement[]) {
    const key = el.name || el.id || el.getAttribute("aria-label") || el.placeholder
    if (!key || el.type === "password" || el.type === "hidden" || el.type === "submit" || el.type === "file") continue
    if ((el.type === "checkbox" || el.type === "radio") && !el.checked) continue
    out[key.slice(0, 40)] = el.value
  }
  return out
}

export default function FormAutoTracker() {
  useEffect(() => {
    const onInput = (e: Event) => {
      const form = (e.target as HTMLElement)?.closest?.("form") as HTMLFormElement | null
      if (!form) return
      const type = formTypeFor(form)
      if (type) trackFormSnapshot(type, fieldsOf(form))
    }
    const onSubmit = (e: Event) => {
      const form = e.target as HTMLFormElement
      const type = formTypeFor(form)
      if (!type) return
      const fields = fieldsOf(form)
      trackFormSubmission({ email: fields.email || "", name: fields.name, interactionType: type, fields })
    }
    document.addEventListener("input", onInput, true)
    document.addEventListener("change", onInput, true)
    document.addEventListener("submit", onSubmit, true)
    return () => {
      document.removeEventListener("input", onInput, true)
      document.removeEventListener("change", onInput, true)
      document.removeEventListener("submit", onSubmit, true)
    }
  }, [])
  return null
}
