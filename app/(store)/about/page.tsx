import Link from "next/link"
import PhotoHead from "@/components/store/photo-head"
import Banner from "@/components/store/banner"

export default function AboutPage() {
  return (
    <>
      <PhotoHead wide="world-signature-2048" phone="world-signature-phone-860" focus="50% 45%" title="Our story" path="/about" intro="BY12 began as one student's idea in a university room. The name is short for Bilal Yousaf 12." />
      <article className="wrap grid gap-10 py-16 lg:grid-cols-[20rem_1fr] lg:gap-20 lg:py-24">
        <h2 className="title">Written by Bilal</h2>
        <div className="prose-by text-lg">
          <p>My name is Bilal Yousaf, and I am the founder of BY12 Perfumes. I was a software engineering student at COMSATS University Islamabad, learning about technology, digital marketing and online business. I worked in social media and helped other brands grow. It taught me something simple: a good product, honestly presented, stays with people.</p>
          <p>I was also fascinated by fragrance. A perfume can bring back a person or a whole summer in one second. But the perfumes people around me loved were priced for special occasions. I wanted one you could wear on an ordinary Tuesday.</p>
          <p>That is why BY12 exists. We take our direction from fragrances the world already loves, and we make our own perfumes that more people can afford.</p>
          <p>What started as an idea is now a small, growing house with its own names, its own bottles and customers across Pakistan. Thank you for being part of it.</p>
        </div>
      </article>
      <Banner name="hero" small={1400} large={2048} alt="Coffeeno, Signature and Ravla standing in carved stone niches" className="rise h-[60vw] max-h-[38rem] w-full object-cover object-right" />
      <section aria-labelledby="taaq" className="on-green bg-green text-white">
        <div className="grid lg:grid-cols-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/niche-1000.webp" alt="An empty carved stone niche in soft daylight" loading="lazy" className="h-full max-h-[40rem] w-full object-cover" />
          <div className="self-center px-5 py-14 lg:px-16">
            <h2 id="taaq" className="title">Why the niche?</h2>
            <p className="mt-5 max-w-[48ch] text-lg">The walls of old Lahore homes have small arched niches. In Urdu we call one a taaq. It held the things a family reached for every day and wanted to keep safe: a lamp, a book, a bottle of attar.</p>
            <p className="mt-4 max-w-[48ch] text-lg">It felt like the right home for our perfumes. Each one gets a place of its own, in its own colour of light.</p>
          </div>
        </div>
      </section>
      <section aria-labelledby="promise" className="wrap py-16 lg:py-24">
        <h2 id="promise" className="title">What you can expect from us</h2>
        <dl className="mt-8 grid gap-8 md:grid-cols-3">
          {[["Clear names", "If a scent is inspired by another perfume, its name says so. You are always buying a BY12 product."], ["Try before a bottle", "Start with a 3ml tester and decide on your own skin."], ["A person who answers", "Message us on WhatsApp and we will help you choose."]].map(([t, d]) => <div key={t} className="border-t border-line pt-5"><dt className="subtitle">{t}</dt><dd className="mt-2">{d}</dd></div>)}
        </dl>
        <div className="mt-12 flex flex-wrap gap-3"><Link href="/shop" className="btn btn-green">See the perfumes</Link><Link href="/contact" className="btn btn-line">Contact us</Link></div>
      </section>
    </>
  )
}
