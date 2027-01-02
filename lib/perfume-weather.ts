import type { BottleName } from "@/components/three/bottles"

export const COLDEST = 0, HOTTEST = 46
export const PLACES = [
  { at: 3, name: "Murree in January" }, { at: 12, name: "A Lahore winter night" }, { at: 23, name: "Islamabad in March" },
  { at: 32, name: "Karachi by the sea" }, { at: 41, name: "Lahore in June" },
]
export interface Weather { upTo: number; title: string; what: string; how: string; bottle: BottleName }
// General facts about how scent evaporates, and our own pick. No promises about hours.
export const WEATHER: Weather[] = [
  { upTo: 15, title: "The scent stays close", what: "In the cold, perfume lifts off the skin slowly. Mostly the people near you will notice it.", how: "Spray where the skin is warm, like the neck and inside the elbows, before you put on a shawl.", bottle: "coffeeno" },
  { upTo: 27, title: "The scent opens gently", what: "Mild air lets a perfume unfold at an easy pace, so you can notice each part of it.", how: "Two or three sprays on the neck and wrists are enough.", bottle: "signature" },
  { upTo: 36, title: "The scent rises fast", what: "Warm skin sends perfume into the air sooner. Bright notes like mandarin come out first.", how: "Spray after a shower, on dry skin. Go lighter than you would in winter.", bottle: "ravla" },
  { upTo: HOTTEST, title: "The scent is loud, then gone sooner", what: "Strong heat drives perfume off the skin quickly. It smells stronger at first and fades earlier.", how: "One or two sprays, and carry a small bottle for the evening. Never leave it in a parked car.", bottle: "ravla" },
]
export const weatherAt = (degrees: number) => WEATHER.find(w => degrees <= w.upTo) || WEATHER[WEATHER.length - 1]
