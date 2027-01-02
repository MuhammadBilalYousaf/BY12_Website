import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import PageHead from "@/components/store/page-head"
import ProductTile from "@/components/store/product-tile"
import FaqList from "@/components/store/faq-list"
import { getProducts, getReviews } from "@/lib/catalog"
import { CITIES } from "@/lib/cities"
import { ratingFor } from "@/lib/ratings"
import { getPublicSettings } from "@/lib/server/settings"
import { pageMetadata } from "@/lib/seo"
import { rupees } from "@/lib/world"

export const generateStaticParams = () => CITIES.map(c => ({ city: c.slug }))

async function load(params: Promise<{ city: string }>) {
  const { city: slug } = await params
  const city = CITIES.find(c => c.slug === slug)
  if (!city) notFound()
  const s = await getPublicSettings()
  return { city, s, fee: rupees(s.shippingFee), over: rupees(s.freeShippingOver) }
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }): Promise<Metadata> {
  const { city, fee, over } = await load(params)
  return pageMetadata({ title: `Perfumes in ${city.name} with Cash on Delivery | BY12`, description: `Order BY12 perfumes in ${city.name}. Inspired fragrances for men and women, Cash on Delivery, ${fee} delivery and free delivery over ${over}.`, path: `/perfume-delivery/${city.slug}` })
}

export default async function CityPage({ params }: { params: Promise<{ city: string }> }) {
  const { city, s, fee, over } = await load(params)
  const [all, { reviews }] = await Promise.all([getProducts(), getReviews()])
  const products = all.filter(p => !p.isTester)
  const pay = s.accounts.map(a => a.label).join(" or ")
  return (
    <>
      <PageHead title={`Perfumes in ${city.name}`} path={`/perfume-delivery/${city.slug}`} crumbs={[{ label: "Perfumes", href: "/shop" }, { label: city.name }]} intro={`Order BY12 perfumes to your door in ${city.name}${s.codEnabled ? " and pay cash when the parcel arrives" : ""}. ${city.note}`} />
      <section aria-label={`Perfumes we deliver to ${city.name}`} className="wrap grid gap-y-14 pb-20 sm:grid-cols-2 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-6">{products.map((p, i) => <ProductTile key={p.id} product={p} priority={i === 0} rating={ratingFor(reviews, p.id)} headingLevel="h2" />)}</section>
      <section className="bg-muted" aria-labelledby="delivery">
        <div className="wrap grid gap-10 py-16 lg:grid-cols-[20rem_1fr] lg:gap-20 lg:py-20">
          <h2 id="delivery" className="title">Delivery to {city.name}</h2>
          <FaqList items={[
            { question: `Does BY12 deliver perfumes to ${city.name}?`, answer: `Yes. We deliver to ${city.name} and across Pakistan by courier.` },
            { question: `How can I pay in ${city.name}?`, answer: [s.codEnabled && "Cash on Delivery is available, so you can pay the rider.", pay && `You can also pay in advance by ${pay}.`].filter(Boolean).join(" ") },
            { question: `How much is delivery to ${city.name}?`, answer: `Delivery is ${fee}, and free on orders over ${over}.` },
            { question: `How long does delivery to ${city.name} take?`, answer: "We send orders within 1 to 2 working days. Delivery usually takes 3 to 5 working days." },
          ]} />
        </div>
      </section>
      <nav aria-labelledby="cities" className="wrap py-14"><h2 id="cities" className="subtitle">We also deliver to</h2><p className="mt-3 flex flex-wrap gap-x-6">{CITIES.filter(c => c.slug !== city.slug).map(c => <Link key={c.slug} href={`/perfume-delivery/${c.slug}`} className="link inline-flex min-h-11 items-center">{c.name}</Link>)}</p></nav>
    </>
  )
}
