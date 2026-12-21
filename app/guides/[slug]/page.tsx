import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import Navbar from "@/components/navbar"
import Footer from "@/components/footer"
import PageBreadcrumb from "@/components/page-breadcrumb"
import { BreadcrumbSchema } from "@/components/seo-schemas"
import BottleComparison from "@/components/bottle-comparison"
import { getProducts } from "@/lib/catalog"
import { GUIDES, bottleOptions, matchingTesters } from "@/lib/buying-guide"
import { absoluteUrl, jsonLd, pageMetadata, plainText } from "@/lib/seo"
import type { Product } from "@/lib/types"

export const dynamic = "force-dynamic"

function guideFor(slug: string) {
  const guide = GUIDES.find(item => item.slug === slug)
  if (!guide) notFound()
  return guide
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const guide = guideFor((await params).slug)
  return pageMetadata({ title: guide.title, description: guide.description, path: `/guides/${guide.slug}`, type: "article" })
}

function ProductLinks({ products }: { products: Product[] }) {
  return <ul className="space-y-3">{products.map(product => <li key={product.id}><Link className="text-accent hover:underline" href={`/product/${product.id}`}>{product.name}</Link><span className="text-slate-400"> — {bottleOptions(product).map(option => `${option.size}ml`).join(" / ") || "View current options"}</span></li>)}</ul>
}

function BottleSizeGuide({ products }: { products: Product[] }) {
  return <>
    <p>A bottle-size decision is a trade-off between upfront cost and how much fragrance you want to buy. If you are choosing between a 30ml and 50ml BY12 perfume, compare the actual size prices on the product page. The bottle with the lowest total price is not always the one with the lowest price per ml.</p>
    <section><h2>What is the difference between 30ml and 50ml?</h2><p>A 50ml bottle contains 20ml more fragrance than a 30ml bottle. That is about 67% more volume. This does not mean it lasts 67% longer on your skin: bottle volume and fragrance performance are different things. How long the bottle lasts also depends on how much you apply and how often you wear it.</p></section>
    <section><h2>Compare current BY12 size prices</h2><p>The tables below use the current catalog’s size prices, including a listed size sale when one is active. Price per ml is the bottle price divided by its stated volume. Delivery is separate and appears at checkout.</p>
      <div className="space-y-8 mt-6">{products.filter(product => bottleOptions(product).length).map(product => <section key={product.id}><h3><Link href={`/product/${product.id}`}>{product.name}</Link></h3><BottleComparison product={product} /></section>)}</div>
    </section>
    <section><h2>When a smaller bottle can make sense</h2><p>A smaller bottle can be a practical choice if you want to spend less upfront, rotate between several fragrances or decide how often you will reach for a scent. Compare the actual price before choosing; a sale can change which size suits your budget.</p><p>If you have never tried the fragrance, a smaller full bottle is still a purchase commitment. Check <Link href="/testers">BY12 testers</Link> for any available sample first. Read its stated size and stock status, and remember that delivery charges can apply to a free sample.</p></section>
    <section><h2>When to consider a larger bottle</h2><p>If you already enjoy a fragrance and wear it regularly, a larger bottle may offer a lower price per ml. Use the comparison rather than assuming it will always be better value. Both the bottle price and the total with delivery should fit your budget.</p></section>
    <section><h2>Check these details before ordering</h2><ul><li>Confirm the selected size and its current price.</li><li>Check availability for that size, rather than the product’s overall stock.</li><li>Review the cart’s delivery charge and final total.</li><li>Read the <Link href="/refund">return policy</Link> before opening or using a product you may wish to return.</li></ul><p>Once you have chosen, open the size link in the table to view that option on its product page. If you need help, <Link href="/contact">contact BY12</Link> before placing the order.</p></section>
  </>
}

