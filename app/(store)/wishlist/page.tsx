import WishlistView from "@/components/store/wishlist-view"
import { getProducts } from "@/lib/catalog"

export default async function WishlistPage() {
  return <WishlistView products={await getProducts()} />
}
