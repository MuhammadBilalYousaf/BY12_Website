"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { doc, getDoc } from "firebase/firestore"
import { Lock } from "lucide-react"
import { db } from "@/lib/firebase"
import { useAuth, useCart } from "@/lib/contexts"
import { recordEcommerce, recordOrderResult } from "@/lib/google-analytics"
import { CITY_LIST, PROVINCES, provinceOf } from "@/lib/pakistan"
import { normalizePkMobile } from "@/lib/phone"
import { clearReferral, getReferral } from "@/lib/referral"
import { api, orderLines, useQuote } from "@/lib/store-api"
import { clearGuestId, getOrCreateGuestId, linkGuestInteractionsToEmail, trackFormSnapshot, trackOrderCompletion } from "@/lib/tracking"
import { rupees, splitName } from "@/lib/world"
import { EmptyBag } from "@/components/store/cart-view"
import { Choice, Field, Area, Problem } from "@/components/store/form-bits"
import { lineKey, LinePhoto } from "@/components/store/line-item"
import { CouponBox, Totals } from "@/components/store/totals"
import { saveLastOrder } from "@/components/store/last-order"

interface Props { codEnabled: boolean; codNote: string; advancePercent: number; accounts: { id: string; label: string; kind: string }[] }
const EMPTY = { name: "", phone: "", email: "", address: "", city: "", province: "", postalCode: "", note: "" }
type Form = typeof EMPTY

function check(f: Form) {
  const e: Partial<Record<keyof Form, string>> = {}
  if (f.name.trim().length < 2) e.name = "Enter your full name."
  if (!normalizePkMobile(f.phone)) e.phone = "Enter a Pakistani mobile number, for example 0300 1234567."
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) e.email = "That email address does not look right."
  if (f.address.trim().length < 6) e.address = "Enter the house, street and area."
  if (!f.city.trim()) e.city = "Enter your city."
  if (!f.province) e.province = "Choose your province."
  return e
}

