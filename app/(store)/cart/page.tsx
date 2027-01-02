import CartView from "@/components/store/cart-view"
import { getProducts } from "@/lib/catalog"
import { getPublicSettings } from "@/lib/server/settings"

export default async function CartPage() {
  const [products, s] = await Promise.all([getProducts(), getPublicSettings()])
  return <CartView freeOver={s.freeShippingOver} testers={products.filter(p => p.isTester && (p.testerQuantity || 0) > 0)} />
}
