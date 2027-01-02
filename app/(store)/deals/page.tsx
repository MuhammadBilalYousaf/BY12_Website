import Link from "next/link"
import Banner from "@/components/store/banner"
import PageBreadcrumb from "@/components/page-breadcrumb"
import { BreadcrumbSchema } from "@/components/seo-schemas"
import SetTile from "@/components/store/set-tile"
import { getActiveDeals, getProducts } from "@/lib/catalog"

export default async function DealsPage() {
  const [deals, products] = await Promise.all([getActiveDeals(), getProducts()])
  return (
    <>
      <BreadcrumbSchema items={[{ name: "Gift sets", url: "/deals" }]} />
      <section className="relative overflow-hidden bg-[#f3e6dd]">
        <div className="md:absolute md:inset-0"><Banner name="gift" small={1000} large={1800} priority alt="Ravla and Coffeeno bottles beside their gift box" className="aspect-[16/10] w-full object-cover object-left md:aspect-auto md:h-full" /></div>
        <div className="wrap relative pb-12 pt-3 md:flex md:min-h-[30rem] md:flex-col md:pt-8">
          <PageBreadcrumb items={[{ label: "Gift sets" }]} />
          <div className="my-auto md:ml-auto md:w-[40%]"><h1 className="display text-[clamp(2.6rem,1.7rem+3.4vw,4.75rem)]">Two bottles, one gift</h1><p className="mt-4 text-lg">Pairs that go well together, for less than buying them one by one.</p></div>
        </div>
      </section>
      <div className="wrap py-14 lg:py-20">
        {deals.length ? <div className="grid gap-6 md:grid-cols-2">{deals.map((d, i) => <SetTile key={d.id} deal={d} products={products} priority={i === 0} />)}</div>
          : <p className="text-lg">There are no sets right now. <Link href="/shop" className="link">See the perfumes</Link>.</p>}
        <p className="mt-10">Not sure what they like? Read <Link href="/guides/perfume-gift-guide-pakistan" className="link">how to choose a perfume as a gift</Link>.</p>
      </div>
    </>
  )
}
