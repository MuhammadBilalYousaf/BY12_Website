import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import PageBreadcrumb from "@/components/page-breadcrumb"
import { BreadcrumbSchema, FAQSchema } from "@/components/seo-schemas"
import { getProducts } from "@/lib/catalog"
import { bottleOptions, money } from "@/lib/buying-guide"
import { CITIES } from "@/lib/cities"
import { pageMetadata } from "@/lib/seo"

export const dynamic = "force-dynamic"

function cityFor(slug: string) {
  const city = CITIES.find(item => item.slug === slug)
  if (!city) notFound()
  return city
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const city = cityFor((await params).city)
  return pageMetadata({
    title: `Perfumes in ${city.name} with Cash on Delivery | BY12`,
    description: `Order BY12 perfumes in ${city.name}. Inspired fragrances for men and women, Cash on Delivery, Rs. 250 delivery and free delivery over Rs. 4,000.`,
    path: `/perfume-delivery/${city.slug}`,
  })
}

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const city = cityFor((await params).city)
  const products = (await getProducts()).filter(product => !product.isTester)
  const faq = [
    { question: `Does BY12 deliver perfumes to ${city.name}?`, answer: `Yes. BY12 delivers to ${city.name} and across Pakistan by courier.` },
    { question: `Can I pay cash on delivery in ${city.name}?`, answer: `Yes. Cash on Delivery is available in ${city.name}.` },
    { question: `How much is delivery to ${city.name}?`, answer: "Delivery is Rs. 250, and free on orders over Rs. 4,000." },
    { question: `How long does delivery to ${city.name} take?`, answer: "Orders usually arrive in 2 to 5 working days." },
  ]
  return <><Navbar /><main className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
    <BreadcrumbSchema items={[{ name: "Shop", url: "/shop" }, { name: `Perfumes in ${city.name}` }]} />
    <FAQSchema questions={faq} />
    <div className="max-w-5xl mx-auto px-4 py-8"><PageBreadcrumb items={[{ label: "Shop", href: "/shop" }, { label: `Perfumes in ${city.name}` }]} /></div>
    <article className="max-w-4xl mx-auto px-4 pb-16 text-slate-300 leading-relaxed space-y-8 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-white [&_a]:text-accent [&_a:hover]:underline">
      <header className="pb-6 border-b border-slate-700"><h1 className="text-3xl md:text-5xl font-bold text-white leading-tight mb-5">Perfumes in {city.name} with Cash on Delivery</h1>
        <p className="text-lg">Order BY12 inspired perfumes in {city.name} from the official BY12 store by Bilal Yousaf. Pay cash when your parcel arrives. {city.note}</p></header>
      <section className="space-y-4"><h2>BY12 perfumes available in {city.name}</h2>
        <ul className="space-y-3">{products.map(product => <li key={product.id}><Link href={`/product/${product.id}`}>{product.name}</Link><span className="text-slate-400"> — {bottleOptions(product).map(option => `${option.size}ml ${money(option.price)}`).join(" · ") || "View current options"}</span></li>)}</ul>
        <p>Not sure which one to pick? Try an available <Link href="/testers">perfume sample</Link> first, or read our <Link href="/guides">buying guides</Link>.</p></section>
      <section className="space-y-3"><h2>Delivery to {city.name}</h2>
        <ul className="list-disc pl-5 space-y-2"><li>Delivery charge: Rs. 250</li><li>Free delivery on orders over Rs. 4,000</li><li>Usual delivery time: 2 to 5 working days</li><li>Payment: Cash on Delivery</li><li>Returns: unopened products within 7 days (<Link href="/refund">refund policy</Link>)</li></ul></section>
      <section className="space-y-3"><h2>Questions</h2>{faq.map(item => <div key={item.question}><h3 className="font-semibold text-white">{item.question}</h3><p>{item.answer}</p></div>)}</section>
      <nav aria-label="Other cities" className="pt-6 border-t border-slate-700"><h2 className="mb-3">We also deliver to</h2><p className="flex flex-wrap gap-x-4 gap-y-2">{CITIES.filter(item => item.slug !== city.slug).map(item => <Link key={item.slug} href={`/perfume-delivery/${item.slug}`}>{item.name}</Link>)}</p></nav>
    </article>
  </main><Footer /></>
}
