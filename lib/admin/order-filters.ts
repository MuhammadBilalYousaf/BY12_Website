export const DATE_PRESETS = [
  { id: "all", label: "All time" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "month", label: "This month" },
  { id: "custom", label: "Custom range" },
] as const
export type DatePreset = (typeof DATE_PRESETS)[number]["id"]

export function orderDate(o: any): Date | null {
  const c = o?.createdAt
  if (!c) return null
  if (typeof c.toDate === "function") return c.toDate()
  if (typeof c.seconds === "number") return new Date(c.seconds * 1000)
  const d = new Date(c)
  return isNaN(d.getTime()) ? null : d
}

export function orderCoupon(o: any): string | null {
  const c = o?.couponCode || o?.appliedCoupon
  return c ? String(c).toUpperCase() : null
}

// Who gets credit for an order: the coupon used, else the influencer link it came from
export function attributedCode(o: any): string | null {
  return orderCoupon(o) || (o?.referralCode ? String(o.referralCode).toUpperCase() : null)
}

// Product sales on the order after discount, without shipping/tax
export function netSale(o: any): number {
  if (typeof o?.subtotal === "number") return Math.max(0, o.subtotal - (o.discount || 0))
  return Math.max(0, (o?.total || 0) - (o?.shipping || 0) - (o?.tax || 0))
}

export function commissionFor(o: any, c?: { commissionType?: string; commissionValue?: number }): number {
  if (!c?.commissionValue) return 0
  return c.commissionType === "fixed" ? c.commissionValue : Math.round(netSale(o) * c.commissionValue) / 100
}

export function clicksInRange(byDay: Record<string, number> | undefined, total: number | undefined, [start, end]: [Date | null, Date | null]) {
  if (!start && !end) return total || 0
  let n = 0
  for (const [day, c] of Object.entries(byDay || {})) {
    if (inRange(new Date(day + "T12:00:00"), [start, end])) n += c
  }
  return n
}

export function dateRange(preset: DatePreset, from: string, to: string): [Date | null, Date | null] {
  const now = new Date()
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate())
  switch (preset) {
    case "today": return [startOfDay(now), null]
    case "7d": return [new Date(startOfDay(now).getTime() - 6 * 864e5), null]
    case "30d": return [new Date(startOfDay(now).getTime() - 29 * 864e5), null]
    case "month": return [new Date(now.getFullYear(), now.getMonth(), 1), null]
    case "custom": return [
      from ? new Date(from + "T00:00:00") : null,
      to ? new Date(to + "T23:59:59.999") : null,
    ]
    default: return [null, null]
  }
}

export function inRange(d: Date | null, [start, end]: [Date | null, Date | null]) {
  if (!start && !end) return true
  if (!d) return false
  return (!start || d >= start) && (!end || d <= end)
}

export function downloadCsv(filename: string, rows: (string | number)[][]) {
  const esc = (v: string | number) => {
    const s = String(v ?? "")
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  const blob = new Blob(["\ufeff" + rows.map(r => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" })
  const a = document.createElement("a")
  a.href = URL.createObjectURL(blob)
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}
