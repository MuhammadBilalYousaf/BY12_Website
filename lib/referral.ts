// Influencer / referral links: https://www.bilalyousaf12.store/?coupon=ALI10 (also ?code= or ?ref=)
// The code is remembered for 30 days and auto-applied at cart/checkout.
const KEY = "by12_ref_code"
const TTL = 30 * 24 * 60 * 60 * 1000

export function normalizeCode(code: string) {
  return code.toUpperCase().trim().replace(/\s+/g, "_")
}

export function captureReferralFromUrl() {
  if (typeof window === "undefined") return
  const p = new URLSearchParams(window.location.search)
  const raw = p.get("coupon") || p.get("code") || p.get("ref")
  if (!raw || !/^[A-Za-z0-9_\- ]{2,30}$/.test(raw)) return
  const code = normalizeCode(raw)
  try {
    localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now(), tried: false }))
  } catch {}
  // Count the link visit once per browser session per code
  try {
    const seenKey = "by12_ref_seen_" + code
    if (sessionStorage.getItem(seenKey)) return
    sessionStorage.setItem(seenKey, "1")
    fetch("/api/ref-click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
      keepalive: true,
    }).catch(() => {})
  } catch {}
}

export function getReferral(): { code: string; at: number; tried: boolean } | null {
  if (typeof window === "undefined") return null
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null")
    if (!v?.code) return null
    if (Date.now() - v.at > TTL) { localStorage.removeItem(KEY); return null }
    return v
  } catch { return null }
}

export function markReferralTried() {
  const v = getReferral()
  if (v) try { localStorage.setItem(KEY, JSON.stringify({ ...v, tried: true })) } catch {}
}

export function clearReferral() {
  try { localStorage.removeItem(KEY) } catch {}
}
