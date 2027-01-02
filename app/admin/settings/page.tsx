"use client"

import { useEffect, useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { useAdminAuth } from "@/lib/contexts/admin-auth-context"
import { ImageUpload } from "@/components/admin/image-upload"
import { api } from "@/lib/store-api"
import { isPayable, type PaymentAccount, type PaymentKind, type StoreSettings } from "@/lib/store-settings"

const input = "mt-1 w-full rounded border border-border bg-white px-3 py-2.5 font-normal"
const label = "block text-sm font-semibold"
const KINDS: [PaymentKind, string][] = [["bank", "Bank account"], ["wallet", "Mobile wallet (JazzCash, Easypaisa, SadaPay)"], ["qr", "QR code only (Raast)"]]
type Member = { id: string; name: string; email: string; me: boolean }

const Section = ({ title, text, children }: { title: string; text: string; children: React.ReactNode }) => (
  <section className="grid gap-6 border-b border-border py-9 lg:grid-cols-[16rem_1fr]">
    <div><h2 className="text-lg font-semibold">{title}</h2><p className="mt-1 text-sm text-muted-foreground">{text}</p></div>
    <div>{children}</div>
  </section>
)

export default function AdminSettings() {
  const { user } = useAdminAuth()
  const [settings, setSettings] = useState<StoreSettings | null>(null)
  const [saved, setSaved] = useState("")
  const [state, setState] = useState<"idle" | "busy" | "done">("idle")
  const [error, setError] = useState("")

  useEffect(() => {
    if (user) api<StoreSettings>("/api/admin/settings").then(s => { setSettings(s); setSaved(JSON.stringify(s)) }).catch((e: Error) => setError(e.message))
  }, [user])

  const dirty = !!settings && JSON.stringify(settings) !== saved
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const set = (patch: Partial<StoreSettings>) => { setState("idle"); setSettings(s => s && { ...s, ...patch }) }
  const setAccount = (id: string, patch: Partial<PaymentAccount>) => set({ accounts: settings!.accounts.map(a => a.id === id ? { ...a, ...patch } : a) })
  const add = () => set({ accounts: [...settings!.accounts, { id: `acc-${Date.now().toString(36)}`, kind: "bank", label: "", accountTitle: "", accountNumber: "", iban: "", qrUrl: "", instructions: "", enabled: true }] })
  const number = (value: string) => Math.max(0, Math.round(Number(value) || 0))

  async function save() {
    setState("busy"); setError("")
    try {
      const next = await api<StoreSettings>("/api/admin/settings", settings, "PUT")
      setSettings(next); setSaved(JSON.stringify(next)); setState("done")
    } catch (e) { setError((e as Error).message); setState("idle") }
  }

  return (
    <div className="min-h-screen pb-28">
      <header className="border-b border-border bg-card px-6 py-5"><h1 className="text-2xl font-semibold">Settings</h1></header>
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        {!settings ? <p className="py-12 text-muted-foreground">{error || "Loading settings"}</p> : <>
          <Section title="Ways to pay" text="Customers choose one of these at checkout, pay, then upload a screenshot. You approve it from the order.">
            <label className="flex items-start gap-3 rounded border border-border bg-card p-4">
              <input type="checkbox" checked={settings.codEnabled} onChange={e => set({ codEnabled: e.target.checked })} className="mt-1 h-5 w-5 accent-[var(--green)]" />
              <span className="flex-1"><span className="font-semibold">Cash on delivery</span><input aria-label="Cash on delivery note" value={settings.codNote} onChange={e => set({ codNote: e.target.value })} disabled={!settings.codEnabled} className={input} /></span>
            </label>

            {settings.accounts.map(a => (
              <div key={a.id} className="mt-4 rounded border border-border bg-card p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="flex items-center gap-3 font-semibold"><input type="checkbox" checked={a.enabled} onChange={e => setAccount(a.id, { enabled: e.target.checked })} className="h-5 w-5 accent-[var(--green)]" />{a.label || "New payment option"}</label>
                  <button onClick={() => set({ accounts: settings.accounts.filter(x => x.id !== a.id) })} className="inline-flex items-center gap-1 p-2 text-sm text-red-700"><Trash2 size={16} />Remove</button>
                </div>
                <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_10rem]">
                  <div className="grid content-start gap-4 sm:grid-cols-2">
                    <label className={label}>Type<select value={a.kind} onChange={e => setAccount(a.id, { kind: e.target.value as PaymentKind })} className={input}>{KINDS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
                    <label className={label}>{a.kind === "wallet" ? "Wallet name" : "Bank name"}<input value={a.label} onChange={e => setAccount(a.id, { label: e.target.value })} placeholder={a.kind === "wallet" ? "JazzCash" : a.kind === "qr" ? "Raast QR" : "Meezan Bank"} className={input} /></label>
                    <label className={label}>Account title<input value={a.accountTitle} onChange={e => setAccount(a.id, { accountTitle: e.target.value })} className={input} /></label>
                    {a.kind !== "qr" && <label className={label}>{a.kind === "wallet" ? "Mobile number" : "Account number"}<input inputMode="numeric" value={a.accountNumber} onChange={e => setAccount(a.id, { accountNumber: e.target.value })} className={input} /></label>}
                    {a.kind !== "qr" && <label className={`${label} sm:col-span-2`}>IBAN (optional)<input value={a.iban} onChange={e => setAccount(a.id, { iban: e.target.value })} placeholder="PK00 XXXX 0000 0000 0000 0000" className={input} /></label>}
                    <label className={`${label} sm:col-span-2`}>Note for customers (optional)<input value={a.instructions} onChange={e => setAccount(a.id, { instructions: e.target.value })} placeholder="Write your order number in the payment note." className={input} /></label>
                  </div>
                  <ImageUpload label={a.kind === "qr" ? "QR code" : "QR code (optional)"} value={a.qrUrl} onChange={qrUrl => setAccount(a.id, { qrUrl })} fit="contain" />
                </div>
                {a.enabled && !isPayable(a) && <p className="mt-3 text-sm text-amber-800">Add a name and an account number, IBAN or QR code so customers can use it.</p>}
              </div>
            ))}
            <button onClick={add} disabled={settings.accounts.length >= 12} className="mt-4 inline-flex items-center gap-2 rounded border border-border bg-card px-4 py-2.5 font-semibold hover:bg-secondary"><Plus size={18} />Add a payment option</button>
          </Section>

          <Section title="Delivery and discounts" text="Used for every order total, and shown across the website.">
            <div className="grid gap-5 sm:grid-cols-3">
              <label className={label}>Delivery fee (Rs)<input inputMode="numeric" value={settings.shippingFee} onChange={e => set({ shippingFee: number(e.target.value) })} className={input} /></label>
              <label className={label}>Free delivery above (Rs)<input inputMode="numeric" value={settings.freeShippingOver} onChange={e => set({ freeShippingOver: number(e.target.value) })} className={input} /></label>
              <label className={label}>Discount for paying first (%)<input inputMode="numeric" value={settings.advanceDiscountPercent} onChange={e => set({ advanceDiscountPercent: Math.min(50, number(e.target.value)) })} className={input} /><span className="mt-1 block font-normal text-muted-foreground">0 turns it off.</span></label>
            </div>
          </Section>
          <Team ready={!!user} />
        </>}
      </div>

      {settings && (dirty || state !== "idle" || error) && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-card lg:left-64">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
            <p role="status" className={error ? "text-red-700" : ""}>{error || (state === "done" && !dirty ? "Saved. The website now uses these settings." : "You have changes that are not saved.")}</p>
            {dirty && <button onClick={save} disabled={state === "busy"} className="rounded bg-primary px-6 py-2.5 font-semibold text-white disabled:opacity-50">{state === "busy" ? "Saving" : "Save settings"}</button>}
          </div>
        </div>
      )}
    </div>
  )
}

