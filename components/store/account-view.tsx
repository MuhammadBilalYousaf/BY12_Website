"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts"
import { useLikedBlogs } from "@/lib/hooks/use-liked-blogs"
import { useUserProfile, type AccountOrder, type UserAddress } from "@/lib/hooks/use-user-profile"
import { PROVINCES, provinceOf } from "@/lib/pakistan"
import { PAYMENT_STATUS_LABEL } from "@/lib/store-settings"
import type { Product } from "@/lib/types"
import { longDate } from "@/lib/dates"
import { rupees, splitName } from "@/lib/world"
import WishlistView from "@/components/store/wishlist-view"
import { OrderSummary, PaymentPanel, ReviewForms, StatusSteps } from "@/components/store/order-view"
import { Choice, Field, Problem } from "@/components/store/form-bits"

const TABS = [["orders", "Orders"], ["addresses", "Addresses"], ["saved", "Saved perfumes"], ["articles", "Saved articles"], ["details", "Your details"]] as const
type Tab = (typeof TABS)[number][0]
const STATUS: Record<string, string> = { Pending: "Order received", Processing: "Being packed", Shipped: "On its way", Completed: "Delivered", Cancelled: "Cancelled" }
const BLANK: Omit<UserAddress, "id"> = { label: "Home", firstName: "", lastName: "", phone: "", street: "", city: "", state: "", zipCode: "", country: "Pakistan", isDefault: false }

export default function AccountView({ products }: { products: Product[] }) {
  const router = useRouter()
  const { user, loading: authLoading, signOut, resetPassword, verifyEmail } = useAuth()
  const account = useUserProfile()
  const [tab, setTab] = useState<Tab>("orders")
  useEffect(() => { if (!authLoading && !user) router.replace("/sign-in?redirect=/profile") }, [user, authLoading, router])
  useEffect(() => { const t = location.hash.slice(1); if (TABS.some(([id]) => id === t)) setTab(t as Tab) }, [])
  if (!user) return <div className="min-h-[60vh]" aria-busy="true" />
  const pick = (t: Tab) => { setTab(t); history.replaceState(null, "", `#${t}`) }
  return (
    <div className="wrap py-10 lg:py-14">
      <h1 className="display text-[clamp(2.5rem,1.7rem+3.2vw,4.5rem)]">Hello, {(account.profile?.name || user.name || "there").split(" ")[0]}</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-16">
        <nav aria-label="Your account" className="-mx-5 flex overflow-x-auto border-y border-line px-5 lg:mx-0 lg:flex-col lg:self-start lg:border-b-0 lg:px-0">
          {TABS.map(([id, label]) => <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => pick(id)} className={`min-h-12 shrink-0 whitespace-nowrap border-b-2 px-3 text-left lg:border-b lg:px-0 ${tab === id ? "border-gold font-bold lg:border-line" : "border-transparent lg:border-line"}`}>{label}</button>)}
          <button type="button" className="min-h-12 shrink-0 whitespace-nowrap px-3 text-left lg:px-0" onClick={async () => { await signOut(); router.push("/") }}><span className="link">Sign out</span></button>
        </nav>
        <div className="min-w-0">
          {tab === "orders" && <Orders orders={account.orders} loading={account.ordersLoading} verified={account.emailVerified} verify={verifyEmail} email={user.email} />}
          {tab === "addresses" && <Addresses account={account} />}
          {tab === "saved" && <WishlistView products={products} compact />}
          {tab === "articles" && <Articles />}
          {tab === "details" && <Details account={account} email={user.email} reset={() => resetPassword(user.email)} />}
        </div>
      </div>
    </div>
  )
}