function FragranceComparisonGuide({ products, testers }: { products: Product[]; testers: Product[] }) {
  const comparison = ["coffeeno_impression_of_khamrah_qahwa", "ravla_inspired_by_gucci_flora"].flatMap(id => products.filter(product => product.id === id))
  return <>
    <p>Coffeeno and Ravla are BY12 perfumes with different inspiration references and scent descriptions. This comparison brings their current catalog information together so you can choose what to explore, compare the actual size prices and check whether a matching sample is available.</p>
    <section><h2>How are Coffeeno and Ravla different?</h2><p>Start with the product’s own description, rather than assuming all inspired perfumes smell alike. Each name identifies a different reference fragrance. You are buying a BY12 product, and the reference does not establish identical ingredients, a similarity percentage or a particular wear time.</p>
      <div className="space-y-8">{comparison.map(product => <section key={product.id}>
        <h3><Link href={`/product/${product.id}`}>{product.name}</Link></h3>
        {product.description && <p>{plainText(product.description.split(/\n\s*\n/)[0])}</p>}
        <p>Listed in BY12’s <Link href={`/shop/${product.category.toLowerCase()}`}>{product.category.toLowerCase()} perfume collection</Link>. Use the description and your personal preference to decide what to try.</p>
      </section>)}</div>
    </section>
    <section><h2>Compare current bottle sizes and prices</h2><p>Use the live catalog tables below to compare the available volumes, current prices and price per ml. A size sale can change the comparison. Delivery is separate and the checkout shows the final total.</p>
      <div className="space-y-8">{comparison.map(product => <section key={product.id}><h3>{product.name.split(/\s[-–—]\s/)[0]} sizes, price and stock</h3><BottleComparison product={product} /></section>)}</div>
      <p>For help deciding between volumes, read <Link href="/guides/30ml-vs-50ml-perfume">30ml vs 50ml perfume: compare bottle sizes</Link>.</p>
    </section>
    <section><h2>Can I try a Coffeeno or Ravla sample first?</h2><p>Check each matching tester’s current stock before ordering. A listed sample can be out of stock, and delivery charges can apply even when its product price is zero.</p>
      <ul>{comparison.flatMap(product => matchingTesters(product, testers)).map(tester => <li key={tester.id}><Link href={`/product/${tester.id}`}>{tester.name}</Link> — {(tester.testerQuantity || 0) > 0 ? "In stock" : "Out of stock"}</li>)}</ul>
      <p>Browse the <Link href="/testers">perfume testers and samples collection</Link> for current options. A full bottle’s availability does not establish that its tester is also available.</p>
    </section>
    <section><h2>Which BY12 perfume should I choose?</h2><p>Choose the scent description that appeals to you, then compare its available size and total cost. If both interest you, try their available samples separately and record what you prefer before buying a full bottle. There is no single best choice for every person, and another shopper’s experience does not guarantee yours.</p><p>Read the <Link href="/refund">return policy</Link> before opening a product you may want to return, or <Link href="/contact">contact BY12</Link> for product-specific questions.</p></section>
  </>
}

function InspiredGuide({ products }: { products: Product[] }) {
  return <>
    <p>BY12 sells its own inspired fragrances in Pakistan. On a BY12 product page, a phrase such as “inspired by” or “impression of” identifies the fragrance being referenced. The product brand you are buying is BY12. This distinction helps you understand the listing before comparing scent descriptions, bottle sizes and prices.</p>
    <section><h2>Read the product name and brand together</h2><p>Start with the BY12 fragrance name, then read the inspiration reference and the description beneath it. An inspiration name helps explain how the product is presented; it does not establish a specific similarity percentage, identical ingredients or a guaranteed wear time. If you need more detail about the reference, ask BY12 before ordering.</p><p>These are the current full-bottle products to explore:</p><ProductLinks products={products} /></section>
    <section><h2>Choose by the details that matter to you</h2><p>Look for the scent description and any notes actually listed for the product. Decide whether that description sounds like something you would enjoy wearing. A category such as men or women is a way to browse the catalog; your personal preference is still part of the choice.</p><p>Scent notes describe an aroma profile. They are not the same as an ingredient or allergen declaration. Contact BY12 for product-specific information if that is important to your purchase.</p></section>
    <section><h2>Try an available sample before a full bottle</h2><p>Check the <Link href="/testers">testers collection</Link> for a sample of the fragrance you are considering. Use the size and availability shown on that sample’s page. An out-of-stock sample is not ready to order, and a free sample can still have a delivery charge.</p><p>Sampling is a way to decide whether you enjoy the fragrance yourself. Avoid assuming another person’s review guarantees the same experience for you: preference and perceived performance can vary.</p></section>
    <section><h2>Compare bottle sizes using the current price</h2><p>When more than one size is listed, compare both the upfront amount and the price per ml. Our <Link href="/guides/30ml-vs-50ml-perfume">30ml vs 50ml perfume guide</Link> uses the catalog’s current size prices. Select your preferred size on the product page and check the cart total before ordering.</p></section>
    <section><h2>Know the order terms before buying</h2><p>Review availability, delivery charges and the <Link href="/refund">return policy</Link>. You can also <Link href="/about">read BY12’s story</Link> or <Link href="/contact">contact the brand</Link> with questions about a product. Clear product information is more useful for your decision than a broad claim that every inspired fragrance suits everyone.</p></section>
  </>
}

