"use client"

import { useState } from "react"
import { api } from "@/lib/store-api"
import { trackNewsletter, linkGuestInteractionsToEmail } from "@/lib/tracking"

export default function Newsletter() {
  const [email, setEmail] = useState("")
  const [state, setState] = useState<"idle" | "busy" | "done">("idle")
  const [error, setError] = useState("")
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setState("busy"); setError("")
    try {
      await api("/api/newsletter", { email })
      trackNewsletter(email.toLowerCase(), true).catch(() => {})
      linkGuestInteractionsToEmail(email.toLowerCase()).catch(() => {})
      setState("done")
    } catch (err) { setError((err as Error).message); setState("idle") }
  }
  if (state === "done") return <p role="status" className="max-w-sm">Done. Your 10% code is on its way to <strong>{email}</strong>.</p>
  return (
    <form onSubmit={submit} className="max-w-md" noValidate>
      <label htmlFor="news-email" className="block">Get 10% off your first order by email.</label>
      <div className="mt-3 flex gap-2">
        <input id="news-email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" aria-invalid={!!error} aria-describedby={error ? "news-error" : undefined} className="field min-w-0 flex-1" />
        <button type="submit" disabled={state === "busy"} className="btn btn-pale shrink-0">{state === "busy" ? "Sending…" : "Send my code"}</button>
      </div>
      {error && <p id="news-error" role="alert" className="mt-2 text-[#ffd9d2]">{error}</p>}
    </form>
  )
}
