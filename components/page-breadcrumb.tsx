import Link from "next/link"

export default function PageBreadcrumb({ items, className = "" }: { items: { label: string; href?: string }[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={`text-[.9375rem] text-quiet ${className}`}>
      <ol className="flex min-w-0 items-center gap-x-2 whitespace-nowrap">
        <li><Link href="/" className="inline-flex min-h-10 items-center hover:text-ink hover:underline">Home</Link></li>
        {items.map(i => <li key={i.label} className={`flex items-center gap-x-2 ${i.href ? "shrink-0" : "min-w-0"}`}><span aria-hidden="true">/</span>{i.href ? <Link href={i.href} className="inline-flex min-h-10 items-center hover:text-ink hover:underline">{i.label}</Link> : <span aria-current="page" className="truncate text-ink">{i.label}</span>}</li>)}
      </ol>
    </nav>
  )
}
