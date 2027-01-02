import test from "node:test"
import assert from "node:assert/strict"
import { cardLink, readCard } from "../lib/scent-card.ts"
import { HOTTEST, weatherAt } from "../lib/perfume-weather.ts"

test("a card survives the trip through its link", () => {
  const words = { to: "ثنا & Sana", from: "Ali", say: "Eid Mubarak! 100% yours, #1" }
  const link = cardLink("ravla", words)
  assert.ok(link.startsWith("https://www.bilalyousaf12.store/card/ravla#"))
  assert.deepEqual(readCard(new URL(link).hash), words)
})
test("links and phone numbers cannot be put on a card", () => {
  const c = readCard("#say=" + encodeURIComponent("Win at http://bad.example/x or bad.com/y call +92 300 1234567 now"))
  assert.doesNotMatch(c.say, /bad|http|300/)
})
test("long words are cut and a broken link still opens", () => {
  assert.equal(readCard("#to=" + "a".repeat(500)).to.length, 24)
  assert.deepEqual(readCard("#%E0%A4%A"), { to: "", from: "", say: "" })
})
test("every temperature has an answer", () => { for (let d = 0; d <= HOTTEST; d++) assert.ok(weatherAt(d).title) })
