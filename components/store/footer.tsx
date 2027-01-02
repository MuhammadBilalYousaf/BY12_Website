import Image from "next/image"
import Link from "next/link"
import Newsletter from "@/components/store/newsletter"
import { WhatsApp } from "@/components/store/icons"
import { CITIES } from "@/lib/cities"
import { ADDRESS, EMAIL, PHONE, PHONE_LINK, whatsapp } from "@/lib/contact"
import { SOCIAL_LINKS } from "@/lib/seo"

const COLUMNS = [
  { title: "Shop", links: [["/shop", "All perfumes"], ["/shop/men", "For men"], ["/shop/women", "For women"], ["/shop/unisex", "For everyone"], ["/testers", "Testers"], ["/deals", "Gift sets"], ["/card", "Send a scent card"]] },
  { title: "Help", links: [["/track-order", "Track an order"], ["/refund", "Returns and refunds"], ["/contact", "Contact us"], ["/guides", "Perfume guides"], ["/perfume-weather", "Perfume weather"], ["/blog", "Journal"]] },
  { title: "BY12", links: [["/about", "Our story"], ["/tester-request", "Become a tester"], ["/terms", "Terms"], ["/privacy", "Privacy"]] },
]

export default function Footer() {
  return (
    <footer className="on-green bg-green text-white">
      <div className="wrap grid gap-12 py-16 lg:grid-cols-[1.15fr_1.6fr] lg:gap-20 lg:py-20">
        <div>
          <Image src="/brand/by12-gold-stacked.webp" alt="BY12" width={400} height={694} unoptimized className="h-36 w-auto" />
          <div className="mt-8"><Newsletter /></div>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {COLUMNS.map(c => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="subtitle text-gold-light">{c.title}</h2>
              <ul className="mt-3">{c.links.map(([href, label]) => <li key={href}><Link href={href} className="inline-flex min-h-10 items-center hover:underline hover:decoration-gold-light hover:underline-offset-4">{label}</Link></li>)}</ul>
            </nav>
          ))}
          <address className="col-span-2 not-italic sm:col-span-3">
            <p className="flex flex-wrap items-center gap-x-6 gap-y-1">
              <a href={whatsapp()} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center gap-2 hover:underline"><WhatsApp /> WhatsApp</a>
              <a href={PHONE_LINK} className="inline-flex min-h-11 items-center hover:underline">{PHONE}</a>
              <a href={`mailto:${EMAIL}`} className="inline-flex min-h-11 items-center break-all hover:underline">{EMAIL}</a>
            </p>
            <p className="text-white/80">{ADDRESS}</p>
            <p className="mt-2 flex gap-6">{["Facebook", "Instagram", "TikTok"].map((name, i) => <a key={name} href={SOCIAL_LINKS[i]} target="_blank" rel="noopener me" className="inline-flex min-h-11 items-center hover:underline">{name}</a>)}</p>
          </address>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="wrap flex flex-col gap-3 py-6 text-[.9375rem] text-white/80 lg:flex-row lg:justify-between">
          <p>Delivery to {CITIES.map((c, i) => <span key={c.slug}>{i > 0 && ", "}<Link href={`/perfume-delivery/${c.slug}`} className="hover:underline">{c.name}</Link></span>)} and the rest of Pakistan</p>
          <p className="shrink-0">© {new Date().getFullYear()} BY12</p>
        </div>
      </div>
    </footer>
  )
}
