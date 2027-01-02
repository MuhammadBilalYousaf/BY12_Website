/** What each brand picture shows, for screen readers and image search. */
export const PICTURES: Record<string, string> = {
  "head-corridor": "A lamp-lit corridor of carved arches in an old Lahore haveli",
  "head-attar": "Glass attar bottles on a shelf in an old perfume shop",
  "head-market": "Strings of marigold flowers in an old city flower market",
  "world-signature": "Golden sunset over the domes and rooftops of old Lahore",
  "world-ravla": "A rose-red courtyard with flowers and mandarins around a carved arch",
  "world-coffeeno": "A carved arch lit by lanterns, with coffee beans and cinnamon",
}
export const pictureAlt = (file: string) => PICTURES[Object.keys(PICTURES).find(k => file.startsWith(k)) || ""] || ""

/** The same photo, resized by the site's image service. Widths must be listed in next.config.mjs. */
export const resized = (url: string, width: 256 | 384 | 640 | 828) => (url ? `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75` : "")
