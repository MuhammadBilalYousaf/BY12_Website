import Image from "next/image"
import Link from "next/link"
import PhotoHead from "@/components/store/photo-head"
import { getPublishedBlogs } from "@/lib/catalog"
import { longDate } from "@/lib/dates"

export default async function BlogPage() {
  const posts = await getPublishedBlogs()
  const [first, ...rest] = [...posts.filter(p => p.featured), ...posts.filter(p => !p.featured)]
  return (
    <>
      <PhotoHead wide="head-market-1408" phone="head-market-phone-780" focus="50% 50%" title="Journal" path="/blog" intro="Notes on perfume: how it is worn, kept and chosen." />
      <div className="wrap pb-20 pt-10 lg:pt-16">
        {!first && <p className="text-lg">The first article is on its way. Until then, read our <Link href="/guides" className="link">perfume guides</Link>.</p>}
        {first && (
          <article className="group"><Link href={`/blog/${first.id}`} className="grid items-center gap-6 lg:grid-cols-2 lg:gap-14">
            <span className="photo-zoom relative block aspect-[3/2] bg-stone">{first.imageUrl && <Image src={first.imageUrl} alt="" fill priority sizes="(max-width: 1023px) 100vw, 50vw" className="object-cover" />}</span>
            <span><h2 className="title group-hover:underline group-hover:decoration-gold group-hover:decoration-1 group-hover:underline-offset-4">{first.title}</h2><p className="mt-4 text-lg">{first.excerpt}</p><p className="mt-4 text-quiet">{[longDate(first.createdAt), first.readTime].filter(Boolean).join(", ")}</p></span>
          </Link></article>
        )}
        <div className="mt-14 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map(p => <article key={p.id} className="group"><Link href={`/blog/${p.id}`} className="block"><span className="photo-zoom relative block aspect-[3/2] bg-stone">{p.imageUrl && <Image src={p.imageUrl} alt="" fill sizes="(max-width: 639px) 100vw, 33vw" className="object-cover" />}</span><h2 className="subtitle mt-4 group-hover:underline group-hover:decoration-gold group-hover:decoration-1 group-hover:underline-offset-4">{p.title}</h2><p className="mt-2 line-clamp-3">{p.excerpt}</p><p className="mt-3 text-[.9375rem] text-quiet">{[longDate(p.createdAt), p.readTime].filter(Boolean).join(", ")}</p></Link></article>)}
        </div>
      </div>
    </>
  )
}
