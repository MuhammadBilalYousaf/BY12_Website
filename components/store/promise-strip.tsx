/** The facts people check before buying, always moving past under the first screen. */
export default function PromiseStrip({ items }: { items: string[] }) {
  return (
    <div className="strip bg-green text-white">
      <ul className="sr-only">{items.map(i => <li key={i}>{i}</li>)}</ul>
      <div aria-hidden="true" className="strip-track">
        {[0, 1].map(half => <div key={half} className="strip-half">{[...items, ...items].map((item, i) => <span key={i} className="flex items-center gap-10 whitespace-nowrap"><span className="display text-2xl">{item}</span><svg viewBox="0 0 56 56" className="size-4 shrink-0 fill-gold-light"><path d="M28 3l9 9h10v10l6 6-6 6v10H37l-9 9-9-9H9V34l-6-6 6-6V12h10z" /></svg></span>)}</div>)}
      </div>
    </div>
  )
}
