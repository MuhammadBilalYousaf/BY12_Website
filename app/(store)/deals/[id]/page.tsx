import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound, permanentRedirect } from "next/navigation"
import PageBreadcrumb from "@/components/page-breadcrumb"
import { BreadcrumbSchema } from "@/components/seo-schemas"
import AddSet from "@/components/store/add-set"
import SetTile from "@/components/store/set-tile"
import { bottlesIn, shortTitle } from "@/components/store/deal-product"
import { getActiveDeals, getProducts } from "@/lib/catalog"
import { getPublicSettings } from "@/lib/server/settings"
import { absoluteUrl, dealPath, jsonLd, pageMetadata, plainText } from "@/lib/seo"
import { mainPhoto, rupees, splitName, worldOf } from "@/lib/world"

export const generateStaticParams = async () => (await getActiveDeals()).flatMap(d => [...new Set([dealPath(d).replace("/deals/", ""), d.id])].map(id => ({ id }))) // the plain ID is an old address and redirects

async function resolveDeal(params: Promise<{ id: string }>) {
  const { id } = await params
  const deals = await getActiveDeals()
  const deal = deals.find(d => d.id === id || dealPath(d) === `/deals/${id}`)
  if (!deal) notFound()
  if (dealPath(deal) !== `/deals/${id}`) permanentRedirect(dealPath(deal))
  return { deal, deals }
}

const readable = (text = "") => text.replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, "").replace(/[ \t]{2,}/g, " ").trim()

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { deal } = await resolveDeal(params)
  return pageMetadata({ title: deal.metaTitle || deal.title, description: readable(deal.metaDescription || deal.description), path: dealPath(deal), image: deal.cover || deal.imageUrl })
}

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { deal, deals } = await resolveDeal(params)
  const [products, s] = await Promise.all([getProducts(), getPublicSettings()])
  const bottles = bottlesIn(deal, products)
  const title = shortTitle(deal.title)
  const saving = deal.originalPrice - deal.dealPrice
  const photos = [deal.cover, ...bottles.map(b => mainPhoto(b.product, b.size))].filter((x): x is string => !!x)
  const shown = photos.length ? photos : [deal.imageUrl]
  const others = deals.filter(d => d.id !== deal.id)
  const schema = { "@context": "https://schema.org", "@type": "Product", name: deal.title, description: plainText(readable(deal.description)).slice(0, 500), image: shown.map(x => absoluteUrl(x)), brand: { "@type": "Brand", name: "BY12" }, sku: deal.id, offers: { "@type": "Offer", url: absoluteUrl(dealPath(deal)), priceCurrency: "PKR", price: deal.dealPrice, availability: "https://schema.org/InStock", itemCondition: "https://schema.org/NewCondition" } }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <BreadcrumbSchema items={[{ name: "Gift sets", url: "/deals" }, { name: title, url: dealPath(deal) }]} />
      <div className="wrap py-3 lg:py-6"><PageBreadcrumb items={[{ label: "Gift sets", href: "/deals" }, { label: title }]} /></div>
      <div className="wrap grid gap-8 pb-16 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-14 lg:pb-24">
        <div className="-mx-5 grid grid-cols-2 gap-1 lg:mx-0">{shown.slice(0, 3).map((src, i) => <div key={src} className={`relative bg-stone ${i === 0 && shown.length !== 2 ? "col-span-2 aspect-[6/5]" : "aspect-[4/5]"}`}><Image src={src} alt={i === 0 ? deal.altText || title : bottles[deal.cover ? i - 1 : i]?.product.name || title} fill priority={i === 0} sizes="(max-width: 1023px) 100vw, 52vw" className="object-cover object-bottom" /></div>)}</div>
        <div>
          <h1 className="display text-[clamp(2.5rem,1.7rem+3vw,4.25rem)]">{title}</h1>
          <p className="mt-5 text-3xl font-bold">{rupees(deal.dealPrice)}</p>
          {saving > 0 && <p className="mt-1">{rupees(deal.originalPrice)} bought separately, so you save {rupees(saving)}.</p>}
          <AddSet deal={deal} />
          <h2 className="subtitle mt-9">What is inside</h2>
          <ul className="mt-3 border-t border-line">
            {bottles.length ? bottles.map(b => <li key={`${b.product.id}${b.size}`} className="border-b border-line"><Link href={`/product/${b.product.id}?size=${b.size}`} className="flex items-center gap-4 py-3"><Image src={mainPhoto(b.product, b.size)} alt="" width={128} height={160} className="h-20 w-16 rounded-sm object-cover" /><span><strong>{splitName(b.product.name).name}, {b.size}ml</strong><br />{worldOf(b.product).line}</span></Link></li>)
              : deal.includedItems?.map(i => <li key={i} className="border-b border-line py-3">{i}</li>)}
          </ul>
          <p className="mt-6 text-quiet">{deal.dealPrice > s.freeShippingOver ? "Delivery is free." : `Delivery is ${rupees(s.shippingFee)}, or free over ${rupees(s.freeShippingOver)}.`} It usually takes 3 to 5 working days.</p>
        </div>
      </div>
      {deal.description && <section className="bg-muted" aria-labelledby="about-set"><div className="wrap grid gap-10 py-16 lg:grid-cols-[20rem_1fr] lg:gap-20"><h2 id="about-set" className="title">About this set</h2><div className="prose-by text-lg">{readable(plainTextKeepLines(deal.description)).split(/\n+/).filter(Boolean).map((p, i) => <p key={i}>{p}</p>)}</div></div></section>}
      {others.length > 0 && <section className="wrap py-16 lg:py-20" aria-labelledby="more-sets"><h2 id="more-sets" className="title">Another set</h2><div className="mt-8 grid gap-6 md:grid-cols-2">{others.slice(0, 2).map(d => <SetTile key={d.id} deal={d} products={products} />)}</div></section>}
    </>
  )
}

const plainTextKeepLines = (html: string) => html.replace(/<(br|\/p|\/li|\/h\d)[^>]*>/gi, "\n").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
