"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
import { useAuth } from "./auth-context"
import { doc, setDoc, getDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import type { Product } from "@/lib/types"

interface WishlistContextType {
  wishlist: Product[]
  isLoading: boolean
  addItem: (product: Product) => Promise<void>
  removeItem: (productId: string) => Promise<void>
  isInWishlist: (productId: string) => boolean
  clearWishlist: () => Promise<void>
  wishlistCount: number
}

// Firestore refuses undefined values, so they are dropped first.
const save = (uid: string, items: Product[]) => setDoc(doc(db, "wishlists", uid), { userId: uid, items: JSON.parse(JSON.stringify(items)), updatedAt: new Date() })

const WishlistContext = createContext<WishlistContextType | undefined>(undefined)

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const [wishlist, setWishlist] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { user } = useAuth()

  // Load wishlist from Firestore or localStorage
  useEffect(() => {
    const loadWishlist = async () => {
      setIsLoading(true)
      try {
        if (user) {
          const guest: Product[] = JSON.parse(localStorage.getItem("wishlist") || "[]")
          localStorage.removeItem("wishlist")

          // Load from Firestore for authenticated users only
          const wishlistDoc = await getDoc(doc(db, "wishlists", user.id))
          const saved: Product[] = wishlistDoc.data()?.items || []
          const merged = [...saved, ...guest.filter(g => !saved.some(s => s.id === g.id))]
          setWishlist(merged)
          if (merged.length > saved.length) await save(user.id, merged)
        } else {
          // Load from localStorage for guests
          const localWishlist = localStorage.getItem("wishlist")
          if (localWishlist) {
            setWishlist(JSON.parse(localWishlist))
          } else {
            setWishlist([])
          }
        }
      } catch (error) {
        console.error("Error loading wishlist:", error)
      } finally {
        setIsLoading(false)
      }
    }

    loadWishlist()
  }, [user])

  // Save to localStorage for guests
  useEffect(() => {
    if (!user && wishlist.length > 0) {
      localStorage.setItem("wishlist", JSON.stringify(wishlist))
    }
  }, [wishlist, user])

  const addItem = async (product: Product) => {
    try {
      // Check if product already exists in wishlist
      if (wishlist.some(item => item.id === product.id)) {
        return
      }

      const newWishlist = [...wishlist, product]
      setWishlist(newWishlist)

      if (user) {
        await save(user.id, newWishlist)
      } else {
        // Save to localStorage for guest users
        localStorage.setItem("wishlist", JSON.stringify(newWishlist))
      }
    } catch (error) {
      console.error("Error adding to wishlist:", error)
    }
  }

  const removeItem = async (productId: string) => {
    try {
      const newWishlist = wishlist.filter((item) => item.id !== productId)
      setWishlist(newWishlist)

      if (user) {
        await save(user.id, newWishlist)
      } else {
        // Update localStorage for guest users
        localStorage.setItem("wishlist", JSON.stringify(newWishlist))
      }
    } catch (error) {
      console.error("Error removing from wishlist:", error)
    }
  }

  const isInWishlist = (productId: string) => {
    return wishlist.some((item) => item.id === productId)
  }

  const clearWishlist = async () => {
    try {
      setWishlist([])

      if (user) {
        await save(user.id, [])
      } else {
        localStorage.removeItem("wishlist")
      }
    } catch (error) {
      console.error("Error clearing wishlist:", error)
    }
  }

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        isLoading,
        addItem,
        removeItem,
        isInWishlist,
        clearWishlist,
        wishlistCount: wishlist.length,
      }}
    >
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (context === undefined) {
    throw new Error("useWishlist must be used within WishlistProvider")
  }
  return context
}