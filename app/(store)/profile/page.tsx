import AccountView from "@/components/store/account-view"
import { getProducts } from "@/lib/catalog"

export default async function ProfilePage() {
  return <AccountView products={await getProducts()} />
}
