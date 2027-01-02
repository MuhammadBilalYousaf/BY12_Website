import type { ReactNode } from "react"
import PageBreadcrumb from "@/components/page-breadcrumb"
import { BreadcrumbSchema } from "@/components/seo-schemas"

export default function PageHead({ title, intro, crumbs, path, children }: { title: string; intro?: ReactNode; crumbs?: { label: string; href?: string }[]; path?: string; children?: ReactNode }) {
  const trail = crumbs || [{ label: title }]
  return (
    <div className="wrap pb-10 pt-5 lg:pb-14 lg:pt-8">
      <PageBreadcrumb items={trail} />
      <BreadcrumbSchema items={trail.map((c, i) => ({ name: c.label, url: c.href || (i === trail.length - 1 ? path : undefined) }))} />
      <h1 className="display mt-4 text-[clamp(2.5rem,1.7rem+3.2vw,4.5rem)]">{title}</h1>
      {intro && <div className="mt-4 max-w-[60ch] text-lg">{intro}</div>}
      {children}
    </div>
  )
}
