import { notFound } from "next/navigation"
import CardMaker from "@/components/store/card-maker"
import PhotoHead from "@/components/store/photo-head"
import { getScents } from "@/lib/scents"
import { pageMetadata } from "@/lib/seo"

export const metadata = pageMetadata({ title: "Send a Free Scent Card on WhatsApp | BY12", description: "Choose a BY12 perfume, write a few words and send a card that opens like a haveli door. For Eid, birthdays and thank yous. Free, no account needed.", path: "/card" })

export default async function CardPage() {
  const scents = await getScents()
  if (!scents.length) notFound()
  return (
    <>
      <PhotoHead wide="head-corridor-1408" phone="head-corridor-phone-780" title="Send a scent card" intro="Choose a perfume and write a few words. They open a haveli door and find it waiting." path="/card" crumbs={[{ label: "Scent card" }]} />
      <CardMaker scents={scents} />
    </>
  )
}
