import { computeStatus, FORM_LABELS, SENSITIVE_FIELD, TrackEvent, VisitorProfile } from "./visitor-profile"

const SESSION_GAP = 30 * 60 * 1000
const MAX_TIMELINE = 60
const MAX_PAGES = 25

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "")
const email = (v: unknown) => {
  const e = str(v, 120).toLowerCase()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : ""
}

/** Merge a batch of events into one visitor profile (mutates p). */
export function applyEvents(p: VisitorProfile, events: TrackEvent[], now: number, refCode?: string) {
  const body = { refCode }
  if (now - (p.lastSeen || 0) > SESSION_GAP) p.visits = (p.visits || 0) + 1
  p.lastSeen = now
  if (!p.refCode && body?.refCode) p.refCode = str(body.refCode, 30).toUpperCase()
  p.timeline = p.timeline || []

  const log = (type: string, label: string) => {
    const last = p.timeline![p.timeline!.length - 1]
    // collapse repeated identical entries (e.g. typing in the same form)
    if (last && last.type === type && last.label === label && now - last.at < SESSION_GAP) { last.at = now; return }
    p.timeline!.push({ at: now, type, label })
  }

  const identify = (e: { email?: string; name?: string; phone?: string; city?: string; userId?: string }) => {
    const em = email(e.email); if (em) p.email = em
    const nm = str(e.name, 80); if (nm) p.name = nm
    const ph = str(e.phone, 30); if (ph) p.phone = ph
    const ct = str(e.city, 60); if (ct) p.city = ct
    const uid = str(e.userId, 128); if (uid) p.userId = uid
  }

  for (const ev of events) {
    switch (ev?.type) {
      case "page_view": {
        const path = str(ev.path, 200)
        if (!path || path.startsWith("/admin")) break
        p.pageViews = (p.pageViews || 0) + 1
        p.lastPage = path
        p.recentPages = [...(p.recentPages || []), { path, at: now }].slice(-MAX_PAGES)
        break
      }
      case "product_view": {
        const id = str(ev.productId, 80).replace(/[./]/g, "_"); if (!id) break
        p.products = p.products || {}
        const cur = p.products[id] || { name: str(ev.productName, 120), views: 0, lastAt: now }
        p.products[id] = { name: str(ev.productName, 120) || cur.name, views: cur.views + 1, lastAt: now }
        log("product", `Viewed ${p.products[id].name}`)
        break
      }
      case "cart": {
        const id = str(ev.productId, 80).replace(/[./]/g, "_"); if (!id) break
        p.cart = p.cart || {}
        const name = str(ev.productName, 120)
        p.cart[id] = { name, quantity: Math.max(0, Number(ev.quantity) || 0), inCart: ev.op === "add", at: now }
        log("cart", `${ev.op === "add" ? "Added to cart" : "Removed from cart"}: ${name}`)
        break
      }
      case "form": {
        const form = ev.form
        if (!FORM_LABELS[form]) break
        p.forms = p.forms || {}
        const cur = p.forms[form] || { fields: {}, status: "draft" as const, startedAt: now, updatedAt: now }
        // A new draft after a sent form starts fresh, the old values stay in the timeline
        if (cur.status === "submitted" && !ev.submitted && now - (cur.submittedAt || 0) > 60_000) {
          cur.status = "draft"; cur.fields = {}; cur.startedAt = now
        }
        for (const [k, v] of Object.entries(ev.fields || {}).slice(0, 30)) {
          if (SENSITIVE_FIELD.test(k)) continue
          const val = str(v, k === "message" ? 2000 : 300)
          if (val) cur.fields[k.slice(0, 40)] = val
          else delete cur.fields[k.slice(0, 40)]
        }
        cur.updatedAt = now
        if (ev.submitted) {
          cur.status = "submitted"; cur.submittedAt = now; cur.submissions = (cur.submissions || 0) + 1
          if (ev.ref) cur.lastRef = str(ev.ref, 80)
          log("form_sent", `Sent ${FORM_LABELS[form]}`)
        } else {
          log("form_draft", `Filling ${FORM_LABELS[form]}`)
        }
        p.forms[form] = cur
        const f = cur.fields
        identify({
          email: f.email,
          name: f.name || [f.firstName, f.lastName].filter(Boolean).join(" "),
          phone: f.phone || f.phoneNumber || f.whatsapp,
          city: f.city,
        })
        break
      }
      case "identify":
        identify(ev)
        break
      case "account": {
        identify({ email: ev.email, name: ev.name, userId: ev.userId })
        p.account = p.account || {}
        if (ev.action === "sign_up") { p.account.signedUpAt = now; log("account", "Created an account") }
        else { p.account.lastSignInAt = now; log("account", "Signed in") }
        break
      }
      case "order": {
        const orderId = str(ev.orderId, 60); if (!orderId) break
        p.orders = p.orders || []
        if (!p.orders.some(o => o.orderId === orderId)) {
          p.orders.push({ orderId, total: Number(ev.total) || 0, paymentMethod: str(ev.paymentMethod, 40) || undefined, at: now })
          p.totalSpent = p.orders.reduce((s, o) => s + o.total, 0)
          log("order", `Placed order ${orderId} (Rs. ${Number(ev.total) || 0})`)
        }
        // checkout finished: its draft is no longer "abandoned"
        if (p.forms?.checkout) { p.forms.checkout.status = "submitted"; p.forms.checkout.submittedAt = now }
        // ordered items have left the cart
        if (p.cart) for (const c of Object.values(p.cart)) c.inCart = false
        break
      }
    }
  }

  p.timeline = p.timeline.slice(-MAX_TIMELINE)
  p.status = computeStatus(p)
  p.timeline = p.timeline.slice(-MAX_TIMELINE)
  p.status = computeStatus(p)
  return p
}
