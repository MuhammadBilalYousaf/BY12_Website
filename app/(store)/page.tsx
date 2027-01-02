import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import Banner from "@/components/store/banner"
import ProductTile from "@/components/store/product-tile"
import PerfumeWeather from "@/components/store/perfume-weather"
import ScentFinder from "@/components/store/scent-finder"
import SetTile from "@/components/store/set-tile"
import FaqList from "@/components/store/faq-list"
import { ReviewCard } from "@/components/store/reviews"
import { getActiveDeals, getProducts, getPublishedBlogs, getReviews } from "@/lib/catalog"
import { getPublicSettings } from "@/lib/server/settings"
import { storeFaq } from "@/lib/faq"
import { ratingFor } from "@/lib/ratings"
import { pageMetadata } from "@/lib/seo"
import Doorways from "@/components/store/doorways"
import LahoreWall from "@/components/store/lahore-wall"
import OpenBottle from "@/components/store/open-bottle"
import PromiseStrip from "@/components/store/promise-strip"
import WorldsHero from "@/components/store/worlds-hero"
import { lowestPrice } from "@/lib/product-pricing"
import { cutoutFor, rupees, splitName, worldOf } from "@/lib/world"

export const metadata: Metadata = pageMetadata({
  title: "BY12 – Bilal Yousaf 12 | Official Website",
  description: "BY12 (Bilal Yousaf 12) is the official perfume brand by Bilal Yousaf. Shop inspired perfumes for men and women in Pakistan with Cash on Delivery.",
  path: "/",
})

