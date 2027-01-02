import Link from "next/link"
import PageHead from "@/components/store/page-head"
import { EMAIL, PHONE, PHONE_LINK, whatsapp } from "@/lib/contact"

export interface PolicySection { title: string; body?: string[]; list?: string[]; steps?: string[] }

export default function Policy({ title, path, intro, updated, sections }: { title: string; path: string; intro: string; updated: string; sections: PolicySection[] }) {
  const id = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-")
  return (
    <>
      <PageHead title={title} path={path} intro={intro} />
      <div className="wrap grid gap-12 pb-20 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-20">
        <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start"><ul className="border-t border-line">{sections.map(s => <li key={s.title} className="border-b border-line"><a href={`#${id(s.title)}`} className="flex min-h-11 items-center py-2 hover:underline hover:decoration-gold hover:underline-offset-4">{s.title}</a></li>)}</ul></nav>
        <div className="prose-by">
          <p className="text-quiet">Last updated {updated}</p>
          {sections.map(s => (
            <section key={s.title} aria-labelledby={id(s.title)}>
              <h2 id={id(s.title)} className="scroll-mt-28">{s.title}</h2>
              {s.body?.map(p => <p key={p}>{p}</p>)}
              {s.list && <ul>{s.list.map(p => <li key={p}>{p}</li>)}</ul>}
              {s.steps && <ol>{s.steps.map(p => <li key={p}>{p}</li>)}</ol>}
            </section>
          ))}
          <section aria-labelledby="questions"><h2 id="questions">Questions</h2><p>Message us on <a href={whatsapp()}>WhatsApp</a>, call <a href={PHONE_LINK}>{PHONE}</a> or write to <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. You can also use the <Link href="/contact">contact form</Link>.</p></section>
        </div>
      </div>
    </>
  )
}
