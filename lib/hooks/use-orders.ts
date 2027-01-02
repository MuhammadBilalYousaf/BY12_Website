import { useEffect, useState } from "react"
import { collection, onSnapshot, orderBy, query } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { api } from "@/lib/store-api"

export interface OrderItem {
  id: string
  name: string
  price: number
  quantity: number
  imageUrl?: string
  brand?: string
  selectedSize?: number
  selectedPrice?: number
}

export interface Order {
  id: string
  orderId: string
  userId?: string
  customerName: string
  customerEmail: string
  customerPhone?: string
  shippingAddress: { street: string; city: string; state: string; zipCode: string; country: string }
  items: OrderItem[]
  subtotal: number
  shipping: number
  tax?: number
  total: number
  status: "Pending" | "Processing" | "Shipped" | "Completed" | "Cancelled"
  paymentMethod: string
  paymentStatus?: "cod" | "awaiting_proof" | "submitted" | "verified" | "rejected"
  paymentProofUrl?: string
  paymentProofs?: string[]
  paymentNote?: string
  advanceDiscount?: number
  note?: string
  couponCode?: string | null
  discount?: number
  referralCode?: string | null
  appliedCoupon?: string | null // older orders
  createdAt: any
  updatedAt?: any
}

/** Admin only. Orders are created and changed by the server, never by the browser. */
export function useOrders() {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => onSnapshot(
    query(collection(db, "orders"), orderBy("createdAt", "desc")),
    snapshot => { setOrders(snapshot.docs.map(d => ({ ...d.data(), id: d.id })) as Order[]); setLoading(false) },
    err => { setError(err.message); setLoading(false) },
  ), [])

  const change = (body: object) => api("/api/admin/orders", body, "PATCH")
    .then(() => ({ success: true as const }))
    .catch((e: Error) => ({ success: false as const, error: e.message }))
  const updateOrderStatus = (id: string, status: Order["status"]) => change({ id, status })
  const reviewPayment = (id: string, payment: "verified" | "rejected", note = "") => change({ id, payment, note })

  const count = (status: Order["status"]) => orders.filter(o => o.status === status).length
  const getOrderStats = () => ({
    pending: count("Pending"), processing: count("Processing"), shipped: count("Shipped"), completed: count("Completed"), cancelled: count("Cancelled"),
    receipts: orders.filter(o => o.paymentStatus === "submitted" && o.status !== "Cancelled").length,
    totalRevenue: orders.filter(o => o.status === "Completed").reduce((sum, o) => sum + (o.total || 0), 0),
  })

  return { orders, loading, error, updateOrderStatus, reviewPayment, getOrderStats }
}