export default function CheckoutForm({ codEnabled, codNote, advancePercent, accounts }: Props) {
  const router = useRouter()
  const { user } = useAuth()
  const { items, couponCode, clearCart, isLoading } = useCart()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({})
  const [method, setMethod] = useState(codEnabled ? "cod" : accounts[0]?.id || "")
  const [busy, setBusy] = useState(false)
  const [placed, setPlaced] = useState(false)
  const [problem, setProblem] = useState("")
  const orderKey = useRef("")
  const begun = useRef(false)
  const typed = useRef(false)
  const advance = method !== "cod" && !!method
  const goodEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email) ? form.email.toLowerCase() : ""
  const { quote, error: quoteError, loading, refresh } = useQuote(items, couponCode, goodEmail || user?.email || "", advance, !isLoading && !placed)

  useEffect(() => { if (!isLoading && items.length && !begun.current) begun.current = recordEcommerce("begin_checkout", items) }, [items, isLoading])
  useEffect(() => {
    if (!user) return
    getDoc(doc(db, "users", user.id)).then(snap => {
      if (typed.current) return
      const p = snap.data() || {}
      const a = p.addresses?.find((x: any) => x.isDefault) || p.addresses?.[0] || {}
      const name = `${a.firstName || ""} ${a.lastName || ""}`.trim()
      setForm(f => ({ ...f, name: name || p.name || user.name || "", email: user.email, phone: a.phone || p.phone || "", address: a.street || "", city: a.city || "", province: PROVINCES.find(x => x.toLowerCase() === (a.state || "").toLowerCase()) || provinceOf(a.city || ""), postalCode: a.zipCode || "" }))
    }).catch(() => {})
  }, [user])

  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const key = e.target.name as keyof Form
    typed.current = true
    const next = { ...form, [key]: e.target.value }
    if (key === "city") next.province = provinceOf(next.city) || form.province
    setForm(next)
    setErrors(x => ({ ...x, [key]: undefined, ...(key === "city" && next.province ? { province: undefined } : {}) }))
    const [firstName, ...last] = next.name.trim().split(/\s+/)
    trackFormSnapshot("checkout", { ...next, firstName, lastName: last.join(" ") })
  }
  const blur = (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const key = e.target.name as keyof Form
    if (e.target.value) setErrors(x => ({ ...x, [key]: check(form)[key] }))
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (busy) return
    const found = check(form)
    setErrors(found); setProblem("")
    const first = Object.keys(found)[0]
    if (first) { document.getElementById(`co-${first}`)?.focus(); return }
    if (!quote) { setProblem(quoteError || "Your total is still loading. Please try again in a moment."); return }
    setBusy(true)
    orderKey.current ||= crypto.randomUUID()
    try {
      const { order, contact } = await api("/api/orders", { ...form, items: orderLines(items), paymentMethod: method, couponCode: quote.couponCode || "", referralCode: getReferral()?.code || "", expectedTotal: quote.total, orderKey: orderKey.current })
      saveLastOrder({ order, contact })
      setPlaced(true)
      recordOrderResult({ success: true, orderId: order.orderId }, items, { discount: quote.discount + quote.advanceDiscount, shipping: quote.shipping, tax: 0 })
      const email = goodEmail || user?.email || ""
      const guest = user ? undefined : getOrCreateGuestId()
      if (email) {
        trackOrderCompletion(email, order.orderId, order.total, user?.id, order.paymentMethod, guest).catch(() => {})
        if (!user) { linkGuestInteractionsToEmail(email, guest).catch(() => {}); clearGuestId() }
      }
      clearReferral()
      router.push("/order-confirmation")
      clearCart()
    } catch (err) {
      // A refused order was never saved, so the next try gets a new key. A lost connection keeps the key.
      const message = (err as Error).message
      if (!/offline/.test(message)) orderKey.current = ""
      setProblem(message); refresh(); setBusy(false)
    }
  }

  if (isLoading || placed) return <div className="wrap min-h-[60vh] py-16" aria-busy="true"><p role="status">{placed ? "Your order is in. One moment…" : <span className="sr-only">Loading checkout</span>}</p></div>
  if (!items.length) return <EmptyBag />
  const input = (key: keyof Form) => ({ id: `co-${key}`, name: key, value: form[key], onChange: set, onBlur: blur, error: errors[key] })
  const option = "flex cursor-pointer items-start gap-4 border-b border-line p-5 transition-colors last:border-0 has-[:checked]:bg-green-soft has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-green"
  const summary = (
    <>
      <ul className="grid gap-4">{items.map(i => <li key={lineKey(i)} className="flex items-center gap-4"><LinePhoto item={i} className="w-14" /><p className="min-w-0 flex-1"><strong>{splitName(i.product.name).name}</strong><br /><span className="text-quiet">{i.selectedSize && !i.product.isDeal ? `${i.selectedSize}ml, ` : ""}quantity {i.quantity}</span></p><p className="whitespace-nowrap font-semibold">{rupees((i.selectedPrice ?? i.product.price) * i.quantity)}</p></li>)}</ul>
      <div className="mt-6"><CouponBox quote={quote} /></div>
      <div className={`mt-6 ${loading ? "opacity-50" : ""}`} aria-live="polite">{quote ? <Totals q={quote} /> : !quoteError && <p>Working out your total…</p>}</div>
    </>
  )
  return (
    <div className="lg:bg-[linear-gradient(90deg,var(--ground)_58%,var(--muted)_58%)]">
      <form onSubmit={submit} noValidate className="wrap grid gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-24 lg:py-14">
        <div className="min-w-0">
          <h1 className="display text-[clamp(2.5rem,1.7rem+3vw,4rem)]">Checkout</h1>
          {!user && <p className="mt-2">No account needed. <Link href="/sign-in?redirect=/checkout" className="link">Sign in</Link> if you have one.</p>}
          <details className="mt-6 border-y border-line lg:hidden"><summary className="flex min-h-14 items-center justify-between font-semibold">Your order<span>{quote ? rupees(quote.total) : "…"}</span></summary><div className="pb-6">{summary}</div></details>

          <fieldset className="mt-9"><legend className="subtitle">Who is it for?</legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <Field wrap="sm:col-span-2" label="Full name" autoComplete="name" {...input("name")} />
              <Field label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0300 1234567" hint="The rider calls this number." {...input("phone")} />
              <Field label="Email" optional type="email" autoComplete="email" hint="For your receipt and updates." {...input("email")} />
            </div>
          </fieldset>

          <fieldset className="mt-10"><legend className="subtitle">Where should we deliver?</legend>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <Field wrap="sm:col-span-2" label="Address" autoComplete="street-address" placeholder="House, street and area" {...input("address")} />
              <Field label="City" autoComplete="address-level2" list="cities" {...input("city")} />
              <datalist id="cities">{CITY_LIST.map(c => <option key={c} value={c} />)}</datalist>
              <Choice label="Province" autoComplete="address-level1" id="co-province" name="province" value={form.province} onChange={set} error={errors.province}><option value="">Choose</option>{PROVINCES.map(p => <option key={p}>{p}</option>)}</Choice>
              <Field label="Postal code" optional inputMode="numeric" autoComplete="postal-code" {...input("postalCode")} />
              <Area wrap="sm:col-span-2" rows={2} label="Note for the rider or gift message" optional {...input("note")} />
            </div>
          </fieldset>

          <fieldset className="mt-10"><legend className="subtitle">How would you like to pay?</legend>
            {!codEnabled && !accounts.length ? <p className="mt-4">Online ordering is paused. Please <Link href="/contact" className="link">contact us</Link> to order.</p> : (
              <div className="mt-4 border border-line bg-white">
                {codEnabled && <label className={option}><input type="radio" name="method" value="cod" checked={method === "cod"} onChange={() => setMethod("cod")} className="mt-1 size-5 accent-[var(--green)]" /><span><strong>Cash on delivery</strong><br />{codNote}</span></label>}
                {accounts.map(a => <label key={a.id} className={option}><input type="radio" name="method" value={a.id} checked={method === a.id} onChange={() => setMethod(a.id)} className="mt-1 size-5 accent-[var(--green)]" /><span><strong>{a.label}</strong>{advancePercent > 0 && <span className="ml-2 font-semibold text-gold-ink">Save {advancePercent}%</span>}<br />Pay in advance. You get the {a.kind === "qr" ? "QR code" : "account details"} on the next page and upload a screenshot there.</span></label>)}
              </div>
            )}
          </fieldset>

          <div className="mt-8 grid gap-4"><Problem>{problem || quoteError}</Problem>
            <button type="submit" disabled={busy || !method} className="btn btn-green min-h-14 w-full text-lg">{busy ? "Placing your order…" : `Place order${quote ? `, ${rupees(quote.total)}` : ""}`}</button>
            <p className="flex items-start gap-2 text-[.9375rem] text-quiet"><Lock size={16} className="mt-1 shrink-0" aria-hidden="true" /><span>{advance ? "You pay after this step. " : "You pay nothing now. "}By ordering you agree to our <Link href="/terms" className="link">terms</Link> and <Link href="/refund" className="link">returns policy</Link>.</span></p>
          </div>
        </div>
        <aside aria-label="Your order" className="hidden self-start lg:sticky lg:top-28 lg:block"><h2 className="subtitle mb-5">Your order</h2>{summary}</aside>
      </form>
    </div>
  )
}
