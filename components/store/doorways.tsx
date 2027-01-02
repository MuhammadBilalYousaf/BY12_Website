import Link from "next/link"

export interface Door { href: string; label: string; note: string; image: string }

/** Categories as a row of haveli doorways. */
export default function Doorways({ doors }: { doors: Door[] }) {
  return (
    <section aria-labelledby="doors" className="overflow-hidden py-16 lg:py-24">
      <div className="wrap rise text-center"><h2 id="doors" className="title">Which door is yours?</h2></div>
      <ul className="doors mt-9 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-3 [scrollbar-width:none] md:mx-auto md:grid md:max-w-[90rem] md:grid-cols-5 md:gap-5 md:overflow-visible lg:px-10">
        {doors.map((d, i) => (
          <li key={d.href} className="rise w-[62vw] max-w-[17rem] shrink-0 snap-center md:w-auto md:max-w-none" style={{ "--i": i } as React.CSSProperties}>
            <Link href={d.href} className="door group block text-center">
              <span className="door-arch">
                <span className="door-inside">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/brand/door-${d.image}-560.webp`} srcSet={`/brand/door-${d.image}-560.webp 560w, /brand/door-${d.image}-1000.webp 1000w`} sizes="(max-width: 767px) 62vw, 19vw" alt="" width={560} height={747} loading="lazy" decoding="async" />
                </span>
              </span>
              <span className="display mt-4 block text-[1.75rem] leading-tight">{d.label}</span>
              <span className="mt-1 block text-quiet">{d.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
