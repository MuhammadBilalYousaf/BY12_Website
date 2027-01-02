import Link from "next/link"

const COLUMNS = [["life-attar", "door-women", "life-beans"], ["life-ravla", "life-market", "door-man"], ["life-corridor", "life-coffeeno", "door-gifts"], ["life-signature", "life-peonies", "door-everyone"]]

/** Columns of pictures that slide past each other while the page scrolls. */
export default function LahoreWall() {
  return (
    <section aria-labelledby="lahore" className="on-green relative h-[46rem] overflow-hidden bg-green-deep text-white md:h-[52rem]">
      <div aria-hidden="true" className="absolute inset-x-0 -top-10 grid grid-cols-3 gap-3 px-3 md:grid-cols-4 md:gap-5 md:px-5">
        {COLUMNS.map((column, i) => (
          <div key={i} className={`wall-column flex flex-col gap-3 md:gap-5 ${i === 3 ? "hidden md:flex" : ""}`} data-way={i % 2 ? "down" : "up"}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {[...column, column[0]].map((name, k) => <img key={k} src={`/brand/${name}-560.webp`} alt="" width={560} height={700} loading="lazy" decoding="async" className="aspect-[4/5] w-full rounded-sm object-cover" />)}
          </div>
        ))}
      </div>
      <div className="wall-shade absolute inset-0" />
      <div className="absolute inset-0 grid place-items-center px-5">
        <div className="lahore-door rise text-center">
          <h2 id="lahore" className="title">Inspired by old Lahore</h2>
          <p className="mx-auto mt-4 max-w-[26ch] text-lg">Marigold markets, rooftop evenings and the small wall niche where every home kept its attar.</p>
          <Link href="/about" className="btn btn-pale mt-6">Read our story</Link>
        </div>
      </div>
    </section>
  )
}
