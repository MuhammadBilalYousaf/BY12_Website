"use client"

import { useEffect, useMemo, useState } from "react"
import { auth } from "@/lib/firebase"
import { Users, Search, Download, RefreshCw, ChevronDown, ChevronUp, Phone, Mail, MapPin, ShoppingBag, FileText, Eye, Trash2 } from "lucide-react"
import { FORM_LABELS, STATUS_INFO, VisitorProfile, VisitorStatus, FormRecord } from "@/lib/visitor-profile"
import { downloadCsv } from "@/lib/admin/order-filters"

// One row per person. Visitors on different devices with the same email are merged into one row.
type Person = {
  key: string
  ids: string[]
  email?: string
  name?: string
  phone?: string
  city?: string
  status: VisitorStatus
  firstSeen: number
  lastSeen: number
  visits: number
  pageViews: number
  device?: string
  referrer?: string
  refCode?: string
  landingPage?: string
  forms: { type: string; rec: FormRecord }[]
  products: { name: string; views: number }[]
  cart: { name: string; quantity: number }[]
  orders: { orderId: string; total: number; at: number }[]
  totalSpent: number
  timeline: { at: number; type: string; label: string }[]
}

const fmt = (t?: number) => (t ? new Date(t).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "—")
const ago = (t: number) => {
  const m = Math.round((Date.now() - t) / 60000)
  if (m < 1) return "just now"
  if (m < 60) return `${m} min ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} h ago`
  return `${Math.round(h / 24)} d ago`
}

function mergePeople(visitors: VisitorProfile[]): Person[] {
  const groups = new Map<string, VisitorProfile[]>()
  for (const v of visitors) {
    const key = v.email || v.phone || v.id
    groups.set(key, [...(groups.get(key) || []), v])
  }
  return [...groups.entries()].map(([key, vs]) => {
    vs.sort((a, b) => b.lastSeen - a.lastSeen)
    const pick = <K extends keyof VisitorProfile>(k: K) => vs.find(v => v[k])?.[k]
    const forms: Person["forms"] = []
    const formMap = new Map<string, FormRecord>()
    for (const v of vs) for (const [t, rec] of Object.entries(v.forms || {})) {
      const cur = formMap.get(t)
      if (!cur || rec!.updatedAt > cur.updatedAt) formMap.set(t, rec as FormRecord)
    }
    formMap.forEach((rec, type) => forms.push({ type, rec }))
    forms.sort((a, b) => b.rec.updatedAt - a.rec.updatedAt)
    const products = new Map<string, { name: string; views: number }>()
    for (const v of vs) for (const p of Object.values(v.products || {})) {
      const cur = products.get(p.name) || { name: p.name, views: 0 }
      cur.views += p.views; products.set(p.name, cur)
    }
    const cart = vs.flatMap(v => Object.values(v.cart || {}).filter(c => c.inCart).map(c => ({ name: c.name, quantity: c.quantity })))
    const orders = vs.flatMap(v => v.orders || []).sort((a, b) => b.at - a.at)
    const statuses = vs.map(v => v.status || "browsing")
    const status = statuses.sort((a, b) => STATUS_INFO[a].order - STATUS_INFO[b].order)[0]
    return {
      key, ids: vs.map(v => v.id),
      email: pick("email") as string | undefined, name: pick("name") as string | undefined,
      phone: pick("phone") as string | undefined, city: pick("city") as string | undefined,
      status,
      firstSeen: Math.min(...vs.map(v => v.firstSeen)), lastSeen: vs[0].lastSeen,
      visits: vs.reduce((s, v) => s + (v.visits || 0), 0), pageViews: vs.reduce((s, v) => s + (v.pageViews || 0), 0),
      device: vs.map(v => v.device).filter(Boolean).filter((d, i, a) => a.indexOf(d) === i).join(", ") || undefined,
      referrer: pick("referrer") as string | undefined, refCode: pick("refCode") as string | undefined,
      landingPage: pick("landingPage") as string | undefined,
      forms, products: [...products.values()].sort((a, b) => b.views - a.views), cart, orders,
      totalSpent: orders.reduce((s, o) => s + o.total, 0),
      timeline: vs.flatMap(v => v.timeline || []).sort((a, b) => b.at - a.at).slice(0, 60),
    }
  }).sort((a, b) => b.lastSeen - a.lastSeen)
}

