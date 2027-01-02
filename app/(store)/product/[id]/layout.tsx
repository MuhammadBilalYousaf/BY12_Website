import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getProduct } from "@/lib/catalog"
import { bottleName, mainPhoto, splitName } from "@/lib/world"
import { pageMetadata, plainText } from "@/lib/seo"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const product = await getProduct(id)
  if (!product) notFound()
  const bottle = bottleName(product.name)
  return pageMetadata({
    // A title that only repeats the name tells a searcher nothing, so say who it is for.
    title: (product.metaTitle || product.name).length > 25 ? product.metaTitle || product.name : `${splitName(product.name).name.replace(/ by BY12$/i, "")} Perfume for ${product.category === "Men" ? "Men" : product.category === "Women" ? "Women" : "Men and Women"} in Pakistan`,
    description: plainText(product.metaDescription || product.description) || `Explore ${product.name} by BY12. Compare sizes, prices and availability. Cash on Delivery across Pakistan.`,
    path: `/product/${id}`,
    image: bottle ? `/brand/share-${bottle}.jpg` : mainPhoto(product, product.sizeVariants?.[0]?.size || product.size) || undefined,
  })
}

export default async function ProductLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!await getProduct(id)) notFound()
  return children
}
