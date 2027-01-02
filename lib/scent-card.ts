import type { BottleName } from "@/components/three/bottles"

/** What is written on a card. It travels after the # in the link, so it never reaches our server or anyone's statistics. */
export interface CardWords { to: string; from: string; say: string }
export const CARD_LIMITS = { to: 24, from: 24, say: 140 } as const
const SITE = "https://www.bilalyousaf12.store"

// A card carries wishes, not web addresses or numbers to call, so nobody can misuse our name.
const clean = (value: string | null, max: number) => (value || "")
  .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, " ")
  .replace(/\S*(?:https?:|www\.)\S*/gi, "").replace(/\S+\.[a-z]{2,}(?:\/\S*)?(?=\s|$)/gi, "").replace(/\+?\d[\d\s-]{7,}\d/g, "")
  .replace(/\s+/g, " ").trim().slice(0, max)

export const tidyCard = (c: CardWords): CardWords => ({ to: clean(c.to, CARD_LIMITS.to), from: clean(c.from, CARD_LIMITS.from), say: clean(c.say, CARD_LIMITS.say) })

export function readCard(hash: string): CardWords {
  const q = new URLSearchParams(hash.replace(/^#/, ""))
  return tidyCard({ to: q.get("to") || "", from: q.get("from") || "", say: q.get("say") || "" })
}

export function cardLink(bottle: BottleName, words: CardWords, site = SITE) {
  const q = new URLSearchParams(Object.entries(tidyCard(words)).filter(([, v]) => v)).toString()
  return `${site}/card/${bottle}${q ? `#${q}` : ""}`
}
