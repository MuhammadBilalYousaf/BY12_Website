import Link from "next/link"
import type { Product } from "@/lib/types"
import { bottleOptions, money } from "@/lib/buying-guide"

export default function BottleComparison({ product }: { product: Product }) {
  const options = bottleOptions(product)
  if (!options.length) return null
  return (
    <div className="overflow-x-auto">
      <table>
        <caption className="sr-only">{product.name}: bottle sizes, prices and stock</caption>
        <thead><tr><th scope="col">Size</th><th scope="col">Price</th><th scope="col">Per ml</th><th scope="col">Stock</th></tr></thead>
        <tbody>{options.map(o => (
          <tr key={o.size}>
            <th scope="row"><Link href={`/product/${product.id}${product.isTester ? "" : `?size=${o.size}`}`}>{o.size}ml</Link></th>
            <td className="whitespace-nowrap">{money(o.price)}</td><td className="whitespace-nowrap">{money(o.perMl)}</td><td>{o.available ? "In stock" : "Sold out"}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  )
}
