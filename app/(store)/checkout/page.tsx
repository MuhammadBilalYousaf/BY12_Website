import CheckoutForm from "@/components/store/checkout-form"
import { getPublicSettings } from "@/lib/server/settings"

export default async function CheckoutPage() {
  const s = await getPublicSettings()
  return <CheckoutForm codEnabled={s.codEnabled} codNote={s.codNote} advancePercent={s.advanceDiscountPercent} accounts={s.accounts.map(({ id, label, kind }) => ({ id, label, kind }))} />
}
