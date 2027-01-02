"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { BarChart3, Copy, Check, Download, Tag } from "lucide-react"
import { useOrders } from "@/lib/hooks/use-orders"
import { useCoupons } from "@/lib/hooks/use-coupons"
import { DATE_PRESETS, DatePreset, orderDate, attributedCode, dateRange, inRange, downloadCsv, commissionFor, clicksInRange } from "@/lib/admin/order-filters"

const SITE = "https://www.bilalyousaf12.store"

type Row = {
  code: string
  orders: number
  completed: number
  pending: number
  cancelled: number
  revenue: number
  discount: number
  customers: number
  first: Date | null
  last: Date | null
  usedCount?: number
  isActive?: boolean
  influencer?: string
  trackingOnly?: boolean
  clicks: number
  commissionEarned: number
  commissionPending: number
  commissionLabel?: string
}

export default function CouponReport() {
  const { orders, loading } = useOrders()
  const { coupons } = useCoupons()
  const [datePreset, setDatePreset] = useState<DatePreset>("30d")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [copied, setCopied] = useState<string | null>(null)
  const [codeFilter, setCodeFilter] = useState("all")
  const allCodes = useMemo(() => Array.from(new Set([...coupons.map(c => c.code.toUpperCase()), ...(orders.map(attributedCode).filter(Boolean) as string[])])).sort(), [coupons, orders])
  const [sortBy, setSortBy] = useState<"orders" | "revenue" | "last" | "commission" | "clicks">("orders")

  const range = dateRange(datePreset, dateFrom, dateTo)

  const { rows, totals, daily } = useMemo(() => {
    const map = new Map<string, Row & { emails: Set<string> }>()
    const one = codeFilter !== "all" ? codeFilter : null
    const inPeriod = orders.filter(o => inRange(orderDate(o), range))
    const byCode = new Map(coupons.map(c => [c.code.toUpperCase(), c]))
    const empty = (code: string) => ({ code, orders: 0, completed: 0, pending: 0, cancelled: 0, revenue: 0, discount: 0, customers: 0, first: null, last: null, clicks: 0, commissionEarned: 0, commissionPending: 0, emails: new Set<string>() })
    for (const o of inPeriod) {
      const code = attributedCode(o)
      if (!code || (one && code !== one)) continue
      const d = orderDate(o)
      const r = map.get(code) || empty(code)
      const c = byCode.get(code)
      r.orders++
      if (o.status === "Cancelled") r.cancelled++
      else {
        if (o.status === "Completed") { r.completed++; r.commissionEarned += commissionFor(o, c) }
        else { r.pending++; r.commissionPending += commissionFor(o, c) }
        r.revenue += o.total || 0
        r.discount += o.discount || 0
      }
      if (o.customerEmail) r.emails.add(o.customerEmail.toLowerCase())
      if (d && (!r.first || d < r.first)) r.first = d
      if (d && (!r.last || d > r.last)) r.last = d
      map.set(code, r)
    }
    // Show every coupon, even with 0 orders in this period
    for (const c of coupons) {
      const code = c.code.toUpperCase()
      if (one && code !== one) continue
      if (!map.has(code)) map.set(code, empty(code))
      const r = map.get(code)!
      r.usedCount = c.usedCount
      r.isActive = c.isActive
      r.influencer = c.influencerName
      r.trackingOnly = c.trackingOnly
      r.clicks = clicksInRange(c.clicksByDay, c.clicks, range)
      r.commissionLabel = c.commissionValue ? (c.commissionType === "fixed" ? `Rs. ${c.commissionValue}/order` : `${c.commissionValue}%`) : undefined
    }
    const rows: Row[] = [...map.values()].map(({ emails, ...r }) => ({ ...r, customers: emails.size }))
    const allOrders = inPeriod.length
    const withCoupon = inPeriod.filter(o => { const c = attributedCode(o); return c && (!one || c === one) }).length
    const totals = {
      allOrders,
      withCoupon,
      share: allOrders ? Math.round((withCoupon / allOrders) * 100) : 0,
      revenue: rows.reduce((s, r) => s + r.revenue, 0),
      discount: rows.reduce((s, r) => s + r.discount, 0),
      clicks: rows.reduce((s, r) => s + r.clicks, 0),
      commissionEarned: rows.reduce((s, r) => s + r.commissionEarned, 0),
      commissionPending: rows.reduce((s, r) => s + r.commissionPending, 0),
    }
    // orders per day per code (for the daily table)
    const dayMap = new Map<string, Map<string, number>>()
    for (const o of inPeriod) {
      const code = attributedCode(o); const d = orderDate(o)
      if (!code || !d || (one && code !== one)) continue
      const key = d.toISOString().slice(0, 10)
      const m = dayMap.get(key) || new Map<string, number>()
      m.set(code, (m.get(code) || 0) + 1)
      dayMap.set(key, m)
    }
    const daily = [...dayMap.entries()].sort((a, b) => b[0].localeCompare(a[0]))
    return { rows, totals, daily }
  }, [orders, coupons, datePreset, dateFrom, dateTo, codeFilter]) // eslint-disable-line react-hooks/exhaustive-deps

  const sorted = [...rows].sort((a, b) =>
    sortBy === "revenue" ? b.revenue - a.revenue :
    sortBy === "last" ? (b.last?.getTime() || 0) - (a.last?.getTime() || 0) :
    sortBy === "commission" ? (b.commissionEarned + b.commissionPending) - (a.commissionEarned + a.commissionPending) :
    sortBy === "clicks" ? b.clicks - a.clicks :
    b.orders - a.orders || b.revenue - a.revenue
  )

  const linkFor = (r: Row) => `${SITE}/?${r.trackingOnly ? "ref" : "coupon"}=${encodeURIComponent(r.code)}`
  const copyLink = async (r: Row) => {
    await navigator.clipboard.writeText(linkFor(r))
    const code = r.code
    setCopied(code)
    setTimeout(() => setCopied(null), 1500)
  }

  const exportCsv = () => downloadCsv(`by12-coupon-report-${new Date().toISOString().slice(0, 10)}.csv`, [
    ["Code", "Influencer", "Type", "Link clicks", "Orders", "Conversion %", "Completed", "In progress", "Cancelled", "Revenue (excl. cancelled)", "Discount given", "Commission rate", "Commission earned (completed)", "Commission pending", "Unique customers", "First order", "Last order", "Link"],
    ...sorted.map(r => [r.code, r.influencer || "", r.trackingOnly ? "Tracking only" : "Discount coupon", r.clicks, r.orders,
      r.clicks ? ((r.orders / r.clicks) * 100).toFixed(1) : "", r.completed, r.pending, r.cancelled, r.revenue, r.discount,
      r.commissionLabel || "", r.commissionEarned, r.commissionPending, r.customers,
      r.first?.toLocaleDateString() || "", r.last?.toLocaleDateString() || "", linkFor(r)]),
  ])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
      </div>
    )
  }

  const card = (label: string, value: string | number, sub?: string) => (
    <div className="bg-card rounded-lg p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl sm:text-2xl font-bold text-foreground mt-1">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  )

  return (
    <div className="min-h-screen">
      <header className="bg-card border-b border-border px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2"><BarChart3 size={22} /> Coupon & Influencer Report</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">Orders, revenue and discount per coupon code. Share a code's link with the influencer: the code auto-applies for their followers.</p>
        </div>
        <button onClick={exportCsv} className="flex items-center gap-1 px-3 py-2 text-sm text-white bg-primary hover:bg-primary/90 rounded-lg">
          <Download size={14} /> Export CSV
        </button>
      </header>

      <main className="p-4 sm:p-6 space-y-6">
        <div className="bg-card rounded-lg p-4 flex flex-wrap items-end gap-3">
          <label className="text-xs text-muted-foreground">Coupon / influencer
            <select value={codeFilter} onChange={(e) => setCodeFilter(e.target.value)}
              className="mt-1 block px-4 py-2 bg-muted border border-border rounded-lg text-foreground">
              <option value="all">All codes</option>
              {allCodes.map(c => {
                const cp = coupons.find(x => x.code.toUpperCase() === c)
                return <option key={c} value={c}>{c}{cp?.influencerName ? ` — ${cp.influencerName}` : ""}</option>
              })}
            </select>
          </label>
          <label className="text-xs text-muted-foreground">Period
            <select value={datePreset} onChange={(e) => setDatePreset(e.target.value as DatePreset)}
              className="mt-1 block px-4 py-2 bg-muted border border-border rounded-lg text-foreground">
              {DATE_PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          {datePreset === "custom" && (<>
            <label className="text-xs text-muted-foreground">From
              <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="mt-1 block px-3 py-2 bg-muted border border-border rounded-lg text-foreground" />
            </label>
            <label className="text-xs text-muted-foreground">To
              <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="mt-1 block px-3 py-2 bg-muted border border-border rounded-lg text-foreground" />
            </label>
          </>)}
          <label className="text-xs text-muted-foreground">Sort by
            <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)}
              className="mt-1 block px-4 py-2 bg-muted border border-border rounded-lg text-foreground">
              <option value="orders">Most orders</option>
              <option value="revenue">Most revenue</option>
              <option value="last">Latest order</option>
              <option value="commission">Most commission</option>
              <option value="clicks">Most link clicks</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {card("Link clicks", totals.clicks.toLocaleString(), totals.clicks ? `${((totals.withCoupon / totals.clicks) * 100).toFixed(1)}% became orders` : undefined)}
          {card("Coupon / influencer orders", totals.withCoupon, `${totals.share}% of ${totals.allOrders} orders`)}
          {card("Revenue from codes", `Rs. ${totals.revenue.toLocaleString()}`, "excl. cancelled")}
          {card("Discount given", `Rs. ${totals.discount.toLocaleString()}`)}
          {card("Commission to pay", `Rs. ${totals.commissionEarned.toLocaleString()}`, "completed orders")}
          {card("Commission pending", `Rs. ${totals.commissionPending.toLocaleString()}`, "orders not completed yet")}
        </div>

        <div className="bg-card rounded-lg overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted text-xs uppercase tracking-wider text-foreground">
              <tr>
                {["Code / influencer", "Clicks", "Orders", "Conv.", "Completed", "In progress", "Cancelled", "Revenue", "Discount", "Commission", "Customers", "Last order", "Link", ""].map(h =>
                  <th key={h} className="px-4 py-3 text-left font-semibold whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sorted.length === 0 && (
                <tr><td colSpan={14} className="px-4 py-10 text-center text-muted-foreground">No coupons yet. Create codes in <Link href="/admin/coupons" className="text-primary underline">Coupons</Link>.</td></tr>
              )}
              {sorted.map(r => (
                <tr key={r.code} className="hover:bg-secondary">
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded bg-amber-500/20 text-amber-800"><Tag size={12} />{r.code}</span>
                    {r.isActive === false && <span className="ml-2 text-xs text-muted-foreground">inactive</span>}
                    {r.trackingOnly && <span className="ml-2 text-xs text-muted-foreground">tracking only</span>}
                    {r.influencer && <span className="block text-xs text-foreground mt-1">{r.influencer}</span>}
                  </td>
                  <td className="px-4 py-3 text-foreground">{r.clicks}</td>
                  <td className="px-4 py-3 text-foreground font-bold">{r.orders}</td>
                  <td className="px-4 py-3 text-foreground">{r.clicks ? `${((r.orders / r.clicks) * 100).toFixed(1)}%` : "—"}</td>
                  <td className="px-4 py-3 text-green-700">{r.completed}</td>
                  <td className="px-4 py-3 text-blue-700">{r.pending}</td>
                  <td className="px-4 py-3 text-red-700">{r.cancelled}</td>
                  <td className="px-4 py-3 text-foreground whitespace-nowrap">Rs. {r.revenue.toLocaleString()}</td>
                  <td className="px-4 py-3 text-foreground whitespace-nowrap">Rs. {r.discount.toLocaleString()}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {r.commissionLabel ? (<>
                      <span className="text-green-700 font-semibold">Rs. {r.commissionEarned.toLocaleString()}</span>
                      {r.commissionPending > 0 && <span className="block text-xs text-muted-foreground">+ Rs. {r.commissionPending.toLocaleString()} pending</span>}
                      <span className="block text-xs text-muted-foreground">{r.commissionLabel}</span>
                    </>) : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="px-4 py-3 text-foreground">{r.customers}</td>
                  <td className="px-4 py-3 text-foreground whitespace-nowrap">{r.last?.toLocaleDateString() || "—"}</td>
                  <td className="px-4 py-3">
                    <button onClick={() => copyLink(r)} title={linkFor(r)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded bg-muted hover:bg-secondary text-foreground">
                      {copied === r.code ? <><Check size={12} /> Copied</> : <><Copy size={12} /> Copy link</>}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    {r.orders > 0 && <Link href={`/admin/orders?coupon=${encodeURIComponent(r.code)}`} className="text-xs text-primary hover:underline whitespace-nowrap">View orders →</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {daily.length > 0 && (
          <div className="bg-card rounded-lg p-4">
            <h2 className="text-foreground font-semibold mb-3">Day by day</h2>
            <div className="space-y-2">
              {daily.map(([day, m]) => (
                <div key={day} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="w-28 text-muted-foreground">{new Date(day + "T00:00:00").toLocaleDateString()}</span>
                  {[...m.entries()].sort((a, b) => b[1] - a[1]).map(([code, n]) => (
                    <span key={code} className="px-2 py-0.5 rounded bg-muted text-foreground text-xs">{code} <b className="text-foreground">×{n}</b></span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-xs text-muted-foreground">
          Notes: coupon and link tracking started on {new Date(2026, 11, 17).toLocaleDateString()}; older orders have no code saved. Clicks count once per visitor session. Commission = rate × sale after discount (no shipping), on completed orders.
        </p>
      </main>
    </div>
  )
}
