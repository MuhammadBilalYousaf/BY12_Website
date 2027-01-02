import Link from "next/link"
import Banner from "@/components/store/banner"
import PageBreadcrumb from "@/components/page-breadcrumb"
import { BreadcrumbSchema } from "@/components/seo-schemas"
import TesterList from "@/components/store/tester-list"
import CollectionSchema from "@/components/store/collection-schema"
import { getProducts } from "@/lib/catalog"
import { getPublicSettings } from "@/lib/server/settings"
import { rupees } from "@/lib/world"

export default async function TestersPage() {
  const [products, s] = await Promise.all([getProducts(), getPublicSettings()])
  const testers = products.filter(p => p.isTester)
  return (
    <>
      <CollectionSchema name="BY12 perfume testers" path="/testers" products={testers} />
      <BreadcrumbSchema items={[{ name: "Testers", url: "/testers" }]} />
      <section className="relative overflow-hidden bg-[#f5e7dc]">
        <div className="md:absolute md:inset-0"><Banner name="testers" small={1000} large={1800} priority alt="Two 3ml tester vials resting on folded white cloth" className="aspect-[16/10] w-full object-cover object-right md:aspect-auto md:h-full" /></div>
        <div className="wrap relative pb-12 pt-3 md:flex md:min-h-[30rem] md:flex-col md:pt-8">
          <PageBreadcrumb items={[{ label: "Testers" }]} />
          <div className="my-auto md:max-w-[42%]"><h1 className="display text-[clamp(2.6rem,1.7rem+3.4vw,4.75rem)]">Wear it before you choose it</h1><p className="mt-4 text-lg">A small vial of the real perfume. Wear it on a warm day, a busy day and an evening out, then decide.</p></div>
        </div>
      </section>
      <div className="wrap py-14 lg:py-20">
        <TesterList testers={testers} products={products.filter(p => !p.isTester)} />
        <p className="mt-10 max-w-[65ch] text-quiet">One of each tester per order. Delivery is {rupees(s.shippingFee)}, or free when you add a bottle and the order passes {rupees(s.freeShippingOver)}.</p>
      </div>
      <section className="bg-muted" aria-labelledby="test-well">
        <div className="wrap grid gap-10 py-16 lg:grid-cols-[20rem_1fr] lg:gap-20 lg:py-20">
          <h2 id="test-well" className="title">How to test a perfume</h2>
          <ol className="grid gap-8 sm:grid-cols-3">
            {[["On skin, not paper", "Put a little on the inside of your wrist. Skin warmth is part of how it smells."], ["Leave it alone", "Do not rub. Smell it straight away, after half an hour, and again in the evening."], ["One at a time", "Try one perfume a day, so you remember what you liked."]].map(([t, d]) => <li key={t}><h3 className="subtitle">{t}</h3><p className="mt-2">{d}</p></li>)}
          </ol>
        </div>
      </section>
      <div className="wrap flex flex-col items-start gap-4 py-14 sm:flex-row sm:items-center sm:justify-between"><p className="text-lg">Want to smell new perfumes before they launch?</p><Link href="/tester-request" className="btn btn-line">Become a BY12 tester</Link></div>
    </>
  )
}
