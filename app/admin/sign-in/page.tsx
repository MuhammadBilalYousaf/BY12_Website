"use client"

import { Suspense, useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { sendPasswordResetEmail } from "firebase/auth"
import { auth } from "@/lib/firebase"
import { useAdminAuth } from "@/lib/contexts/admin-auth-context"

function readable(message: string) {
  if (/invalid-credential|user-not-found|wrong-password/.test(message)) return "That email and password do not match."
  if (/too-many-requests/.test(message)) return "Too many tries. Wait a few minutes, then try again."
  if (/network/.test(message)) return "You seem to be offline. Check your connection and try again."
  if (/not authorized/.test(message)) return "This account is not on the admin team. Ask an admin to add you in Settings."
  return "We could not sign you in. Please try again."
}

function SignIn() {
  const { signIn, user } = useAdminAuth()
  const router = useRouter()
  const params = useSearchParams()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(params.get("error") === "unauthorized" ? readable("not authorized") : "")
  const [note, setNote] = useState("")
  useEffect(() => { if (user) router.replace("/admin") }, [user, router])

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setNote(""); setBusy(true)
    try { await signIn(email.trim(), password) } catch (err) { setError(readable((err as Error).message)) }
    setBusy(false)
  }
  async function forgot() {
    setError(""); setNote("")
    if (!email.trim()) { setError("Type your email first, then choose Forgot password."); return }
    await sendPasswordResetEmail(auth, email.trim()).catch(() => {})
    setNote("If that email has an account, a link to set a new password is on its way.")
  }
  return (
    <form onSubmit={submit} className="w-full max-w-sm">
      <Image src="/brand/by12-gold-mark.webp" alt="BY12" width={329} height={480} unoptimized className="mb-8 h-20 w-auto" />
      <h1 className="title">Store admin</h1>
      <label className="mt-8 block font-semibold">Email<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="field mt-1.5 font-normal" /></label>
      <label className="mt-5 block font-semibold">Password<input type={show ? "text" : "password"} required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="field mt-1.5 font-normal" /></label>
      <div className="mt-3 flex justify-between gap-4 text-[15px]">
        <label className="flex items-center gap-2"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} className="h-4 w-4 accent-[var(--green)]" />Show password</label>
        <button type="button" onClick={forgot} className="link">Forgot password</button>
      </div>
      {error && <p role="alert" className="error mt-4">{error}</p>}
      {note && <p role="status" className="mt-4">{note}</p>}
      <button disabled={busy} className="btn btn-green mt-6 w-full">{busy ? "Signing in" : "Sign in"}</button>
      <p className="mt-6"><Link href="/" className="link">Back to the shop</Link></p>
    </form>
  )
}

export default function AdminSignInPage() {
  return <div className="grid min-h-screen place-items-center px-5 py-12"><Suspense><SignIn /></Suspense></div>
}
