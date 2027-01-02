"use client"

import { useEffect, useState } from "react"
import { Link2 } from "lucide-react"
import { WhatsApp } from "@/components/store/icons"
import ScentArch, { type Scent } from "@/components/store/scent-arch"
import { CARD_LIMITS, cardLink, tidyCard, type CardWords } from "@/lib/scent-card"

const WISHES = ["Eid Mubarak! This one made me think of you.", "Happy birthday! I think this scent is yours.", "Shukriya, for everything.", "Hint: this is the one I want."]

/** Write a card. Deliberately not a <form>: nothing typed here is recorded. */
export default function CardMaker({ scents }: { scents: Scent[] }) {
  const [at, setAt] = useState(0)
  const [words, setWords] = useState<CardWords>({ to: "", from: "", say: WISHES[0] })
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    const asked = scents.findIndex(s => s.bottle === new URLSearchParams(location.search).get("perfume"))
    if (asked > 0) setAt(asked)
  }, [scents])
  const scent = scents[at]
  const set = (key: keyof CardWords) => (e: { target: { value: string } }) => { setCopied(false); setWords(w => ({ ...w, [key]: e.target.value })) }
  const link = () => cardLink(scent.bottle, words, location.origin)
  const shown = tidyCard(words)
  const send = () => window.open(`https://wa.me/?text=${encodeURIComponent(`${shown.to ? `${shown.to}, a` : "A"} scent card for you${shown.from ? ` from ${shown.from}` : ""}. Open the door:\n${link()}`)}`, "_blank", "noopener")
  const copy = async () => { try { await navigator.clipboard.writeText(link()); setCopied(true) } catch { window.prompt("Copy this link", link()) } }
  return (
    <div className="wrap grid items-start gap-12 pb-20 pt-10 lg:grid-cols-[1fr_27rem] lg:gap-20 lg:pb-28 lg:pt-16">
      <div className="max-w-[36rem]">
        <fieldset>
          <legend className="label">Which perfume?</legend>
          <div className="grid grid-cols-3 gap-3">
            {scents.map((s, i) => (
              <label key={s.bottle} className={`cursor-pointer rounded-[3px] border p-3 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-green ${i === at ? "border-green bg-stone font-semibold shadow-[inset_0_0_0_1px_var(--green)]" : "border-input bg-white hover:border-ink"}`}>
                <input type="radio" name="perfume" checked={i === at} onChange={() => { setCopied(false); setAt(i) }} className="sr-only" />{s.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div><label htmlFor="card-to" className="label">Their name</label><input id="card-to" className="field" maxLength={CARD_LIMITS.to} value={words.to} onChange={set("to")} autoComplete="off" /></div>
          <div><label htmlFor="card-from" className="label">Your name</label><input id="card-from" className="field" maxLength={CARD_LIMITS.from} value={words.from} onChange={set("from")} autoComplete="off" /></div>
        </div>
        <div className="mt-5">
          <label htmlFor="card-say" className="label">Your message</label>
          <textarea id="card-say" className="field" rows={3} maxLength={CARD_LIMITS.say} value={words.say} onChange={set("say")} aria-describedby="card-hint" />
          <p id="card-hint" className="hint">{CARD_LIMITS.say - words.say.length} letters left. Links and phone numbers are left out.</p>
          <div className="mt-2 flex flex-wrap gap-x-5" role="group" aria-label="Ready messages">{WISHES.map(w => <button key={w} type="button" className="link min-h-11 text-left text-[.9375rem]" onClick={() => set("say")({ target: { value: w } })}>{w.split(/[!,:]/)[0]}</button>)}</div>
        </div>
        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" onClick={send} className="btn btn-green"><WhatsApp /> Send on WhatsApp</button>
          <button type="button" onClick={copy} className="btn btn-line"><Link2 size={18} strokeWidth={1.6} /><span aria-live="polite">{copied ? "Link copied" : "Copy the link"}</span></button>
        </div>
        <p className="mt-5 text-quiet">It is free. The words stay inside the link, so we never see or keep them.</p>
      </div>
      <div className="mx-auto w-[min(23rem,84vw)] lg:sticky lg:top-28 lg:w-full">
        <ScentArch scents={scents} active={scent.bottle} label={`Your card, with ${scent.name}`} />
        <div className="mt-6 text-center [overflow-wrap:anywhere]">
          <p className="display text-4xl">{shown.to ? `For ${shown.to}` : "For someone dear"}</p>
          {shown.say && <p className="mt-3 text-lg">{shown.say}</p>}
          {shown.from && <p className="mt-2 text-quiet">From {shown.from}</p>}
        </div>
      </div>
    </div>
  )
}
