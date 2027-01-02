"use client"

import { useEffect, useMemo, useState } from "react"
import { generateReactHelpers } from "@uploadthing/react"
import { auth } from "@/lib/firebase"
import type { CartItem } from "@/lib/types"
import type { Quote } from "@/lib/server/orders"
import type { UploadRouter } from "@/app/api/uploadthing/core"

export const { useUploadThing } = generateReactHelpers<UploadRouter>()

/** Calls one of our own routes and throws a readable message when it fails. */
export async function api<T = any>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  const token = await auth?.currentUser?.getIdToken().catch(() => null)
  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  } catch { throw new Error("You seem to be offline. Check your connection and try again.") }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.")
  return data
}

export const orderLines = (items: CartItem[]) => items.map(i => ({
  productId: i.product.isDeal ? "" : i.product.id,
  dealId: i.product.isDeal ? i.product.dealId || i.product.id.replace(/^deal-/, "") : undefined,
  size: i.product.isDeal ? undefined : i.selectedSize,
  quantity: i.quantity,
}))

/** Live totals from the server. Keeps the last good total while a new one loads. */
export function useQuote(items: CartItem[], couponCode: string | null, email = "", advance = false, enabled = true) {
  const [quote, setQuote] = useState<Quote | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const body = useMemo(() => JSON.stringify({ items: orderLines(items), couponCode: couponCode || "", email, advance }), [items, couponCode, email, advance])
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!enabled || !items.length) { setQuote(null); setError(""); return }
    let live = true
    setLoading(true)
    const timer = setTimeout(() => {
      api<Quote>("/api/orders/quote", JSON.parse(body))
        .then(q => { if (live) { setQuote(q); setError("") } })
        .catch((e: Error) => { if (live) { setQuote(null); setError(e.message) } })
        .finally(() => { if (live) setLoading(false) })
    }, 350)
    return () => { live = false; clearTimeout(timer) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body, enabled, attempt])
  return { quote, error, loading, refresh: () => setAttempt(n => n + 1) }
}

/** Phone screenshots can be large. Shrinks them in the browser before upload. */
export async function shrinkImage(file: File, max = 1800): Promise<File> {
  if (!file.type.startsWith("image/") || file.size < 700_000) return file
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.round(bitmap.width * scale); canvas.height = Math.round(bitmap.height * scale)
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>(done => canvas.toBlob(done, "image/jpeg", 0.86))
    return blob && blob.size < file.size ? new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }) : file
  } catch { return file }
}
