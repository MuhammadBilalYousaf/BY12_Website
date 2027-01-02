"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { X } from "lucide-react"
import type { Order } from "@/lib/hooks/use-orders"
import { PAYMENT_STATUS_LABEL } from "@/lib/store-settings"
import { toWhatsApp } from "@/lib/phone"
import { rupees } from "@/lib/world"

type Result = { success: boolean; error?: string }
interface Props {
  isOpen: boolean
  onClose: () => void
  order: Order | null
  onUpdateStatus: (id: string, status: Order["status"]) => Promise<Result>
  onReviewPayment: (id: string, payment: "verified" | "rejected", note?: string) => Promise<Result>
}

const STATUSES: [Order["status"], string][] = [["Pending", "Order received"], ["Processing", "Being packed"], ["Shipped", "Shipped"], ["Completed", "Delivered"], ["Cancelled", "Cancelled"]]
const Row = ({ name, children, strong }: { name: string; children: React.ReactNode; strong?: boolean }) => (
  <div className={`flex justify-between gap-4 ${strong ? "border-t border-border pt-3 text-base font-semibold" : ""}`}><dt className={strong ? "" : "text-muted-foreground"}>{name}</dt><dd className="text-right">{children}</dd></div>
)

export default function OrderDetailsModal({ isOpen, onClose, order, onUpdateStatus, onReviewPayment }: Props) {
  const [status, setStatus] = useState<Order["status"]>("Pending")
  const [busy, setBusy] = useState("")
  const [error, setError] = useState("")
  const [rejecting, setRejecting] = useState(false)
  const [note, setNote] = useState("")

  useEffect(() => { if (order) { setStatus(order.status); setError(""); setRejecting(false); setNote("") } }, [order?.id, order?.status]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!isOpen) return
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    document.addEventListener("keydown", close)
    return () => document.removeEventListener("keydown", close)
  }, [isOpen, onClose])
  if (!isOpen || !order) return null

  async function run(name: string, action: () => Promise<Result>) {
    setBusy(name); setError("")
    const result = await action()
    setBusy("")
    if (!result.success) setError(result.error || "That did not work. Please try again.")
    else setRejecting(false)
  }

  const address = order.shippingAddress
  const code = order.couponCode || order.appliedCoupon
  const paidAhead = !!order.paymentStatus && order.paymentStatus !== "cod"
  const whatsapp = order.customerPhone ? toWhatsApp(order.customerPhone) : ""

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/50 p-3 sm:p-6" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div role="dialog" aria-modal="true" aria-labelledby="order-title" className="w-full max-w-4xl rounded-lg bg-card text-sm text-foreground">
        <div className="flex items-start justify-between gap-4 border-b border-border p-5 sm:px-7">
          <div>
            <h2 id="order-title" className="text-xl font-semibold">{order.customerName || "Order"}, {rupees(order.total)}</h2>
            <p className="mt-1 text-muted-foreground">{order.orderId}, {order.createdAt?.toDate?.()?.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="p-2 text-muted-foreground hover:text-foreground"><X size={22} /></button>
        </div>

        {error && <p role="alert" className="mx-5 mt-5 rounded border border-red-300 bg-red-50 p-3 text-red-800 sm:mx-7">{error}</p>}

        <div className="grid gap-8 p-5 sm:px-7 lg:grid-cols-[1fr_20rem]">
          <div className="space-y-8">
            <section>
              <h3 className="mb-3 text-base font-semibold">To pack</h3>
              <ul className="divide-y divide-border border-y border-border">
                {(order.items || []).map((item, i) => (
                  <li key={i} className="flex items-center gap-4 py-3">
                    {item.imageUrl ? <Image src={item.imageUrl} alt="" width={56} height={70} className="h-[70px] w-14 rounded bg-muted object-cover" /> : <span className="h-[70px] w-14 rounded bg-muted" />}
                    <div className="flex-1"><p className="font-medium">{item.name}</p><p className="text-muted-foreground">{item.selectedSize ? `${item.selectedSize}ml, ` : ""}quantity {item.quantity}</p></div>
                    <p className="font-medium">{rupees(item.price * item.quantity)}</p>
                  </li>
                ))}
              </ul>
              {order.note && <p className="mt-3 rounded bg-muted p-3"><span className="font-semibold">Customer note: </span>{order.note}</p>}
            </section>

            {paidAhead && (
              <section>
                <h3 className="mb-1 text-base font-semibold">Payment receipt</h3>
                <p className="mb-3 text-muted-foreground">{PAYMENT_STATUS_LABEL[order.paymentStatus!]}. {order.paymentStatus === "submitted" && `Check that ${rupees(order.total)} reached ${order.paymentMethod} before you approve it.`}{order.paymentStatus === "rejected" && order.paymentNote && `Reason sent: ${order.paymentNote}`}</p>
                {order.paymentProofUrl ? (
                  <a href={order.paymentProofUrl} target="_blank" rel="noopener noreferrer" className="block max-w-xs overflow-hidden rounded border border-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={order.paymentProofUrl} alt="Payment receipt sent by the customer. Opens full size." className="max-h-96 w-full bg-muted object-contain" />
                  </a>
                ) : <p className="rounded border border-dashed border-border p-4 text-muted-foreground">The customer has not sent a receipt yet.</p>}
                {(order.paymentProofs?.length || 0) > 1 && <p className="mt-2 text-muted-foreground">Earlier receipts: {order.paymentProofs!.filter(u => u !== order.paymentProofUrl).map((u, i) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="mr-2 text-primary underline">{i + 1}</a>)}</p>}
                {order.paymentStatus !== "verified" && order.status !== "Cancelled" && (
                  rejecting ? (
                    <div className="mt-4 max-w-md space-y-3">
                      <label className="block font-medium">What should the customer fix?
                        <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} maxLength={300} placeholder="The amount on the receipt does not match the order." className="mt-1 w-full rounded border border-border px-3 py-2 font-normal" />
                      </label>
                      <div className="flex gap-2">
                        <button disabled={!!busy} onClick={() => run("reject", () => onReviewPayment(order.id, "rejected", note))} className="rounded bg-red-700 px-4 py-2 font-semibold text-white disabled:opacity-50">{busy === "reject" ? "Sending" : "Send to customer"}</button>
                        <button onClick={() => setRejecting(false)} className="px-4 py-2">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 flex flex-wrap gap-2">
                      <button disabled={!!busy} onClick={() => run("verify", () => onReviewPayment(order.id, "verified"))} className="rounded bg-primary px-4 py-2 font-semibold text-white disabled:opacity-50">{busy === "verify" ? "Saving" : "Payment received"}</button>
                      {order.paymentProofUrl && <button disabled={!!busy} onClick={() => setRejecting(true)} className="rounded border border-border px-4 py-2 font-semibold">Receipt is wrong</button>}
                    </div>
                  )
                )}
              </section>
            )}
          </div>

          <div className="space-y-8">
            <section>
              <h3 className="mb-3 text-base font-semibold">Order status</h3>
              <select aria-label="Order status" value={status} onChange={e => setStatus(e.target.value as Order["status"])} className="w-full rounded border border-border bg-white px-3 py-2.5">
                {STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              <button disabled={!!busy || status === order.status} onClick={() => run("status", () => onUpdateStatus(order.id, status))} className="mt-2 w-full rounded bg-primary px-4 py-2.5 font-semibold text-white disabled:opacity-40">{busy === "status" ? "Saving" : "Save status"}</button>
              <p className="mt-2 text-muted-foreground">{status === "Cancelled" && order.status !== "Cancelled" ? "Cancelling puts the bottles back in stock. " : ""}{order.customerEmail ? "The customer gets an email about the change." : "This customer left no email, so tell them on WhatsApp."}</p>
            </section>
            <section>
              <h3 className="mb-2 text-base font-semibold">Deliver to</h3>
              <p>{order.customerName}<br />{address?.street}<br />{[address?.city, address?.state, address?.zipCode].filter(Boolean).join(", ")}</p>
              <p className="mt-2">{order.customerPhone && <><a href={`tel:${order.customerPhone}`} className="text-primary underline">{order.customerPhone}</a><br /></>}{order.customerEmail && <a href={`mailto:${order.customerEmail}`} className="break-all text-primary underline">{order.customerEmail}</a>}</p>
              {whatsapp && <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(`Assalam o alaikum ${order.customerName}, this is BY12 about your order ${order.orderId}.`)}`} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block rounded border border-border px-4 py-2 font-semibold">Message on WhatsApp</a>}
            </section>
            <section>
              <h3 className="mb-3 text-base font-semibold">Payment</h3>
              <dl className="space-y-2">
                <Row name="Method">{order.paymentMethod}</Row>
                <Row name="Subtotal">{rupees(order.subtotal)}</Row>
                {!!code && <Row name={`Code ${String(code).toUpperCase()}`}>{order.discount ? `-${rupees(order.discount)}` : "used"}</Row>}
                {!!order.advanceDiscount && <Row name="Paid in advance">-{rupees(order.advanceDiscount)}</Row>}
                {order.referralCode && order.referralCode !== String(code || "").toUpperCase() && <Row name="Came from link">{order.referralCode}</Row>}
                <Row name="Delivery">{order.shipping ? rupees(order.shipping) : "Free"}</Row>
                {!!order.tax && <Row name="Tax">{rupees(order.tax)}</Row>}
                <Row name={order.paymentStatus === "verified" ? "Paid" : paidAhead ? "Total" : "Collect in cash"} strong>{rupees(order.total)}</Row>
              </dl>
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
