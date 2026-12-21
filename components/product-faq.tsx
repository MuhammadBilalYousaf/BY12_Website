import Link from "next/link"
import type { Product } from "@/lib/types"
import { bottleOptions } from "@/lib/buying-guide"
import { jsonLd } from "@/lib/seo"

export default function ProductFaq({ product }: { product: Product }) {
  const short = product.name.split(/\s[-–—]\s/)[0].trim()
  const sizes = bottleOptions(product).map(option => `${option.size}ml`)
  const items: { q: string; a: string; node?: React.ReactNode }[] = [
    { q: `Who makes ${short}?`, a: `${short} is made and sold by BY12, the perfume brand founded by Bilal Yousaf in Pakistan.` },
    ...(sizes.length ? [{ q: `Which sizes of ${short} are available?`, a: `${short} is listed in ${sizes.join(" and ")}. Select a size above to see its current price and stock.` }] : []),
    { q: "Can I pay cash on delivery?", a: "Yes. BY12 offers Cash on Delivery across Pakistan." },
    { q: "How much is delivery and how long does it take?", a: "Delivery is Rs. 250, and free on orders over Rs. 4,000. Orders usually arrive in 2 to 5 working days, depending on your city." },
    ...(!product.isTester ? [{ q: `Can I try ${short} before buying a full bottle?`, a: "Check the BY12 testers page for an available sample of this fragrance. Delivery charges can apply.", node: <>Check the <Link href="/testers" className="text-accent hover:underline">BY12 testers page</Link> for an available sample of this fragrance. Delivery charges can apply.</> }] : []),
    { q: "Can I return it?", a: "Unopened products can be returned within 7 days. Read the refund policy for full details.", node: <>Unopened products can be returned within 7 days. Read the <Link href="/refund" className="text-accent hover:underline">refund policy</Link> for full details.</> },
  ]
  const schema = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map(item => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })) }
  return (
    <section className="border-t border-slate-700 pt-12 mb-16" aria-labelledby="product-faq">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <h2 id="product-faq" className="text-3xl font-bold text-white mb-6">{short} <span className="text-accent">FAQ</span></h2>
      <div className="space-y-3">
        {items.map(item => (
          <details key={item.q} className="group rounded-xl border border-slate-700 bg-slate-800/40 p-5">
            <summary className="cursor-pointer list-none font-semibold text-white flex justify-between gap-4">{item.q}<span className="text-accent group-open:rotate-45 transition-transform">+</span></summary>
            <p className="mt-3 text-slate-300 leading-relaxed">{item.node || item.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
