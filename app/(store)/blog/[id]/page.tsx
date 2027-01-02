import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import PageBreadcrumb from "@/components/page-breadcrumb"
import { BlogPostSchema, BreadcrumbSchema } from "@/components/seo-schemas"
import ArticleTools from "@/components/store/article-tools"
import ProductTile from "@/components/store/product-tile"
import { getProducts, getPublishedBlog, getPublishedBlogs, getReviews } from "@/lib/catalog"
import { ratingFor } from "@/lib/ratings"
import { absoluteUrl, isoDate } from "@/lib/seo"
import { safeHtml } from "@/lib/server/safe-html"
import { longDate } from "@/lib/dates"

export const generateStaticParams = async () => (await getPublishedBlogs()).map(p => ({ id: p.id }))

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const post = await getPublishedBlog(id)
  if (!post) notFound()
  const [posts, products, { reviews }] = await Promise.all([getPublishedBlogs(), getProducts(), getReviews()])
  const related = posts.filter(p => p.id !== id).sort((a, b) => Number(b.category === post.category) - Number(a.category === post.category)).slice(0, 3)
  const html = /<[a-z][^>]*>/i.test(post.content)
  return (
    <>
      <BlogPostSchema title={post.title} description={post.excerpt} image={post.imageUrl} author={post.author} datePublished={isoDate(post.createdAt) || ""} dateModified={isoDate(post.updatedAt)} url={absoluteUrl(`/blog/${id}`)} />
      <BreadcrumbSchema items={[{ name: "Journal", url: "/blog" }, { name: post.title, url: `/blog/${id}` }]} />
      <div className="wrap pt-5 lg:pt-8"><PageBreadcrumb items={[{ label: "Journal", href: "/blog" }, { label: post.title }]} /></div>
      <article>
        <header className="wrap pb-8 pt-4 lg:pb-12"><h1 className="display max-w-[20ch] text-[clamp(2.4rem,1.6rem+3.2vw,4.5rem)]">{post.title}</h1><p className="mt-5 text-quiet">{[post.author && `By ${post.author}`, longDate(post.createdAt), post.readTime].filter(Boolean).join(", ")}</p></header>
        {post.imageUrl && <div className="wrap"><div className="relative -mx-5 aspect-[3/2] bg-stone lg:mx-0 lg:aspect-[21/9]"><Image src={post.imageUrl} alt="" fill priority sizes="(max-width: 1280px) 100vw, 1200px" className="object-cover" /></div></div>}
        <div className="wrap py-12 lg:py-16"><div className="mx-auto max-w-[68ch]">
          {html ? <div className="prose-by text-lg" dangerouslySetInnerHTML={{ __html: safeHtml(post.content) }} /> : <div className="prose-by text-lg">{post.content.split(/\n\s*\n/).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}</div>}
          <ArticleTools post={{ id, title: post.title, imageUrl: post.imageUrl, category: post.category }} />
        </div></div>
      </article>
      <section aria-labelledby="try" className="bg-muted"><div className="wrap py-16 lg:py-20"><h2 id="try" className="title">The perfumes</h2><div className="mt-8 grid gap-y-14 sm:grid-cols-2 sm:gap-x-5 lg:grid-cols-3 lg:gap-x-6">{products.filter(p => !p.isTester).slice(0, 3).map(p => <ProductTile key={p.id} product={p} rating={ratingFor(reviews, p.id)} />)}</div></div></section>
      {related.length > 0 && <section aria-labelledby="more" className="wrap py-16"><h2 id="more" className="title">Read next</h2><ul className="mt-6 border-t border-line">{related.map(p => <li key={p.id} className="border-b border-line"><Link href={`/blog/${p.id}`} className="subtitle block py-5 hover:underline hover:decoration-gold hover:decoration-1 hover:underline-offset-4">{p.title}</Link></li>)}</ul></section>}
    </>
  )
}
