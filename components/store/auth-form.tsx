"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useAuth } from "@/lib/contexts"
import { clearGuestId, linkGuestInteractionsToEmail } from "@/lib/tracking"
import { Field, Problem } from "@/components/store/form-bits"

/** Only ever returns to a page on this site. */
const destination = () => { const r = new URLSearchParams(location.search).get("redirect") || ""; return /^\/(?![/\\])/.test(r) ? r : "/profile" }

export default function AuthForm({ mode }: { mode: "in" | "up" }) {
  const { user, loading, signIn, signUp, resetPassword, verifyEmail } = useAuth()
  const router = useRouter()
  const [form, setForm] = useState({ name: "", email: "", password: "" })
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [note, setNote] = useState("")
  const [query, setQuery] = useState("")
  useEffect(() => setQuery(location.search), [])
  useEffect(() => { if (!loading && user) router.replace(destination()) }, [user, loading, router])
  const set = (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [e.target.name]: e.target.value })
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError(""); setNote("")
    const email = form.email.trim()
    const result = mode === "in" ? await signIn(email, form.password) : await signUp(email, form.password, form.name.trim())
    if (!result.success) { setError(result.message); setBusy(false); return }
    if (mode === "up") { linkGuestInteractionsToEmail(email.toLowerCase()).catch(() => {}); clearGuestId(); verifyEmail().catch(() => {}) }
  }
  async function forgot() {
    setError(""); setNote("")
    if (!form.email) { setError("Enter your email address first, then press Forgot password."); return }
    try { await resetPassword(form.email.trim()); setNote("If that address has an account, a reset link is on its way.") } catch (e) { setError((e as Error).message) }
  }
  return (
    <div className="grid lg:min-h-[44rem] lg:grid-cols-2">
      <div className="mx-auto w-full max-w-md self-center px-5 py-14">
        <h1 className="display text-[clamp(2.5rem,1.8rem+2.6vw,4rem)]">{mode === "in" ? "Sign in" : "Create an account"}</h1>
        <p className="mt-3">{mode === "in" ? "See your orders, saved perfumes and addresses." : "Save your address and follow every order in one place. You can also order without one."}</p>
        <form onSubmit={submit} className="mt-8 grid gap-5">
          {mode === "up" && <Field label="Your name" name="name" autoComplete="name" required value={form.name} onChange={set} />}
          <Field label="Email" name="email" type="email" autoComplete="email" required value={form.email} onChange={set} />
          <div><Field label="Password" name="password" type={show ? "text" : "password"} autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={mode === "up" ? 8 : undefined} hint={mode === "up" ? "At least 8 characters." : undefined} value={form.password} onChange={set} />
            <div className="flex justify-between"><button type="button" className="link min-h-11" onClick={() => setShow(!show)}>{show ? "Hide password" : "Show password"}</button>{mode === "in" && <button type="button" className="link min-h-11" onClick={forgot}>Forgot password</button>}</div></div>
          <Problem>{error}</Problem>
          {note && <p role="status" className="bg-green-soft p-4">{note}</p>}
          <button type="submit" className="btn btn-green" disabled={busy}>{busy ? "One moment…" : mode === "in" ? "Sign in" : "Create account"}</button>
        </form>
        <p className="mt-6">{mode === "in" ? <>New here? <Link href={`/sign-up${query}`} className="link">Create an account</Link></> : <>Already have one? <Link href={`/sign-in${query}`} className="link">Sign in</Link></>}</p>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/niche-1000.webp" alt="" className="hidden h-full w-full object-cover lg:block" />
    </div>
  )
}
