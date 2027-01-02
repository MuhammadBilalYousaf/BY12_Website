"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { doc, getDoc, setDoc } from "firebase/firestore"
import { useAuth } from "./auth-context"
import { db } from "@/lib/firebase"
import { trackCartOperation, getOrCreateGuestId } from "@/lib/tracking"
import type { CartItem, Product } from "@/lib/types"
import { recordEcommerce } from "@/lib/google-analytics"
import { defaultSelection } from "@/lib/product-pricing"

interface CartContextType {
  items: CartItem[]
  addItem: (product: Product, quantity?: number, selectedSize?: number, selectedPrice?: number) => void
  removeItem: (productId: string, selectedSize?: number) => void
  updateQuantity: (productId: string, quantity: number, selectedSize?: number) => void
  clearCart: () => void
  /** Shown while browsing. The server works out the real total at checkout. */
  total: number
  itemCount: number
  isLoading: boolean
  couponCode: string | null
  setCouponCode: (code: string | null) => void
  isOpen: boolean
  setOpen: (open: boolean) => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)
const MAX = 20
const same = (item: CartItem, id: string, size?: number) => item.product.id === id && item.selectedSize === size

/** Only what the bag shows is saved, so stored carts stay small. */
const slim = (p: Product): Product => JSON.parse(JSON.stringify({
  id: p.id, name: p.name, brand: p.brand, category: p.category, price: p.price, imageUrl: p.imageUrl, media: p.media, tone: p.tone, fragranceLine: p.fragranceLine,
  isTester: p.isTester, testerSize: p.testerSize, size: p.size, isDeal: p.isDeal, dealId: p.dealId, includedItems: p.includedItems,
  sizeVariants: p.sizeVariants?.map(v => ({ size: v.size, price: v.price, stock: v.stock, onSale: v.onSale, saleType: v.saleType, saleValue: v.saleValue, images: v.images?.slice(0, 1) })),
}))

function readLocal(): { items: CartItem[]; coupon: string | null } {
  try {
    const items = JSON.parse(localStorage.getItem("cart") || "[]")
    return { items: Array.isArray(items) ? items.filter(i => i?.product?.id && i.quantity > 0) : [], coupon: localStorage.getItem("applied_coupon") }
  } catch { return { items: [], coupon: null } }
}

function merge(a: CartItem[], b: CartItem[]) {
  const out = [...a]
  for (const item of b) {
    const i = out.findIndex(x => same(x, item.product.id, item.selectedSize))
    if (i < 0) out.push(item)
    else out[i] = { ...out[i], quantity: out[i].product.isTester ? 1 : Math.min(MAX, Math.max(out[i].quantity, item.quantity)) }
  }
  return out
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [couponCode, setCoupon] = useState<string | null>(null)
  const [isLoading, setLoading] = useState(true)
  const [isOpen, setOpen] = useState(false)
  const { user, loading: authLoading } = useAuth()
  const ready = useRef(false)

  useEffect(() => {
    if (authLoading) return
    let live = true
    ready.current = false
    const local = readLocal()
    const finish = (next: CartItem[], coupon: string | null) => {
      if (!live) return
      setItems(next); setCoupon(coupon); setLoading(false); ready.current = true
    }
    if (!user) { finish(local.items, local.coupon); return () => { live = false } }
    // A guest who signs in keeps what they already put in the bag.
    getDoc(doc(db, "carts", user.id))
      .then(snap => {
        const saved = snap.data()
        localStorage.removeItem("cart"); localStorage.removeItem("applied_coupon"); localStorage.removeItem("cart_discount")
        finish(merge(saved?.items || [], local.items), local.coupon || saved?.appliedCoupon || null)
      })
      .catch(() => finish(local.items, local.coupon))
    return () => { live = false }
  }, [user, authLoading])

  useEffect(() => {
    if (!ready.current) return
    if (user) {
      const timer = setTimeout(() => {
        setDoc(doc(db, "carts", user.id), { userId: user.id, items: JSON.parse(JSON.stringify(items)), appliedCoupon: couponCode, updatedAt: new Date() }).catch(() => {})
      }, 600)
      return () => clearTimeout(timer)
    }
    try {
      localStorage.setItem("cart", JSON.stringify(items))
      if (couponCode) localStorage.setItem("applied_coupon", couponCode)
      else localStorage.removeItem("applied_coupon")
    } catch {}
  }, [items, couponCode, user])

  const track = useCallback((product: Product, quantity: number, type: "cart_add" | "cart_remove") => {
    trackCartOperation(user?.email || "", product.name, product.id, quantity, type, user?.id, user ? undefined : getOrCreateGuestId()).catch(() => {})
  }, [user])

  const addItem = useCallback((product: Product, quantity = 1, size?: number, price?: number) => {
    const picked = defaultSelection(product, size)
    const selectedSize = product.isDeal ? undefined : size ?? picked.size
    const selectedPrice = price ?? picked.price
    const count = product.isTester ? 1 : quantity
    setItems(current => {
      const existing = current.find(i => same(i, product.id, selectedSize))
      if (existing) return product.isTester ? current : current.map(i => (i === existing ? { ...i, product: slim(product), selectedPrice, quantity: Math.min(MAX, i.quantity + count) } : i))
      return [...current, { productId: product.id, product: slim(product), quantity: count, selectedSize, selectedPrice }]
    })
    recordEcommerce("add_to_cart", [{ product, quantity: count, selectedSize, selectedPrice }])
    track(product, count, "cart_add")
    setOpen(true)
  }, [track])

  const removeItem = useCallback((id: string, size?: number) => {
    const gone = items.find(i => same(i, id, size))
    if (!gone) return
    setItems(current => current.filter(i => !same(i, id, size)))
    recordEcommerce("remove_from_cart", [gone])
    track(gone.product, gone.quantity, "cart_remove")
  }, [items, track])

  const updateQuantity = useCallback((id: string, quantity: number, size?: number) => {
    if (quantity < 1) return removeItem(id, size)
    const item = items.find(i => same(i, id, size))
    if (!item) return
    const next = item.product.isTester ? 1 : Math.min(MAX, quantity)
    const change = next - item.quantity
    if (!change) return
    recordEcommerce(change > 0 ? "add_to_cart" : "remove_from_cart", [{ ...item, quantity: Math.abs(change) }])
    setItems(current => current.map(i => (same(i, id, size) ? { ...i, quantity: next } : i)))
  }, [items, removeItem])

  const clearCart = useCallback(() => { setItems([]); setCoupon(null) }, [])
  const setCouponCode = useCallback((code: string | null) => setCoupon(code), [])

  const value = useMemo(() => ({
    items, addItem, removeItem, updateQuantity, clearCart, couponCode, setCouponCode, isLoading, isOpen, setOpen,
    total: items.reduce((sum, i) => sum + (i.selectedPrice ?? i.product.price) * i.quantity, 0),
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
  }), [items, addItem, removeItem, updateQuantity, clearCart, couponCode, setCouponCode, isLoading, isOpen])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error("useCart must be used within a CartProvider")
  return context
}
