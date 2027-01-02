import { useState, useEffect } from "react"
import { collection, query, onSnapshot, updateDoc, deleteDoc, doc, serverTimestamp, orderBy, setDoc, getDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"

export interface Coupon {
  id: string
  code: string
  discountType: "percentage" | "fixed"
  discountValue: number
  minPurchase: number
  maxDiscount: number
  usageLimit: number
  usedCount: number
  expiryDate: string
  isActive: boolean
  allowedEmails?: string[]
  usedByEmails?: string[]
  isPersonalized?: boolean
  influencerName?: string
  commissionType?: "percent" | "fixed"
  commissionValue?: number
  trackingOnly?: boolean
  clicks?: number
  clicksByDay?: Record<string, number>
  createdAt?: any
  updatedAt?: any
}

export function useCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const q = query(collection(db, "coupons"), orderBy("createdAt", "desc"))
    
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const couponsData = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as Coupon[]
        setCoupons(couponsData)
        setLoading(false)
      },
      (err) => {
        console.error("Error fetching coupons:", err)
        setError(err.message)
        setLoading(false)
      }
    )

    return () => unsubscribe()
  }, [])

  const addCoupon = async (couponData: Omit<Coupon, "id" | "createdAt" | "updatedAt" | "usedCount">) => {
    try {
      // Use coupon code as document ID (uppercase)
      const couponId = couponData.code.toUpperCase().trim().replace(/\s+/g, '_')
      
      // Check if coupon code already exists
      const existingCoupon = await getDoc(doc(db, "coupons", couponId))
      if (existingCoupon.exists()) {
        return { success: false, error: "Coupon code already exists" }
      }
      
      await setDoc(doc(db, "coupons", couponId), {
        ...couponData,
        code: couponData.code.toUpperCase().trim(),
        usedCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
      
      return { success: true, id: couponId }
    } catch (err: any) {
      console.error("Error adding coupon:", err)
      return { success: false, error: err.message }
    }
  }

  const updateCoupon = async (id: string, couponData: Partial<Coupon>) => {
    try {
      await updateDoc(doc(db, "coupons", id), {
        ...couponData,
        updatedAt: serverTimestamp(),
      })
      return { success: true }
    } catch (err: any) {
      console.error("Error updating coupon:", err)
      return { success: false, error: err.message }
    }
  }

  const deleteCoupon = async (id: string) => {
    try {
      await deleteDoc(doc(db, "coupons", id))
      return { success: true }
    } catch (err: any) {
      console.error("Error deleting coupon:", err)
      return { success: false, error: err.message }
    }
  }

  const toggleCouponStatus = async (id: string, isActive: boolean) => {
    return updateCoupon(id, { isActive })
  }

  return {
    coupons,
    loading,
    error,
    addCoupon,
    updateCoupon,
    deleteCoupon,
    toggleCouponStatus,
  }
}
