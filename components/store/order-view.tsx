"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Check, Copy, Upload } from "lucide-react"
import { longDate } from "@/lib/dates"
import { PAYMENT_STATUS_LABEL } from "@/lib/store-settings"
import { api, shrinkImage, useUploadThing } from "@/lib/store-api"
import { rupees, splitName } from "@/lib/world"
import { whatsapp } from "@/lib/contact"
import type { StoreOrder } from "@/components/store/last-order"
import { Area, Field, Problem } from "@/components/store/form-bits"
import { Totals } from "@/components/store/totals"
import { WhatsApp } from "@/components/store/icons"

const STEPS = [["Pending", "Order received"], ["Processing", "Being packed"], ["Shipped", "On its way"], ["Completed", "Delivered"]] as const

export function StatusSteps({ status }: { status: string }) {
  if (status === "Cancelled") return <p className="border-l-4 border-destructive bg-[#fbeeec] p-4 font-semibold">This order was cancelled.</p>
  const at = Math.max(0, STEPS.findIndex(([s]) => s === status))
  return (
    <ol className="grid grid-cols-4">
      {STEPS.map(([s, label], i) => (
        <li key={s} aria-current={i === at ? "step" : undefined} className="relative pr-2">
          <span aria-hidden="true" className={`block h-1 ${i <= at ? "bg-gold" : "bg-stone-deep"}`} />
          <span className={`mt-3 block text-[.9375rem] leading-snug sm:text-base ${i === at ? "font-bold" : i < at ? "" : "text-quiet"}`}>{label}{i < at && <span className="sr-only">, done</span>}</span>
        </li>
      ))}
    </ol>
  )
}

function CopyRow({ label, value, mono = true }: { label: string; value: string; mono?: boolean }) {
  const [done, setDone] = useState(false)
  if (!value) return null
  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-2.5">
      <div className="min-w-0"><dt className="text-[.9375rem] text-quiet">{label}</dt><dd className={`break-words font-semibold ${mono ? "tabular-nums tracking-wide" : ""}`}>{value}</dd></div>
      <button type="button" aria-label={`Copy ${label.toLowerCase()}`} className="inline-flex min-h-11 shrink-0 items-center gap-2 px-2 font-medium" onClick={async () => { try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 2000) } catch {} }}>{done ? <Check size={18} /> : <Copy size={18} strokeWidth={1.6} />}<span aria-live="polite">{done ? "Copied" : "Copy"}</span></button>
    </div>
  )
}

export function PaymentPanel({ order, contact, onChange }: { order: StoreOrder; contact: string; onChange: (o: StoreOrder) => void }) {
  const a = order.paymentAccount
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState("")
  const [progress, setProgress] = useState(0)
  const { startUpload, isUploading } = useUploadThing("paymentProof", { onUploadProgress: setProgress, onUploadError: e => setError(e.message || "The upload did not finish. Please try again.") })
  if (!a) return null
  async function send(file?: File) {
    if (!file) return
    setError(""); setProgress(0)
    if (!file.type.startsWith("image/")) { setError("Choose a picture, such as a screenshot."); return }
    const ready = await shrinkImage(file)
    if (ready.size > 4 * 1024 * 1024) { setError("That picture is larger than 4MB. Please choose a smaller one."); return }
    const result = await startUpload([ready], { orderId: order.orderId, contact })
    if (input.current) input.current.value = ""
    if (result) onChange({ ...order, paymentStatus: "submitted", paymentNote: "", hasProof: true })
  }
  if (order.paymentStatus === "verified") return <p role="status" className="bg-green-soft p-5"><strong>Payment confirmed.</strong> We received {rupees(order.total)}.</p>
  if (order.status === "Cancelled") return null
  const sent = order.paymentStatus === "submitted"
  return (
    <section aria-labelledby="pay" className="border border-line bg-white p-5 sm:p-8">
      {sent ? (
        <div role="status"><h2 id="pay" className="subtitle">We have your receipt</h2><p className="mt-2">We are checking it against our account and will start packing once it matches.</p></div>
      ) : (
        <>
          <h2 id="pay" className="title">Send {rupees(order.total)}</h2>
          {order.paymentStatus === "rejected" && <div className="mt-4"><Problem><strong>We could not confirm your last receipt.</strong> {order.paymentNote || "It did not match a payment in our account."} Please send a new one.</Problem></div>}
          <div className={`mt-5 grid gap-8 ${a.qrUrl ? "sm:grid-cols-[13rem_1fr]" : ""}`}>
            {a.qrUrl && <div><a href={a.qrUrl} target="_blank" rel="noopener" className="block border border-line bg-white p-2"><Image src={a.qrUrl} alt={`QR code to pay ${a.accountTitle || a.label}`} width={384} height={384} unoptimized className="h-auto w-full" /></a><p className="mt-2 text-[.9375rem] text-quiet">Scan it, or open it to save it to your phone.</p></div>}
            <dl className="border-t border-line"><CopyRow label={a.kind === "bank" ? "Bank" : "Pay with"} value={a.label} mono={false} /><CopyRow label="Account name" value={a.accountTitle} mono={false} /><CopyRow label={a.kind === "wallet" ? "Mobile account" : "Account number"} value={a.accountNumber} /><CopyRow label="IBAN" value={a.iban} /><CopyRow label="Amount" value={String(order.total)} /></dl>
          </div>
          {a.instructions && <p className="mt-5 whitespace-pre-line">{a.instructions}</p>}
        </>
      )}
      <div className="mt-6">
        {!sent && <><h3 className="text-lg font-semibold">Then show us the transfer</h3><p>Upload a screenshot that shows the amount, date and transaction number.</p></>}
        <input ref={input} id="receipt" type="file" accept="image/*" className="peer sr-only" disabled={isUploading} onChange={e => send(e.target.files?.[0])} />
        <label htmlFor="receipt" className={`btn mt-4 w-full cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-green ${sent ? "btn-line" : "btn-green"} ${isUploading ? "pointer-events-none opacity-60" : ""}`}><Upload size={18} /><span aria-live="polite">{isUploading ? `Uploading ${progress}%` : sent ? "Send a different screenshot" : "Upload payment screenshot"}</span></label>
        <div className="mt-3"><Problem>{error}</Problem></div>
        {!sent && <p className="mt-3 text-[.9375rem] text-quiet">Not ready yet? You can come back to this from <Link href="/track-order" className="link">Track an order</Link> with your order number and mobile number.</p>}
      </div>
    </section>
  )
}

