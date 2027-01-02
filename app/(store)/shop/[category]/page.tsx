import type { Metadata } from "next"
import { notFound } from "next/navigation"
import PhotoHead from "@/components/store/photo-head"
import ShopWall from "@/components/store/shop-wall"
import CollectionSchema from "@/components/store/collection-schema"
import { getProducts, getReviews } from "@/lib/catalog"
import { ratingFor } from "@/lib/ratings"
import { CATEGORIES, categoryPath, pageMetadata } from "@/lib/seo"

export const generateStaticParams = () => CATEGORIES.map(c => ({ category: c.toLowerCase() }))

const COPY = {
  Men: { room: "coffeeno", title: "Perfumes for men", intro: "Warmer, richer scents. The label is only a starting point, so wear what you enjoy." },
  Women: { room: "ravla", title: "Perfumes for women", intro: "Floral, bright scents. The label is only a starting point, so wear what you enjoy." },
  Unisex: { room: "signature", title: "Perfumes for everyone", intro: "Made to suit anyone who likes them." },
}

async function load(params: Promise<{ category: string }>) {
  const slug = (await params).category
  const category = CATEGORIES.find(c => c.toLowerCase() === slug)
  if (!category) notFound()
  return { category, products: (await getProducts()).filter(p => !p.isTester) }
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }): Promise<Metadata> {
  const { category, products } = await load(params)
  const who = category === "Unisex" ? "Unisex Inspired Perfumes in Pakistan | BY12" : `Inspired Perfumes for ${category} in Pakistan | BY12`
  return pageMetadata({ title: who, description: `Shop BY12 inspired ${category === "Unisex" ? "unisex perfumes" : `perfumes for ${category.toLowerCase()}`} in Pakistan. Compare scents, bottle sizes and current prices. Cash on Delivery.`, path: categoryPath(category), noindex: !products.some(p => p.category === category) })
}

export default async function CategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const [{ category, products }, { reviews }] = await Promise.all([load(params), getReviews()])
  const copy = COPY[category]
  return (
    <>
      <CollectionSchema name={copy.title} path={categoryPath(category)} products={products.filter(p => p.category === category)} />
      <PhotoHead wide={`world-${copy.room}-2048`} phone={`world-${copy.room}-phone-860`} focus="50% 22%" title={copy.title} intro={copy.intro} path={categoryPath(category)} crumbs={[{ label: "Perfumes", href: "/shop" }, { label: copy.title }]} />
      <ShopWall key={category} products={products} category={category} ratings={Object.fromEntries(products.map(p => [p.id, ratingFor(reviews, p.id)]))} />
    </>
  )
}
