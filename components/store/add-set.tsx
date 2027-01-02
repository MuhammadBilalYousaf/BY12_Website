"use client"

import { useRouter } from "next/navigation"
import { useCart } from "@/lib/contexts"
import type { Deal } from "@/lib/types"
import { dealAsProduct } from "@/components/store/deal-product"

export default function AddSet({ deal }: { deal: Deal }) {
  const { addItem, setOpen } = useCart()
  const router = useRouter()
  const add = () => addItem(dealAsProduct(deal), 1, undefined, deal.dealPrice)
  return <div className="mt-6 grid gap-3"><button type="button" className="btn btn-green" onClick={add}>Add the set to bag</button><button type="button" className="btn btn-line" onClick={() => { add(); setOpen(false); router.push("/checkout") }}>Buy it now</button></div>
}