export function OrderSummary({ order }: { order: StoreOrder }) {
  return (
    <section aria-labelledby="items" className="self-start bg-muted p-6">
      <h2 id="items" className="subtitle">Your order</h2>
      <ul className="mt-4 grid gap-4">{order.items.map((i: any) => <li key={`${i.id}${i.selectedSize}`} className="flex items-center gap-4"><span className="h-[4.5rem] w-14 shrink-0 overflow-hidden rounded-sm bg-stone-deep">{i.imageUrl && <Image src={i.imageUrl} alt="" width={128} height={160} className="h-full w-full object-contain" />}</span><p className="min-w-0 flex-1"><strong>{splitName(i.name).name}</strong><br /><span className="text-quiet">{i.selectedSize ? `${i.selectedSize}ml, ` : ""}quantity {i.quantity}</span></p><span className="whitespace-nowrap font-semibold">{rupees(i.price * i.quantity)}</span></li>)}</ul>
      <div className="mt-6"><Totals q={order} /></div>
      <dl className="mt-6 grid gap-2 border-t border-stone-deep pt-5"><div><dt className="inline font-semibold">Payment: </dt><dd className="inline">{order.paymentMethod}{order.paymentStatus !== "cod" && `. ${PAYMENT_STATUS_LABEL[order.paymentStatus] || ""}`}</dd></div><div><dt className="inline font-semibold">Ordered: </dt><dd className="inline">{longDate(order.createdAt)}</dd></div>{order.city && <div><dt className="inline font-semibold">Delivery to: </dt><dd className="inline">{order.customerName}, {order.city}</dd></div>}</dl>
      <a href={whatsapp(`Hi BY12, I have a question about order ${order.orderId}.`)} target="_blank" rel="noopener" className="btn btn-line mt-6 w-full"><WhatsApp /> Ask about this order</a>
    </section>
  )
}

export function ReviewForms({ order, contact, reviewed }: { order: StoreOrder; contact: string; reviewed: string[] }) {
  const open = order.items.filter((i: any) => !i.dealId && !reviewed.includes(i.id)).filter((i: any, n: number, all: any[]) => all.findIndex(x => x.id === i.id) === n)
  if (order.status !== "Completed" || !open.length) return null
  return <section aria-labelledby="review" className="mt-12"><h2 id="review" className="title">How was it?</h2><div className="mt-6 grid gap-6">{open.map((i: any) => <ReviewForm key={i.id} item={i} order={order} contact={contact} />)}</div></section>
}

function ReviewForm({ item, order, contact }: { item: any; order: StoreOrder; contact: string }) {
  const [rating, setRating] = useState(0)
  const [name, setName] = useState(order.customerName.split(" ")[0])
  const [comment, setComment] = useState("")
  const [files, setFiles] = useState<File[]>([])
  const [state, setState] = useState<"idle" | "busy" | "done">("idle")
  const [error, setError] = useState("")
  const { startUpload } = useUploadThing("reviewPhoto", { onUploadError: () => {} })
  const title = splitName(item.name).name
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!rating) { setError("Choose a star rating."); return }
    setState("busy"); setError("")
    try {
      let images: string[] = []
      if (files.length) {
        const up = await startUpload(await Promise.all(files.map(f => shrinkImage(f))), { orderId: order.orderId, contact })
        if (!up) throw new Error("The photos did not upload. Try again, or send the review without them.")
        images = up.map(f => f.ufsUrl)
      }
      await api("/api/reviews", { orderId: order.orderId, contact, productId: item.id, rating, comment, name, images })
      setState("done")
    } catch (err) { setError((err as Error).message); setState("idle") }
  }
  if (state === "done") return <p role="status" className="bg-green-soft p-6">Thank you for reviewing {title}. It will appear once we have read it.</p>
  return (
    <form onSubmit={submit} data-track-form="review_form" className="grid gap-5 border border-line bg-white p-5 sm:p-8">
      <fieldset><legend className="subtitle">{title}</legend><div className="mt-2 flex">{[1, 2, 3, 4, 5].map(n => <label key={n} className="grid size-11 cursor-pointer place-items-center text-3xl leading-none has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-green"><input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} ${n === 1 ? "star" : "stars"}`} /><span aria-hidden="true" className={n <= rating ? "text-gold" : "text-stone-deep"}>★</span></label>)}</div></fieldset>
      <Area label="What did you think?" required value={comment} onChange={e => setComment(e.target.value)} />
      <div className="grid gap-5 sm:grid-cols-2"><Field label="Name to show" required value={name} onChange={e => setName(e.target.value)} /><Field label="Photos" optional type="file" accept="image/*" multiple hint="Up to 3" onChange={e => setFiles([...(e.target.files || [])].slice(0, 3))} /></div>
      <Problem>{error}</Problem>
      <button type="submit" disabled={state === "busy"} className="btn btn-green sm:justify-self-start">{state === "busy" ? "Sending…" : "Send review"}</button>
    </form>
  )
}