function LastLongerGuide() {
  return <>
    <p>How long a perfume lasts depends on the fragrance itself, your skin, the weather and how you apply it. You cannot change the formula, but these habits help any perfume, including BY12 fragrances, stay with you for longer.</p>
    <section><h2>1. Apply after a shower, on moisturised skin</h2><p>Fragrance holds better on hydrated skin. Apply an unscented lotion first, then spray your perfume.</p></section>
    <section><h2>2. Spray on pulse points</h2><p>Wrists, the sides of the neck, behind the ears and the inner elbows are warm areas that help the scent develop through the day.</p></section>
    <section><h2>3. Do not rub your wrists together</h2><p>Rubbing breaks down the lighter top notes faster. Spray and let it dry on its own.</p></section>
    <section><h2>4. Spray a little on clothes</h2><p>Fabric often holds scent longer than skin. Test on a hidden area first, as some fragrances can mark light or delicate fabrics.</p></section>
    <section><h2>5. Spray your hair or hairbrush lightly</h2><p>A light mist on a hairbrush leaves a soft trail as you move. Avoid soaking the hair, as alcohol can dry it.</p></section>
    <section><h2>6. Use the right number of sprays</h2><p>Two to four sprays is enough for most people. More is not always better, especially in an office or a closed space.</p></section>
    <section><h2>7. Store the bottle away from heat and sunlight</h2><p>Heat, light and humidity can change a fragrance over time. Keep your bottle in its box or a cool drawer, not in the bathroom or the car.</p></section>
    <section><h2>8. Keep the cap on</h2><p>Closing the bottle after use helps protect the fragrance from air.</p></section>
    <section><h2>9. Carry a small size for top-ups</h2><p>In hot Pakistani summers fragrance fades faster. A smaller bottle in your bag makes a midday refresh easy. Compare sizes in our <Link href="/guides/30ml-vs-50ml-perfume">30ml vs 50ml guide</Link>.</p></section>
    <section><h2>Choose a fragrance you enjoy wearing</h2><p>Explore the <Link href="/shop">BY12 collection</Link> or try an available <Link href="/testers">sample</Link> first.</p></section>
  </>
}

function GiftGuide() {
  return <>
    <p>A perfume is one of the most personal gifts you can give. Whether it is for Eid, a wedding, a birthday or an anniversary, these steps help you choose a scent the person will actually wear.</p>
    <section><h2>Think about their style</h2><p>Notice what they already wear. Someone who likes warm, sweet or coffee-like scents may enjoy a richer fragrance, while someone who prefers fresh or floral scents may like something lighter. Read each product's scent description before choosing.</p></section>
    <section><h2>Choose for him or for her</h2><p>Browse the <Link href="/shop/men">men's perfumes</Link> and <Link href="/shop/women">women's perfumes</Link>. Categories are a starting point; personal taste matters more.</p></section>
    <section><h2>Pick a size that fits the occasion</h2><p>A 30ml bottle is a good first gift when you are unsure of their taste. A 50ml bottle suits someone who already loves that scent. Compare prices in our <Link href="/guides/30ml-vs-50ml-perfume">size guide</Link>.</p></section>
    <section><h2>Try a sample first if you can</h2><p>If you have time, order an available <Link href="/testers">tester</Link> to check the scent yourself before buying the full bottle.</p></section>
    <section><h2>Order early for Eid and weddings</h2><p>Delivery usually takes 2 to 5 working days, and couriers get busy before Eid and the wedding season. Order a week ahead to be safe. Delivery is Rs. 250 and free on orders over Rs. 4,000, and you can pay with Cash on Delivery.</p></section>
    <section><h2>Check the return policy</h2><p>Unopened products can be returned within 7 days. Read the <Link href="/refund">refund policy</Link>, or <Link href="/contact">contact BY12</Link> for gift advice.</p></section>
  </>
}

