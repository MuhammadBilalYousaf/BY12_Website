import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"

export const metadata: Metadata = { title: { absolute: "Page not found | BY12" }, robots: { index: false, follow: true } }

export default function NotFound() {
  return (
    <main className="wrap grid min-h-screen items-center gap-10 py-12 md:grid-cols-2 lg:gap-20">
      <Image src="/brand/niche-1000.webp" alt="An empty carved stone niche" width={1000} height={1250} priority sizes="(max-width: 767px) 70vw, 40vw" className="mx-auto aspect-[4/5] w-[70%] object-cover md:w-full md:max-w-md" />
      <div>
        <Link href="/" aria-label="BY12 home" className="mb-8 inline-block"><Image src="/brand/by12-gold-lockup.webp" alt="BY12" width={689} height={312} unoptimized className="h-11 w-auto" /></Link>
        <h1 className="title">This niche is empty</h1>
        <p className="mt-4 max-w-[42ch] text-lg">The page has moved or never existed. The perfumes are still where they belong.</p>
        <div className="mt-8 flex flex-wrap gap-3"><Link href="/shop" className="btn btn-green">See the perfumes</Link><Link href="/" className="btn btn-line">Go home</Link></div>
      </div>
    </main>
  )
}