export default async function Home() {
  const [products, blogs, deals, { reviews, testimonials }, settings] = await Promise.all([getProducts(), getPublishedBlogs(), getActiveDeals(), getReviews(), getPublicSettings()])
  const bottles = products.filter(p => !p.isTester)
  const wall = [...bottles.filter(p => p.featured), ...bottles.filter(p => !p.featured)].slice(0, 6)
  const testers = products.filter(p => p.isTester)
  const tester = testers.filter(t => (t.testerQuantity || 0) > 0).sort((a, b) => a.price - b.price)[0]
  const worlds = (["signature", "ravla", "coffeeno"] as const).flatMap(bottle => {
    const p = bottles.find(b => b.name.toLowerCase().startsWith(bottle)), photo = p && cutoutFor(p, 50)
    return p && photo ? [{ bottle, name: splitName(p.name).name, line: worldOf(p).line, href: `/product/${p.id}`, photo, from: lowestPrice(p), chapters: worldOf(p).chapters }] : []
  })
  const opened = worlds.find(w => w.bottle === "coffeeno") || worlds[0]
  const inCategory = (c: string) => bottles.filter(b => b.category === c).map(b => splitName(b.name).name).join(", ")
  const doors = [
    { href: "/shop/men", label: "For men", note: inCategory("Men"), image: "man" },
    { href: "/shop/women", label: "For women", note: inCategory("Women"), image: "women" },
    { href: "/shop/unisex", label: "For everyone", note: inCategory("Unisex"), image: "everyone" },
    ...(deals.length ? [{ href: "/deals", label: "Gift sets", note: `From ${rupees(Math.min(...deals.map(d => d.dealPrice)))}`, image: "gifts" }] : []),
    ...(tester ? [{ href: "/testers", label: "Try first", note: `${tester.testerSize || 3}ml for ${rupees(tester.price)}`, image: "try" }] : []),
  ].filter(d => d.note)
  const said = [...testimonials, ...reviews].slice(0, 3)
  return (
    <>
      {worlds.length > 0 ? <WorldsHero worlds={worlds} tester={tester?.price ?? null} /> : (
        <section aria-labelledby="hero" className="wrap py-16"><h1 id="hero" className="display text-[clamp(2.6rem,4.7vw,5.5rem)]">Every scent has its place</h1><Link href="/shop" className="btn btn-green mt-6">See the perfumes</Link></section>
      )}

      <PromiseStrip items={[settings.codEnabled && "Cash on delivery", tester && `Testers from ${rupees(tester.price)}`, "Delivered anywhere in Pakistan", "7 day returns on unopened bottles", `Free delivery over ${rupees(settings.freeShippingOver)}`].filter((i): i is string => !!i)} />

      <Doorways doors={doors} />

      <section aria-labelledby="wall" className="bg-muted py-16 lg:py-24">
        <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
          <h2 id="wall" className="title">The perfumes</h2>
          <p className="max-w-[46ch] text-quiet">In old Lahore houses, perfume was kept in a taaq, a small arched niche in the wall. We built our shop the same way. Between two? <Link href="/guides/coffeeno-vs-ravla" className="link">Compare Coffeeno and Ravla</Link>.</p>
        </div>
        <div className="mx-auto mt-9 grid max-w-[90rem] gap-y-14 px-5 sm:grid-cols-2 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-6 lg:px-10">
          {wall.map((p, i) => <div key={p.id} className="rise grid" style={{ "--i": i % 3 } as React.CSSProperties}><ProductTile product={p} rating={ratingFor(reviews, p.id)} /></div>)}
        </div>
      </section>

      {opened && opened.photo && <OpenBottle bottle={opened.bottle} name={opened.name} photo={opened.photo} chapters={opened.chapters} cta={{ href: opened.href, label: `${opened.name}, from ${rupees(opened.from)}` }} />}

      <ScentFinder products={bottles} testers={testers} />

      <PerfumeWeather scents={worlds} />

      {deals.length > 0 && (
        <section aria-labelledby="sets" className="py-16 lg:py-24">
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-4"><h2 id="sets" className="title">Gift sets</h2><p className="flex flex-wrap gap-x-6"><Link href="/card" className="link inline-flex min-h-11 items-center">Send a free scent card</Link><Link href="/deals" className="link inline-flex min-h-11 items-center">See all sets</Link></p></div>
            <div className="mt-8 grid gap-6 md:grid-cols-2">{deals.slice(0, 2).map((d, i) => <div key={d.id} className="rise grid" style={{ "--i": i } as React.CSSProperties}><SetTile deal={d} products={products} /></div>)}</div>
          </div>
        </section>
      )}

      {tester && (
        <section aria-labelledby="testers" className="relative overflow-hidden bg-[#f5e7dc]">
          <div className="md:absolute md:inset-0"><Banner name="testers" small={1000} large={1800} alt="Two 3ml tester vials resting on folded white cloth" className="aspect-[4/3] w-full object-cover object-right md:aspect-auto md:h-full" /></div>
          <div className="wrap relative flex items-center pb-14 pt-2 md:min-h-[34rem] md:py-20">
            <div className="md:max-w-[42%]">
              <h2 id="testers" className="title">Not sure yet? Wear it first.</h2>
              <p className="mt-4 text-lg">A perfume smells different on everyone. Order a {tester.testerSize || 3}ml tester for {rupees(tester.price)}, wear it for a few days, then decide.</p>
              <Link href="/testers" className="btn btn-green mt-7">Choose a tester</Link>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="how" className="on-green bg-green text-white">
        <div className="grid lg:grid-cols-2">
          <Banner name="amber" small={1000} large={1800} alt="A drop of amber perfume running down a glass bottle" sizes="(max-width: 1023px) 100vw, 50vw" className="aspect-[16/10] h-full w-full object-cover" />
          <div className="px-5 py-14 lg:px-16 lg:py-20">
            <h2 id="how" className="title">How ordering works</h2>
            <ol className="mt-8 space-y-7">
              {[
                ["Order without an account", "Your name, mobile number and address are all we need."],
                settings.accounts.length ? ["Pay your way", `${settings.codEnabled ? "Cash when it arrives, or pay" : "Pay"} by ${settings.accounts.map(a => a.label).join(" or ")} and send us the screenshot.`] : ["Pay when it arrives", "Give the rider cash at your door."],
                ["Receive it in 3 to 5 working days", `Delivery is ${rupees(settings.shippingFee)}, or free over ${rupees(settings.freeShippingOver)}.`],
                ["Change your mind", "Return an unopened bottle within 7 days."],
              ].map(([title, text], i) => (
                <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-4"><span aria-hidden="true" className="display text-4xl leading-none text-gold-light">{i + 1}</span><div><h3 className="text-lg font-semibold">{title}</h3><p className="text-white/85">{text}</p></div></li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {said.length > 0 && (
        <section aria-labelledby="said" className="py-16 lg:py-24">
          <div className="wrap"><h2 id="said" className="title">What customers say</h2><div className="mt-9 grid gap-x-10 gap-y-10 md:grid-cols-3">{said.map((r, i) => <div key={r.id} className="rise" style={{ "--i": i } as React.CSSProperties}><ReviewCard review={r} /></div>)}</div></div>
        </section>
      )}

      <LahoreWall />

      <section aria-labelledby="questions" className="bg-muted">
        <div className="wrap grid gap-10 py-16 lg:grid-cols-[20rem_1fr] lg:gap-20 lg:py-24">
          <div><h2 id="questions" className="title">Before you order</h2><p className="mt-4">Something else on your mind? <Link href="/contact" className="link">Ask us</Link>.</p></div>
          <FaqList items={storeFaq(settings)} />
        </div>
      </section>

      {blogs.length > 0 && (
        <section aria-labelledby="journal" className="py-16 lg:py-24">
          <div className="wrap">
            <div className="flex flex-wrap items-end justify-between gap-4"><h2 id="journal" className="title">From the journal</h2><Link href="/blog" className="link inline-flex min-h-11 items-center">All articles</Link></div>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {blogs.slice(0, 3).map(b => (
                <article key={b.id} className="group"><Link href={`/blog/${b.id}`} className="block"><span className="photo-zoom relative block aspect-[3/2] bg-stone">{b.imageUrl && <Image src={b.imageUrl} alt="" fill sizes="(max-width: 767px) 100vw, 33vw" className="object-cover" />}</span><h3 className="subtitle mt-4 group-hover:underline group-hover:decoration-gold group-hover:decoration-1 group-hover:underline-offset-4">{b.title}</h3></Link></article>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  )
}
