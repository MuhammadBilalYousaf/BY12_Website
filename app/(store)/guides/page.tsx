import Link from "next/link"
import PhotoHead from "@/components/store/photo-head"
import { GUIDES } from "@/lib/buying-guide"
import { pageMetadata } from "@/lib/seo"

export const metadata = pageMetadata({ title: "Perfume Buying Guides in Pakistan | BY12", description: "Choose a BY12 perfume with practical guides to inspired fragrances, 30ml and 50ml bottle sizes, current prices and available samples.", path: "/guides" })

export default function GuidesPage() {
  return (
    <>
      <PhotoHead wide="head-attar-1408" phone="head-attar-phone-780" focus="50% 45%" title="Perfume guides" intro="Short, practical answers for choosing, buying and wearing perfume in Pakistan." path="/guides" crumbs={[{ label: "Guides" }]} />
      <div className="wrap pb-20 pt-10 lg:pt-16">
        <ul className="border-t border-line">
          <li className="border-b border-line">
            <Link href="/perfume-weather" className="group grid gap-2 py-7 lg:grid-cols-2 lg:gap-16">
              <h2 className="subtitle group-hover:underline group-hover:decoration-gold group-hover:decoration-1 group-hover:underline-offset-4">Perfume weather</h2>
              <p className="text-quiet">Move the heat from Murree in January to Lahore in June, and see what your perfume does.</p>
            </Link>
          </li>
          {GUIDES.map(g => (
            <li key={g.slug} className="border-b border-line">
              <Link href={`/guides/${g.slug}`} className="group grid gap-2 py-7 lg:grid-cols-2 lg:gap-16">
                <h2 className="subtitle group-hover:underline group-hover:decoration-gold group-hover:decoration-1 group-hover:underline-offset-4">{g.title}</h2>
                <p className="text-quiet">{g.description}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