function Orders({ orders, loading, verified, verify, email }: { orders: AccountOrder[]; loading: boolean; verified: boolean; verify: () => Promise<void>; email: string }) {
  const [open, setOpen] = useState("")
  const [changed, setChanged] = useState<Record<string, Partial<AccountOrder>>>({})
  const [sent, setSent] = useState(false)
  return (
    <section aria-labelledby="orders-title">
      <h2 id="orders-title" className="title">Orders</h2>
      {!loading && !verified && <p className="mt-4 bg-stone p-4">{sent ? `Check ${email} for the link, then sign in again.` : <>Ordered as a guest before? <button type="button" className="link" onClick={() => verify().then(() => setSent(true)).catch(() => setSent(true))}>Confirm your email</button> to see those orders here.</>}</p>}
      {loading ? <p className="mt-6" role="status">Loading your orders…</p> : !orders.length ? <p className="mt-5 text-lg">No orders yet. <Link href="/shop" className="link">See the perfumes</Link>.</p> : (
        <ul className="mt-6 border-t border-line">
          {orders.map(raw => {
            const o = { ...raw, ...changed[raw.orderId] }
            const on = open === o.orderId
            return (
              <li key={o.orderId} className="border-b border-line">
                <button type="button" aria-expanded={on} onClick={() => setOpen(on ? "" : o.orderId)} className="flex w-full flex-wrap items-center justify-between gap-x-6 gap-y-1 py-5 text-left">
                  <span><strong>{o.items.map((i: any) => splitName(i.name).name).join(", ")}</strong><br /><span className="text-quiet">{o.orderId}, {longDate(o.createdAt)}</span></span>
                  <span className="text-right"><strong>{STATUS[o.status] || o.status}</strong><br />{rupees(o.total)}{["awaiting_proof", "rejected"].includes(o.paymentStatus) && o.status !== "Cancelled" && <span className="ml-2 font-semibold text-gold-ink">{PAYMENT_STATUS_LABEL[o.paymentStatus]}</span>}</span>
                </button>
                {on && <div className="grid gap-8 pb-8"><StatusSteps status={o.status} /><PaymentPanel order={o} contact={o.contact} onChange={n => setChanged({ ...changed, [o.orderId]: n })} /><OrderSummary order={o} /><ReviewForms order={o} contact={o.contact} reviewed={[]} /></div>}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function Addresses({ account }: { account: ReturnType<typeof useUserProfile> }) {
  const [form, setForm] = useState<(Omit<UserAddress, "id"> & { id?: string }) | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const list = account.profile?.addresses || []
  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => { const next = { ...form!, [e.target.name]: e.target.value }; if (e.target.name === "city") next.state = provinceOf(next.city) || next.state; setForm(next) }
  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError("")
    const { id, ...data } = form!
    const r = id ? await account.updateAddress(id, data) : await account.addAddress({ ...data, isDefault: data.isDefault || !list.length })
    setBusy(false)
    if (r.success) setForm(null); else setError("The address was not saved. Please try again.")
  }
  if (form) return (
    <form onSubmit={save} className="grid gap-5 sm:grid-cols-2"><h2 className="title sm:col-span-2">{form.id ? "Edit address" : "New address"}</h2>
      <Field label="First name" name="firstName" required value={form.firstName} onChange={set} /><Field label="Last name" name="lastName" value={form.lastName} onChange={set} optional />
      <Field label="Mobile number" name="phone" type="tel" required value={form.phone} onChange={set} /><Field label="Name for this address" name="label" required placeholder="Home, work" value={form.label} onChange={set} />
      <Field wrap="sm:col-span-2" label="Address" name="street" required value={form.street} onChange={set} /><Field label="City" name="city" required value={form.city} onChange={set} />
      <Choice label="Province" name="state" required value={form.state} onChange={set}><option value="">Choose</option>{PROVINCES.map(p => <option key={p}>{p}</option>)}</Choice>
      <label className="flex min-h-11 items-center gap-3 sm:col-span-2"><input type="checkbox" className="size-5 accent-[var(--green)]" checked={form.isDefault} onChange={e => setForm({ ...form, isDefault: e.target.checked })} />Use this at checkout</label>
      <div className="sm:col-span-2"><Problem>{error}</Problem></div>
      <div className="flex gap-3 sm:col-span-2"><button type="submit" className="btn btn-green" disabled={busy}>{busy ? "Saving…" : "Save address"}</button><button type="button" className="btn btn-line" onClick={() => setForm(null)}>Cancel</button></div>
    </form>
  )
  return (
    <section aria-labelledby="addresses-title"><h2 id="addresses-title" className="title">Addresses</h2>
      {!list.length && <p className="mt-4 text-lg">Save an address and checkout fills itself in.</p>}
      <ul className="mt-6 grid gap-5 sm:grid-cols-2">{list.map(a => <li key={a.id} className="border border-line bg-white p-5"><p className="font-bold">{a.label}{a.isDefault && <span className="ml-2 font-normal text-gold-ink">Used at checkout</span>}</p><p className="mt-2">{a.firstName} {a.lastName}<br />{a.street}<br />{a.city}, {a.state}<br />{a.phone}</p><div className="mt-2 flex gap-5"><button type="button" className="link min-h-11" onClick={() => setForm(a)}>Edit</button><DeleteButton onDelete={() => account.deleteAddress(a.id)} /></div></li>)}</ul>
      <button type="button" className="btn btn-green mt-6" onClick={() => setForm(BLANK)}>Add an address</button>
    </section>
  )
}

function DeleteButton({ onDelete }: { onDelete: () => void }) {
  const [sure, setSure] = useState(false)
  return <button type="button" className="link min-h-11" onBlur={() => setSure(false)} onClick={() => (sure ? onDelete() : setSure(true))}>{sure ? "Press again to delete" : "Delete"}</button>
}

function Articles() {
  const { likedBlogs, toggleLike } = useLikedBlogs()
  return <section aria-labelledby="articles-title"><h2 id="articles-title" className="title">Saved articles</h2>{likedBlogs.length ? <ul className="mt-6 border-t border-line">{likedBlogs.map(b => <li key={b.id} className="flex items-center justify-between gap-4 border-b border-line py-3"><Link href={`/blog/${b.id}`} className="subtitle hover:underline">{b.title}</Link><button type="button" className="link min-h-11 shrink-0" onClick={() => toggleLike(b)}>Remove</button></li>)}</ul> : <p className="mt-4 text-lg">Nothing saved yet. <Link href="/blog" className="link">Read the journal</Link>.</p>}</section>
}

function Details({ account, email, reset }: { account: ReturnType<typeof useUserProfile>; email: string; reset: () => Promise<void> }) {
  const [form, setForm] = useState({ name: "", phone: "", dateOfBirth: "" })
  const [note, setNote] = useState("")
  const [error, setError] = useState("")
  useEffect(() => { if (account.profile) setForm({ name: account.profile.name, phone: account.profile.phone || "", dateOfBirth: account.profile.dateOfBirth || "" }) }, [account.profile])
  const set = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value })
  return (
    <section aria-labelledby="details-title"><h2 id="details-title" className="title">Your details</h2>
      <form className="mt-6 grid max-w-xl gap-5" onSubmit={async e => { e.preventDefault(); setNote(""); setError(""); const r = await account.updateProfile(form); if (r.success) setNote("Saved."); else setError("Your details were not saved. Please try again.") }}>
        <Field label="Name" name="name" autoComplete="name" required value={form.name} onChange={set} /><Field label="Email" value={email} readOnly hint="Contact us to change it." /><Field label="Mobile number" name="phone" type="tel" autoComplete="tel" optional value={form.phone} onChange={set} /><Field label="Date of birth" name="dateOfBirth" type="date" optional value={form.dateOfBirth} onChange={set} />
        <Problem>{error}</Problem>{note && <p role="status" className="bg-green-soft p-4">{note}</p>}
        <div className="flex flex-wrap gap-3"><button type="submit" className="btn btn-green">Save details</button><button type="button" className="btn btn-line" onClick={() => reset().then(() => setNote(`We sent a link to ${email}.`)).catch(e => setError(e.message))}>Change password</button></div>
      </form>
    </section>
  )
}