function OrderGuide() {
  return <>
    <p>Ordering perfume online in Pakistan is simple at BY12. Here is how it works from choosing a fragrance to receiving your parcel.</p>
    <section><h2>Step 1: Choose your perfume</h2><p>Open the <Link href="/shop">BY12 shop</Link> and read the scent description of each perfume. If you are unsure, compare them in our <Link href="/guides/coffeeno-vs-ravla">Coffeeno vs Ravla guide</Link>.</p></section>
    <section><h2>Step 2: Select the size</h2><p>On the product page, choose 30ml or 50ml. The price and stock update for the size you pick.</p></section>
    <section><h2>Step 3: Add to cart and check out</h2><p>Enter your name, phone number and full address. Double-check the city and phone number so the courier can reach you.</p></section>
    <section><h2>Step 4: Pay with Cash on Delivery</h2><p>You pay when the parcel arrives. Delivery is Rs. 250, and free on orders over Rs. 4,000.</p></section>
    <section><h2>Step 5: Track your order</h2><p>Orders usually arrive in 2 to 5 working days. Use the <Link href="/track-order">order tracking page</Link> to see the status.</p></section>
    <section><h2>Returns</h2><p>Unopened products can be returned within 7 days. See the <Link href="/refund">refund policy</Link>, or <Link href="/contact">contact BY12</Link> if you need help with an order.</p></section>
  </>
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = guideFor((await params).slug)
  const allProducts = await getProducts()
  const products = allProducts.filter(product => !product.isTester)
  const path = `/guides/${guide.slug}`
  const article = { "@context": "https://schema.org", "@type": "Article", headline: guide.title, description: guide.description, mainEntityOfPage: absoluteUrl(path), image: absoluteUrl("/opengraph-image"), author: { "@type": "Organization", name: "BY12 Perfumes", url: absoluteUrl("/about") }, publisher: { "@type": "Organization", "@id": absoluteUrl("/#organization"), name: "BY12 Perfumes" }, inLanguage: "en" }
  return <><Navbar /><main className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(article) }} />
    <BreadcrumbSchema items={[{ name: "Buying Guides", url: "/guides" }, { name: guide.title }]} />
    <div className="max-w-5xl mx-auto px-4 py-8"><PageBreadcrumb items={[{ label: "Buying Guides", href: "/guides" }, { label: guide.title }]} /></div>
    <article className="max-w-4xl mx-auto px-4 pb-16">
      <header className="py-6 mb-8 border-b border-slate-700"><p className="text-accent text-sm uppercase tracking-widest mb-4">BY12 buying guide</p><h1 className="text-3xl md:text-5xl font-bold text-white leading-tight mb-5">{guide.title}</h1><p className="text-lg text-slate-300 leading-relaxed">{guide.description}</p></header>
      <div className="text-slate-300 leading-relaxed space-y-6 [&_section]:space-y-4 [&_section]:pt-3 [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-white [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-white [&_a]:text-accent [&_a:hover]:underline [&_ul]:list-disc [&_ul]:pl-5 [&_li]:mb-2">
        {guide.slug === "how-to-make-perfume-last-longer" ? <LastLongerGuide /> : guide.slug === "perfume-gift-guide-pakistan" ? <GiftGuide /> : guide.slug === "order-perfume-online-pakistan" ? <OrderGuide /> : guide.slug === "30ml-vs-50ml-perfume" ? <BottleSizeGuide products={products} /> : guide.slug === "coffeeno-vs-ravla" ? <FragranceComparisonGuide products={products} testers={allProducts.filter(product => product.isTester)} /> : <InspiredGuide products={products} />}
      </div>
      <nav aria-label="Related buying guides" className="mt-12 pt-6 border-t border-slate-700 flex flex-col gap-3 text-accent">{GUIDES.filter(item => item.slug !== guide.slug).map(item => <Link className="hover:underline" key={item.slug} href={`/guides/${item.slug}`}>{item.title} →</Link>)}<Link href="/shop" className="hover:underline">Explore the BY12 collection →</Link></nav>
    </article>
  </main><Footer /></>
}
