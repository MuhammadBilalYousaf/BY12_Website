// Visitor tracking: everything a visitor does is merged into ONE profile per browser
// (Firestore "visitorProfiles", written by the server route /api/track).
// Events are queued and sent in small batches, so typing never creates duplicate records.
import type { FormType, TrackEvent } from "@/lib/visitor-profile"
import { SENSITIVE_FIELD } from "@/lib/visitor-profile"
import { getReferral } from "@/lib/referral"

const GUEST_ID_KEY = "guest_session_id"
const FLUSH_DELAY = 1500

export type TrackableFormType = FormType

let queue: TrackEvent[] = []
let timer: ReturnType<typeof setTimeout> | null = null
let listening = false

/** Stable visitor id for this browser. Kept after orders/forms so one person stays one record. */
export function getOrCreateGuestId(): string {
  if (typeof window === "undefined") return ""
  let id = localStorage.getItem(GUEST_ID_KEY)
  if (!id || !/^guest_[A-Za-z0-9_]{5,70}$/.test(id)) {
    id = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
    localStorage.setItem(GUEST_ID_KEY, id)
  }
  return id
}

/** Kept for old callers. The visitor id is intentionally NOT cleared any more. */
export function clearGuestId(): void {}

function payload(events: TrackEvent[]) {
  return JSON.stringify({
    visitorId: getOrCreateGuestId(),
    events,
    landingPage: window.location.pathname,
    referrer: document.referrer && !document.referrer.includes(window.location.host) ? document.referrer : undefined,
    refCode: getReferral()?.code,
  })
}

export function flushTracking(useBeacon = false) {
  if (typeof window === "undefined" || !queue.length) return
  const events = queue
  queue = []
  if (timer) { clearTimeout(timer); timer = null }
  const body = payload(events)
  if (useBeacon && navigator.sendBeacon) {
    navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }))
    return
  }
  fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {})
}

function enqueue(ev: TrackEvent, immediate = false) {
  if (typeof window === "undefined") return
  if (window.location.pathname.startsWith("/admin")) return
  if (!listening) {
    listening = true
    // send whatever was typed even if the visitor closes the tab
    window.addEventListener("pagehide", () => flushTracking(true))
    document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flushTracking(true) })
  }
  // keep only the latest snapshot of each form in the queue
  if (ev.type === "form" && !ev.submitted) {
    queue = queue.filter(q => !(q.type === "form" && q.form === ev.form && !q.submitted))
  }
  queue.push(ev)
  if (immediate) return flushTracking()
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => flushTracking(), FLUSH_DELAY)
}

// ---- forms ---------------------------------------------------------------

const formDrafts: Partial<Record<FormType, Record<string, string>>> = {}

function cleanFields(fields: Record<string, unknown>) {
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(fields || {})) {
    if (SENSITIVE_FIELD.test(k)) continue
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") out[k] = String(v)
  }
  return out
}

/** Save the whole form as it is right now (call on every change; it is batched). */
export function trackFormSnapshot(form: FormType, fields: Record<string, unknown>) {
  formDrafts[form] = { ...(formDrafts[form] || {}), ...cleanFields(fields) }
  enqueue({ type: "form", form, fields: { ...formDrafts[form]! } })
}

/** Old single-field API, now merged into the same draft. */
export async function trackFormFieldChange(
  _email: string,
  fieldName: string,
  fieldValue: string | number | boolean,
  interactionType: TrackableFormType,
  _customerId?: string,
  _guestSessionId?: string
): Promise<void> {
  trackFormSnapshot(interactionType, { [fieldName]: fieldValue })
}

export async function trackFormSubmission(options: {
  email: string
  name?: string
  interactionType: TrackableFormType
  messageId?: string
  customerId?: string
  guestSessionId?: string
  fields?: Record<string, unknown>
  [key: string]: unknown
}): Promise<void> {
  const form = options.interactionType
  const fields = { ...(formDrafts[form] || {}), ...cleanFields(options.fields || {}) }
  if (options.email) fields.email = options.email.toLowerCase()
  if (options.name) fields.name = options.name
  delete formDrafts[form]
  enqueue({ type: "form", form, fields, submitted: true, ref: options.messageId }, true)
}

export async function trackContactSubmission(email: string, name: string, messageId: string, _customerId?: string, _guestSessionId?: string): Promise<void> {
  return trackFormSubmission({ email, name, interactionType: "contact_form", messageId })
}

export async function trackNewsletter(email: string, converted: boolean, _guestSessionId?: string): Promise<void> {
  if (!email) return
  if (converted) return trackFormSubmission({ email, interactionType: "newsletter" })
  trackFormSnapshot("newsletter", { email: email.toLowerCase() })
}

// ---- other activity --------------------------------------------------------

export async function trackPageView(path: string, email?: string, customerId?: string): Promise<void> {
  if (email || customerId) enqueue({ type: "identify", email, userId: customerId })
  enqueue({ type: "page_view", path })
}

export async function trackProductView(productId: string, productName: string, _email?: string, _customerId?: string): Promise<void> {
  enqueue({ type: "product_view", productId, productName })
}

export async function trackCartOperation(
  _email: string,
  productName: string,
  productId: string,
  quantity: number,
  operationType: "cart_add" | "cart_remove",
  _customerId?: string,
  _guestSessionId?: string
): Promise<void> {
  enqueue({ type: "cart", op: operationType === "cart_add" ? "add" : "remove", productId, productName, quantity })
}

export async function trackSignUp(email: string, name: string, userId: string): Promise<void> {
  enqueue({ type: "account", action: "sign_up", email, name, userId }, true)
}

export async function trackSignIn(email: string, userId: string, name?: string): Promise<void> {
  enqueue({ type: "account", action: "sign_in", email, name, userId }, true)
}

export async function trackOrderCompletion(
  email: string,
  orderId: string,
  orderTotal: number,
  customerId?: string,
  paymentMethod?: string,
  _guestSessionId?: string
): Promise<void> {
  delete formDrafts.checkout
  enqueue({ type: "identify", email, userId: customerId })
  enqueue({ type: "order", orderId, total: orderTotal, paymentMethod }, true)
}

/** Old API: attach an email to this visitor. */
export async function linkGuestInteractionsToEmail(email: string, _guestId?: string): Promise<void> {
  if (email) enqueue({ type: "identify", email })
}
