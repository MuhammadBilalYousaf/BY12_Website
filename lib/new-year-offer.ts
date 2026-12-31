import type { Product, SizeVariant } from "@/lib/types"
import { variantPrice } from "@/lib/product-pricing"

// New Year offer: 40% off every full-size bottle (testers and deals excluded).
// Prices are discounted only while the offer runs; nothing in Firebase changes,
// so the normal prices come back by themselves at OFFER_ENDS_AT.
export const OFFER_PERCENT = 40
// 12:00 AM Pakistan time, on the night of 1 January 2027
export const OFFER_ENDS_AT = Date.parse("2027-01-02T00:00:00+05:00")
// Shown to customers; 11:59 PM avoids confusion about which night "12 AM" means
export const OFFER_ENDS_LABEL = "Friday 1 January, 11:59 PM"

export const isOfferActive = (now = Date.now()) => now < OFFER_ENDS_AT

type OfferVariant = SizeVariant & { newYearOffer?: boolean }

/** Product with the offer price on each size, or with the offer removed again when it is not active. */
export function applyOffer(product: Product, active = isOfferActive()): Product {
  if (product.isTester || product.isDeal || !product.sizeVariants?.length) return product
  const variants = product.sizeVariants as OfferVariant[]
  if (variants.every(variant => active ? variant.newYearOffer : !variant.newYearOffer)) return product
  return {
    ...product,
    sizeVariants: variants.map((variant): OfferVariant => {
      if (active) {
        // Keep an admin sale that is already cheaper than the offer
        const offer: OfferVariant = { ...variant, onSale: true, saleType: "percent", saleValue: OFFER_PERCENT, newYearOffer: true }
        return variantPrice(variant) < variantPrice(offer) ? variant : offer
      }
      if (!variant.newYearOffer) return variant
      const { newYearOffer, onSale, saleType, saleValue, ...normal } = variant
      return normal
    }),
  }
}

/** Current unit price of a size, or undefined when the product has no such size. */
export function currentSizePrice(product: Product, size: number | undefined, active: boolean) {
  if (product.isTester || product.isDeal) return undefined
  const variant = applyOffer(product, active).sizeVariants?.find(item => item.size === size)
  return variant && variantPrice(variant)
}