function Team({ ready }: { ready: boolean }) {
  const [team, setTeam] = useState<Member[]>([])
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const load = () => api<{ team: Member[] }>("/api/admin/team").then(r => setTeam(r.team)).catch((e: Error) => setMessage(e.message))
  useEffect(() => { if (ready) void load() }, [ready])

  async function invite(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("")
    try {
      const r = await api<{ emailSent?: boolean }>("/api/admin/team", { name, email })
      setMessage(r.emailSent ? `${name} is now an admin. We emailed them a link to set a password.` : `${name} is now an admin, but the email did not send. Ask them to use "Forgot password" on the admin sign-in page.`)
      setName(""); setEmail(""); await load()
    } catch (e) { setMessage((e as Error).message) }
    setBusy(false)
  }
  async function remove(m: Member) {
    if (!confirm(`Remove ${m.name || m.email} from the admin team?`)) return
    try { await api("/api/admin/team", { id: m.id }, "DELETE"); await load() } catch (e) { setMessage((e as Error).message) }
  }
  return (
    <Section title="Admin team" text="Only people on this list can open the admin panel. Nobody can sign themselves up.">
      <ul className="divide-y divide-border border-y border-border">
        {team.map(m => <li key={m.id} className="flex items-center justify-between gap-4 py-3"><span><span className="font-semibold">{m.name || "No name"}</span>{m.me && " (you)"}<br /><span className="text-sm text-muted-foreground">{m.email}</span></span>{!m.me && <button onClick={() => remove(m)} className="p-2 text-sm text-red-700">Remove</button>}</li>)}
      </ul>
      <form onSubmit={invite} className="mt-5 grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
        <label className={label}>Name<input required value={name} onChange={e => setName(e.target.value)} className={input} /></label>
        <label className={label}>Email<input required type="email" value={email} onChange={e => setEmail(e.target.value)} className={input} /></label>
        <button disabled={busy} className="rounded border border-border bg-card px-5 py-2.5 font-semibold hover:bg-secondary disabled:opacity-50">{busy ? "Adding" : "Add admin"}</button>
      </form>
      {message && <p role="status" className="mt-3 break-words text-sm">{message}</p>}
    </Section>
  )
}
