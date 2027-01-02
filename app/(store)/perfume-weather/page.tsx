import Link from "next/link"
import PerfumeWeather from "@/components/store/perfume-weather"
import PhotoHead from "@/components/store/photo-head"
import { getScents } from "@/lib/scents"
import { pageMetadata } from "@/lib/seo"

export const metadata = pageMetadata({ title: "How to Wear Perfume in Pakistan's Heat and Cold | BY12", description: "See what heat and cold do to a perfume, from Murree in January to Lahore in June, and learn where to spray, how much to use and how to store it.", path: "/perfume-weather" })

const TIPS: [string, string][] = [
  ["Judge it on your skin", "A paper strip shows you the first minutes. Your own skin shows you the rest, and it is different for everyone."],
  ["Give it a little time", "The lightest notes leave first. What you smell in the shop is not what you will smell an hour later."],
  ["Warm spots carry it", "The neck, the wrists and the inside of the elbows are warm, and warmth lifts scent into the air."],
  ["Be careful with light clothes", "Perfume can mark silk and pale cotton. Test a hidden corner before you spray a dupatta or a white kameez."],
  ["Keep the bottle cool and dark", "Heat and sunlight slowly change a perfume. A cupboard is better than a windowsill, a bathroom or a car."],
  ["Your nose gets used to it", "You may stop noticing your own perfume while others still can. Ask someone before you spray again."],
]

export default async function PerfumeWeatherPage() {
  const scents = await getScents()
  return (
    <>
      <PhotoHead wide="head-market-1408" phone="head-market-phone-780" title="Perfume weather" intro="The same perfume behaves differently in January and in June. See it for yourself." path="/perfume-weather" crumbs={[{ label: "Guides", href: "/guides" }, { label: "Perfume weather" }]} />
      <PerfumeWeather scents={scents} standalone />
      <section aria-labelledby="tips" className="wrap py-16 lg:py-24">
        <h2 id="tips" className="title">Worth knowing in any weather</h2>
        <dl className="mt-9 grid gap-x-16 border-t border-line md:grid-cols-2">{TIPS.map(([t, d]) => <div key={t} className="border-b border-line py-6"><dt className="subtitle">{t}</dt><dd className="mt-2 text-quiet">{d}</dd></div>)}</dl>
        <p className="mt-9 text-lg">Want to try it on your own skin? <Link href="/testers" className="link">Order a 3ml tester</Link>, or read <Link href="/guides" className="link">the perfume guides</Link>.</p>
      </section>
    </>
  )
}
