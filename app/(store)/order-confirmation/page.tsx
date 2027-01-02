"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { api } from "@/lib/store-api"
import { readLastOrder, saveLastOrder, type LastOrder } from "@/components/store/last-order"
import { OrderSummary, PaymentPanel, StatusSteps } from "@/components/store/order-view"
import { rupees } from "@/lib/world"

export default function OrderConfirmationPage() {
  const [data, setData] = useState<LastOrder | null | undefined>(undefined)
  useEffect(() => {
    const saved = readLastOrder()
    setData(saved)
    // Reopened later? Show what the store knows now.
    if (saved && Date.now() - new Date(saved.order.createdAt).getTime() > 60_000) api("/api/orders/track", { orderId: saved.order.orderId, contact: saved.contact }).then(r => { const next = { order: r.order, contact: saved.contact }; setData(next); saveLastOrder(next) }).catch(() => {})
  }, [])
  if (data === undefined) return <div className="min-h-[60vh]" aria-busy="true" />
  if (!data) return <div className="wrap py-20 text-center"><h1 className="title">No recent order on this device</h1><p className="mt-3">You can find any order with its number and your mobile number.</p><Link href="/track-order" className="btn btn-green mt-6">Track an order</Link></div>
  const { order, contact } = data
  const waiting = order.paymentAccount && ["awaiting_proof", "rejected"].includes(order.paymentStatus)
  return (
    <div className="wrap py-10 lg:py-16">
      <p className="text-lg">Thank you, {order.customerName.split(" ")[0]}.</p>
      <h1 className="display mt-1 text-[clamp(2.5rem,1.7rem+3.4vw,4.75rem)]">{waiting ? "One step left: your payment" : "We have your order"}</h1>
      <p className="mt-4 text-lg">Your order number is <strong className="whitespace-nowrap">{order.orderId}</strong>. Keep it to track your parcel.</p>
      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <div>
          {order.paymentAccount ? <PaymentPanel order={order} contact={contact} onChange={o => { setData({ order: o, contact }); saveLastOrder({ order: o, contact }) }} /> : <><StatusSteps status={order.status} /><p className="mt-8 text-lg">Please keep {rupees(order.total)} in cash ready. The rider will call you before delivery, usually within 3 to 5 working days.</p></>}
          {order.paymentAccount && !waiting && <div className="mt-10"><StatusSteps status={order.status} /></div>}
          <div className="mt-8 flex flex-wrap gap-3"><Link href={`/track-order?order=${encodeURIComponent(order.orderId)}`} className="btn btn-line">Track this order</Link><Link href="/shop" className="btn btn-line">Back to the perfumes</Link></div>
        </div>
        <OrderSummary order={order} />
      </div>
    </div>
  )
}
