import type { Metadata } from "next"
import PhotoHead from "@/components/store/photo-head"
import ShopWall from "@/components/store/shop-wall"
import CollectionSchema from "@/components/store/collection-schema"
import { getProducts, getReviews } from "@/lib/catalog"
import { ratingFor } from "@/lib/ratings"
import { pageMetadata } from "@/lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Inspired Perfumes in Pakistan | Shop BY12",
  description: "Shop all BY12 inspired perfumes in Pakistan. Compare 30ml and 50ml bottles, scent descriptions, current prices and stock. Cash on Delivery.",
  path: "/shop",
})

export default async function ShopPage() {
  const [all, { reviews }] = await Promise.all([getProducts(), getReviews()])
  const products = all.filter(p => !p.isTester)
  return (
    <>
      <CollectionSchema name="BY12 perfumes" path="/shop" products={products} />
      <PhotoHead title="All perfumes" path="/shop" wide="head-corridor-1408" phone="head-corridor-phone-780" focus="50% 30%" intro="Every bottle comes in 50ml for home and 30ml to carry. Choose a size on the card to see it." />
      <ShopWall products={products} ratings={Object.fromEntries(products.map(p => [p.id, ratingFor(reviews, p.id)]))} />
    </>
  )
}
