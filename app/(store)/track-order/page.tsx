"use client"

import { useEffect, useState } from "react"
import { useAuth } from "@/lib/contexts"
import { api } from "@/lib/store-api"
import { readLastOrder, type StoreOrder } from "@/components/store/last-order"
import { OrderSummary, PaymentPanel, ReviewForms, StatusSteps } from "@/components/store/order-view"
import { Field, Problem } from "@/components/store/form-bits"

export default function TrackOrderPage() {
  const { user } = useAuth()
  const [id, setId] = useState("")
  const [contact, setContact] = useState("")
  const [found, setFound] = useState<{ order: StoreOrder; reviewed: string[]; contact: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function look(orderId: string, who: string) {
    setBusy(true); setError("")
    try { setFound({ ...(await api<{ order: StoreOrder; reviewed: string[] }>("/api/orders/track", { orderId, contact: who })), contact: who }); window.scrollTo({ top: 0 }) } catch (e) { setError((e as Error).message) }
    setBusy(false)
  }
  useEffect(() => {
    const asked = new URLSearchParams(location.search).get("order") || ""
    const last = readLastOrder()
    setId(asked || last?.order.orderId || "")
    if (last && (!asked || last.order.orderId === asked.toUpperCase())) { setContact(last.contact); if (asked) look(asked, last.contact) }
  }, [])
  useEffect(() => { if (user?.email) setContact(c => c || user.email) }, [user])

  if (found) return (
    <div className="wrap py-10 lg:py-14">
      <h1 className="display text-[clamp(2.25rem,1.5rem+3vw,4rem)]">Order {found.order.orderId}</h1>
      <button type="button" className="link mt-2 min-h-11" onClick={() => { setFound(null); setId("") }}>Look up another order</button>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <div><StatusSteps status={found.order.status} />{found.order.paymentAccount && <div className="mt-10"><PaymentPanel order={found.order} contact={found.contact} onChange={order => setFound({ ...found, order })} /></div>}<ReviewForms order={found.order} contact={found.contact} reviewed={found.reviewed} /></div>
        <OrderSummary order={found.order} />
      </div>
    </div>
  )
  return (
    <div className="wrap max-w-xl py-14 lg:py-20">
      <h1 className="display text-[clamp(2.5rem,1.7rem+3.2vw,4.5rem)]">Track an order</h1>
      <p className="mt-4 text-lg">See where your parcel is, send a payment screenshot or review a delivered perfume.</p>
      <form className="mt-8 grid gap-5" onSubmit={e => { e.preventDefault(); look(id, contact) }}>
        <Field label="Order number" name="orderId" required autoCapitalize="characters" autoComplete="off" placeholder="BY-" hint="It is in your confirmation email and on the page you saw after ordering." value={id} onChange={e => setId(e.target.value)} />
        <Field label="Mobile number or email" name="contact" required autoComplete="tel" hint="The one you used when you ordered." value={contact} onChange={e => setContact(e.target.value)} />
        <Problem>{error}</Problem>
        <button type="submit" className="btn btn-green" disabled={busy}>{busy ? "Looking…" : "Find my order"}</button>
      </form>
    </div>
  )
}
