import type { ReactNode } from "react"
import PageBreadcrumb from "@/components/page-breadcrumb"
import { pictureAlt } from "@/lib/pictures"
import { BreadcrumbSchema } from "@/components/seo-schemas"

/** A page heading set inside a picture. Wide and phone files are named <image>-<size>.webp in /public/brand. */
export default function PhotoHead({ title, intro, crumbs, path, wide, phone, focus = "50% 40%" }: { title: string; intro?: ReactNode; crumbs?: { label: string; href?: string }[]; path: string; wide: string; phone: string; focus?: string }) {
  const trail = crumbs || [{ label: title }]
  return (
    <div className="photo-head on-green relative isolate overflow-hidden bg-green-deep text-white">
      <picture className="head-photo absolute inset-0 -z-10">
        <source media="(max-width: 767px)" srcSet={`/brand/${phone}.webp`} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/brand/${wide}.webp`} alt={pictureAlt(wide)} width={1408} height={704} fetchPriority="high" decoding="async" style={{ objectPosition: focus }} className="size-full object-cover" />
      </picture>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_top,rgb(8_24_18/.88),rgb(8_24_18/.38)_60%,rgb(8_24_18/.45))] md:bg-[linear-gradient(80deg,rgb(8_24_18/.88),rgb(8_24_18/.3)_62%,rgb(8_24_18/.12))]" />
      <div className="wrap flex min-h-[22rem] flex-col pb-10 pt-4 md:min-h-[26rem] md:pb-14 md:pt-7">
        <PageBreadcrumb items={trail} />
        <BreadcrumbSchema items={trail.map((c, i) => ({ name: c.label, url: c.href || (i === trail.length - 1 ? path : undefined) }))} />
        <div className="mt-auto pt-16">
          <h1 className="display max-w-[14ch] text-[clamp(2.9rem,2rem+4vw,5.75rem)]">{title}</h1>
          {intro && <div className="mt-4 max-w-[52ch] text-lg">{intro}</div>}
        </div>
      </div>
    </div>
  )
}