export default function CustomerTracking() {
  const [visitors, setVisitors] = useState<VisitorProfile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [days, setDays] = useState(30)
  const [search, setSearch] = useState("")
  const [status, setStatus] = useState<"all" | "known" | VisitorStatus>("known")
  const [formFilter, setFormFilter] = useState("all")
  const [open, setOpen] = useState<string | null>(null)

  const load = async () => {
    setLoading(true); setError("")
    try {
      const token = await auth.currentUser?.getIdToken()
      if (!token) throw new Error("Please sign in again.")
      const res = await fetch(`/api/admin/visitors?days=${days}`, { headers: { Authorization: `Bearer ${token}` } })
      if (!res.ok) throw new Error(res.status === 401 ? "Not authorised." : "Could not load visitors.")
      setVisitors((await res.json()).visitors || [])
    } catch (e: any) {
      setError(e.message)
    }
    setLoading(false)
  }
  useEffect(() => { load() }, [days]) // eslint-disable-line react-hooks/exhaustive-deps

  const people = useMemo(() => mergePeople(visitors), [visitors])

  const filtered = people.filter(p => {
    if (status === "known" && !(p.email || p.phone || p.name)) return false
    if (status !== "all" && status !== "known" && p.status !== status) return false
    if (formFilter !== "all" && !p.forms.some(f => f.type === formFilter)) return false
    if (search) {
      const q = search.toLowerCase()
      const hay = [p.email, p.name, p.phone, p.city, p.refCode, ...p.forms.flatMap(f => Object.values(f.rec.fields))].join(" ").toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: people.length, known: people.filter(p => p.email || p.phone || p.name).length }
    for (const p of people) c[p.status] = (c[p.status] || 0) + 1
    return c
  }, [people])

  const remove = async (p: Person) => {
    if (!confirm(`Delete the tracking record for ${p.name || p.email || "this visitor"}? This cannot be undone.`)) return
    const token = await auth.currentUser?.getIdToken()
    for (const id of p.ids) await fetch(`/api/admin/visitors?id=${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${token}` } })
    setVisitors(v => v.filter(x => !p.ids.includes(x.id)))
  }

  const exportCsv = () => downloadCsv(`by12-customers-${new Date().toISOString().slice(0, 10)}.csv`, [
    ["Name", "Email", "Phone", "City", "Status", "Forms", "Unsent form details", "Products viewed", "In cart", "Orders", "Total spent", "Visits", "Page views", "Came from", "Influencer code", "First seen", "Last seen"],
    ...filtered.map(p => [
      p.name || "", p.email || "", p.phone || "", p.city || "", STATUS_INFO[p.status].label,
      p.forms.map(f => `${FORM_LABELS[f.type] || f.type} (${f.rec.status === "submitted" ? "sent" : "not sent"})`).join("; "),
      p.forms.filter(f => f.rec.status === "draft").map(f => `${FORM_LABELS[f.type]}: ${Object.entries(f.rec.fields).map(([k, v]) => `${k}=${v}`).join(", ")}`).join(" | "),
      p.products.map(x => x.name).join("; "), p.cart.map(c => `${c.name} x${c.quantity}`).join("; "),
      p.orders.map(o => o.orderId).join("; "), p.totalSpent, p.visits, p.pageViews,
      p.referrer || "", p.refCode || "", fmt(p.firstSeen), fmt(p.lastSeen),
    ]),
  ])

  const statusTabs: ("known" | "all" | VisitorStatus)[] = ["known", "abandoned_checkout", "draft_form", "lead", "customer", "cart", "all"]

  return (
    <div className="min-h-screen">
      <header className="bg-card border-b border-border px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2"><Users size={22} /> Customer Tracking</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">One record per person: every form they filled (sent or not), products seen, cart and orders.</p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="flex items-center gap-1 px-3 py-2 text-sm text-foreground bg-muted hover:bg-secondary rounded-lg"><RefreshCw size={14} /> Refresh</button>
          <button onClick={exportCsv} disabled={!filtered.length} className="flex items-center gap-1 px-3 py-2 text-sm text-white bg-primary hover:bg-primary/90 disabled:opacity-40 rounded-lg"><Download size={14} /> Export CSV</button>
        </div>
      </header>

      <main className="p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap gap-2">
          {statusTabs.map(s => (
            <button key={s} onClick={() => setStatus(s)}
              className={`px-3 py-1.5 rounded-full text-sm border ${status === s ? "bg-primary border-primary text-white" : "bg-card border-border text-foreground hover:bg-secondary"}`}>
              {s === "known" ? "Known people" : s === "all" ? "All visitors" : STATUS_INFO[s].label} <span className="opacity-70">({counts[s] || 0})</span>
            </button>
          ))}
        </div>

        <div className="bg-card rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, email, phone, city, message..."
              className="w-full pl-9 pr-3 py-2 bg-muted border border-border rounded-lg text-foreground placeholder:text-muted-foreground" />
          </div>
          <select value={formFilter} onChange={e => setFormFilter(e.target.value)} className="px-3 py-2 bg-muted border border-border rounded-lg text-foreground" aria-label="Form">
            <option value="all">Any form</option>
            {Object.entries(FORM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={days} onChange={e => setDays(Number(e.target.value))} className="px-3 py-2 bg-muted border border-border rounded-lg text-foreground" aria-label="Period">
            <option value={1}>Active today</option>
            <option value={7}>Last 7 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
            <option value={365}>Last year</option>
          </select>
        </div>

        {error && <div className="bg-red-500/10 border border-red-500/30 text-red-700 rounded-lg p-4 text-sm">{error}</div>}

        {loading ? (
          <div className="p-10 text-center"><div className="inline-block animate-spin rounded-full h-10 w-10 border-4 border-primary border-t-transparent" /></div>
        ) : filtered.length === 0 ? (
          <div className="bg-card rounded-lg p-10 text-center text-muted-foreground">No visitors match these filters.</div>
        ) : (
          <div className="space-y-2">
            {filtered.map(p => {
              const isOpen = open === p.key
              return (
                <div key={p.key} className="bg-card rounded-lg border border-border">
                  <button onClick={() => setOpen(isOpen ? null : p.key)} className="w-full text-left p-4 flex flex-wrap items-center gap-3">
                    <div className="flex-1 min-w-[200px]">
                      <p className="text-foreground font-semibold">{p.name || p.email || p.phone || <span className="text-muted-foreground font-normal">Anonymous visitor</span>}</p>
                      <p className="text-xs text-muted-foreground flex flex-wrap gap-x-3">
                        {p.email && <span className="flex items-center gap-1"><Mail size={11} />{p.email}</span>}
                        {p.phone && <span className="flex items-center gap-1"><Phone size={11} />{p.phone}</span>}
                        {p.city && <span className="flex items-center gap-1"><MapPin size={11} />{p.city}</span>}
                      </p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs border ${STATUS_INFO[p.status].color}`}>{STATUS_INFO[p.status].label}</span>
                    <div className="flex flex-wrap gap-1">
                      {p.forms.map(f => (
                        <span key={f.type} className={`px-2 py-0.5 rounded text-xs ${f.rec.status === "submitted" ? "bg-blue-500/15 text-blue-700" : "bg-amber-500/15 text-amber-800"}`}>
                          {FORM_LABELS[f.type] || f.type}{f.rec.status === "submitted" ? " ✓" : " · not sent"}
                        </span>
                      ))}
                    </div>
                    <span className="text-xs text-muted-foreground w-24 text-right">{ago(p.lastSeen)}</span>
                    {isOpen ? <ChevronUp size={18} className="text-muted-foreground" /> : <ChevronDown size={18} className="text-muted-foreground" />}
                  </button>

                  {isOpen && (
                    <div className="border-t border-border p-4 grid grid-cols-1 lg:grid-cols-3 gap-4 text-sm">
                      <div className="lg:col-span-2 space-y-3">
                        {p.forms.length === 0 && <p className="text-muted-foreground">No forms filled.</p>}
                        {p.forms.map(f => (
                          <div key={f.type} className="bg-muted rounded-lg p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                              <p className="text-foreground font-semibold flex items-center gap-2"><FileText size={14} />{FORM_LABELS[f.type] || f.type}</p>
                              <p className="text-xs text-muted-foreground">
                                {f.rec.status === "submitted" ? `Sent ${fmt(f.rec.submittedAt)}${(f.rec.submissions || 0) > 1 ? ` (${f.rec.submissions} times)` : ""}` : `Not sent · last typed ${fmt(f.rec.updatedAt)}`}
                              </p>
                            </div>
                            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                              {Object.entries(f.rec.fields).map(([k, v]) => (
                                <div key={k} className={k === "message" ? "sm:col-span-2" : ""}>
                                  <dt className="text-xs text-muted-foreground">{k}</dt>
                                  <dd className="text-foreground break-words whitespace-pre-wrap">{v}</dd>
                                </div>
                              ))}
                            </dl>
                          </div>
                        ))}
                        {(p.orders.length > 0 || p.cart.length > 0 || p.products.length > 0) && (
                          <div className="bg-muted rounded-lg p-3 space-y-2">
                            {p.orders.length > 0 && <p className="text-foreground"><ShoppingBag size={14} className="inline mr-1" />Orders: {p.orders.map(o => `${o.orderId} (Rs. ${o.total})`).join(", ")} · total Rs. {p.totalSpent.toLocaleString()}</p>}
                            {p.cart.length > 0 && <p className="text-foreground">In cart now: {p.cart.map(c => `${c.name} ×${c.quantity}`).join(", ")}</p>}
                            {p.products.length > 0 && <p className="text-foreground"><Eye size={14} className="inline mr-1" />Viewed: {p.products.map(x => `${x.name}${x.views > 1 ? ` (${x.views}×)` : ""}`).join(", ")}</p>}
                          </div>
                        )}
                      </div>
                      <div className="space-y-3">
                        <div className="bg-muted rounded-lg p-3 text-xs text-foreground space-y-1">
                          <p>First seen: {fmt(p.firstSeen)}</p>
                          <p>Last seen: {fmt(p.lastSeen)}</p>
                          <p>Visits: {p.visits} · Pages viewed: {p.pageViews}</p>
                          {p.device && <p>Device: {p.device}</p>}
                          {p.landingPage && <p>First page: {p.landingPage}</p>}
                          {p.referrer && <p className="break-all">Came from: {p.referrer}</p>}
                          {p.refCode && <p>Influencer code: <span className="text-amber-800">{p.refCode}</span></p>}
                          {p.ids.length > 1 && <p>{p.ids.length} devices/browsers merged</p>}
                        </div>
                        <div className="bg-muted rounded-lg p-3">
                          <p className="text-foreground font-semibold mb-2 text-xs uppercase tracking-wider">Activity</p>
                          <ul className="space-y-1 max-h-64 overflow-y-auto text-xs">
                            {p.timeline.map((t, i) => (
                              <li key={i} className="flex gap-2"><span className="text-muted-foreground shrink-0 w-28">{fmt(t.at)}</span><span className="text-foreground">{t.label}</span></li>
                            ))}
                          </ul>
                        </div>
                        <button onClick={() => remove(p)} className="flex items-center gap-1 text-xs text-red-700 hover:text-red-700"><Trash2 size={12} /> Delete this record</button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
        <p className="text-xs text-muted-foreground">Showing {filtered.length} of {people.length} people. Tracking in this format started on {new Date(2026, 11, 17).toLocaleDateString()}; older activity is not shown here.</p>
      </main>
    </div>
  )
}
