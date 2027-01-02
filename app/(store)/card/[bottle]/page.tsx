import type { Metadata } from "next"
import { notFound } from "next/navigation"
import CardOpen from "@/components/store/card-open"
import { getScents } from "@/lib/scents"
import { pageMetadata } from "@/lib/seo"

type Props = { params: Promise<{ bottle: string }> }
const find = async (params: Props["params"]) => { const { bottle } = await params; return (await getScents()).find(s => s.bottle === bottle) }

export const generateStaticParams = async () => (await getScents()).map(s => ({ bottle: s.bottle }))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const scent = await find(params)
  if (!scent) notFound()
  // Personal cards stay out of search results.
  return pageMetadata({ title: `Someone sent you ${scent.name} by BY12`, description: `A scent card is waiting for you. Open the door to see ${scent.name}.`, path: `/card/${scent.bottle}`, image: `/brand/share-${scent.bottle}.jpg`, noindex: true })
}

export default async function CardFor({ params }: Props) {
  const scent = await find(params)
  if (!scent) notFound()
  return <CardOpen scent={scent} />
}
