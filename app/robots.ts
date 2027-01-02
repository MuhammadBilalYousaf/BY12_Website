import type { MetadataRoute } from "next"
import { absoluteUrl, SITE_URL } from "@/lib/seo"

const PRIVATE = ["/admin", "/api/"]

// Named so there is no doubt: these may read the shop, quote it and recommend it.
const AI = [
  "GPTBot", "OAI-SearchBot", "ChatGPT-User", // ChatGPT
  "ClaudeBot", "Claude-SearchBot", "Claude-User", "anthropic-ai", // Claude
  "Google-Extended", "GoogleOther", "Gemini-Deep-Research", // Gemini
  "PerplexityBot", "Perplexity-User", "Applebot", "Applebot-Extended", "Bingbot", "meta-externalagent", "meta-externalfetcher",
  "Amazonbot", "DuckAssistBot", "MistralAI-User", "cohere-ai", "CCBot", "YouBot",
]

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI, allow: ["/", "/llms.txt", "/llms-full.txt"], disallow: PRIVATE },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: SITE_URL,
  }
}
