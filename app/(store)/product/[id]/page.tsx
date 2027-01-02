import { notFound } from "next/navigation"
import Link from "next/link"
import PageBreadcrumb from "@/components/page-breadcrumb"
import { BreadcrumbSchema, CatalogProductSchema } from "@/components/seo-schemas"
import ProductView from "@/components/store/product-view"
import ProductTile from "@/components/store/product-tile"
import OpenBottle from "@/components/store/open-bottle"
import FaqList from "@/components/store/faq-list"
import { ReviewCard, Stars } from "@/components/store/reviews"
import { getProduct, getProducts, getReviews } from "@/lib/catalog"
import { listedNotes, matchingTesters } from "@/lib/buying-guide"
import { getPublicSettings } from "@/lib/server/settings"
import { ratingFor } from "@/lib/ratings"
import { storeFaq } from "@/lib/faq"
import { safeHtml } from "@/lib/server/safe-html"
import { plainText } from "@/lib/seo"
import { bottleName, cutoutFor, splitName, worldOf } from "@/lib/world"

export const generateStaticParams = async () => (await getProducts()).map(p => ({ id: p.id }))

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const [product, products, { reviews }, settings] = await Promise.all([getProduct(id), getProducts(), getReviews(), getPublicSettings()])
  if (!product) notFound()
  const own = reviews.filter(r => r.productId === id)
  const rating = ratingFor(reviews, id)
  const testers = matchingTesters(product, products).filter(t => (t.testerQuantity || 0) > 0)
  const { name } = splitName(product.name)
  const full = product.isTester ? products.find(p => !p.isTester && splitName(p.name).name === name) : undefined
  const others = products.filter(p => !p.isTester && p.id !== id && p.id !== full?.id).slice(0, 3)
  const notes = listedNotes(product)
  const layers = ([["First", "Top notes", notes.top], ["Then", "Heart notes", notes.middle], ["Later", "Base notes", notes.base]] as const).filter(([, , n]) => n.length)
  const description = product.description || ""
  const room = product.isTester ? null : bottleName(name), { chapters } = worldOf(product)
  const html = /<[a-z][^>]*>/i.test(description)
  const section = product.isTester ? { label: "Testers", href: "/testers" } : { label: "Perfumes", href: "/shop" }
  return (
    <>
      <CatalogProductSchema product={product} rating={rating.count ? Math.round(rating.average * 10) / 10 : undefined} reviewCount={rating.count || undefined} settings={settings} />
      <BreadcrumbSchema items={[{ name: section.label, url: section.href }, { name: product.name, url: `/product/${id}` }]} />
      <div className="wrap py-3 lg:py-6"><PageBreadcrumb items={[section, { label: product.isTester ? `${name} tester` : name }]} /></div>
      <ProductView product={product} testers={testers} rating={rating} shippingFee={settings.shippingFee} freeOver={settings.freeShippingOver} codEnabled={settings.codEnabled} payLabels={settings.accounts.map(a => a.label)} />

      {room && chapters.length > 0 && <OpenBottle bottle={room} name={name} photo={cutoutFor(product, 50)} chapters={chapters} />}

      <section aria-labelledby="about" className="bg-[var(--tone-wash)]" data-tone={worldOf(product).tone}>
        <div className="wrap grid gap-10 py-16 lg:grid-cols-[20rem_1fr] lg:gap-20 lg:py-20">
          <h2 id="about" className="title">About {name}</h2>
          <div>
            {html ? <div className="prose-by text-lg" dangerouslySetInnerHTML={{ __html: safeHtml(description) }} /> : <div className="prose-by text-lg">{plainText(description) && description.split(/\n\s*\n/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}</div>}
            {layers.length > 0 && <dl className="mt-10 grid gap-6 border-t border-stone-deep pt-8 sm:grid-cols-3">{layers.map(([when, label, list]) => <div key={label}><dt><span className="display block text-3xl">{when}</span><span className="text-quiet">{label}</span></dt><dd className="mt-2 text-lg">{list.join(", ")}</dd></div>)}</dl>}
            {full && <Link href={`/product/${full.id}`} className="btn btn-green mt-8">See the full bottles</Link>}
          </div>
        </div>
      </section>

      {!product.isTester && (
        <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-24 py-16 lg:py-24">
          <div className="wrap">
            <h2 id="reviews-title" className="title">Reviews</h2>
            {own.length ? <><p className="mt-3 text-lg"><Stars value={rating.average} /> {rating.average.toFixed(1)} out of 5, from {rating.count} {rating.count === 1 ? "customer" : "customers"}</p><div className="mt-8 grid gap-10 md:grid-cols-2 lg:grid-cols-3">{own.slice(0, 12).map(r => <ReviewCard key={r.id} review={r} />)}</div></>
              : <p className="mt-3 max-w-[55ch] text-lg">No reviews yet. If you have bought {name}, open <Link href="/track-order" className="link">your order</Link> after delivery to write the first one.</p>}
          </div>
        </section>
      )}

      <section aria-labelledby="ask" className="border-t border-line"><div className="wrap grid gap-10 py-16 lg:grid-cols-[20rem_1fr] lg:gap-20 lg:py-20"><h2 id="ask" className="title">Before you order</h2><FaqList items={storeFaq(settings)} /></div></section>

      {others.length > 0 && <section aria-labelledby="others" className="bg-muted py-16 lg:py-24"><div className="wrap"><h2 id="others" className="title">In the other niches</h2><div className="mt-8 grid gap-y-14 sm:grid-cols-2 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-6">{others.map(p => <ProductTile key={p.id} product={p} rating={ratingFor(reviews, p.id)} />)}</div></div></section>}
    </>
  )
}
