"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { api } from "@/lib/store-api"
import { Field, Problem } from "@/components/store/form-bits"

export default function UnsubscribePage() {
  const [email, setEmail] = useState("")
  const [state, setState] = useState<"idle" | "busy" | "done">("idle")
  const [error, setError] = useState("")
  useEffect(() => setEmail(new URLSearchParams(location.search).get("email") || ""), [])
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setState("busy"); setError("")
    try { await api("/api/unsubscribe", { email }); setState("done") } catch (err) { setError((err as Error).message); setState("idle") }
  }
  return (
    <div className="wrap max-w-xl py-16 lg:py-24">
      {state === "done" ? <div role="status"><h1 className="title">You are off the list</h1><p className="mt-3">We will not send newsletters to {email} any more. You still get emails about orders you place.</p><Link href="/" className="btn btn-line mt-6">Go to the home page</Link></div> : (
        <><h1 className="title">Stop our newsletter</h1><p className="mt-3">Enter the address that receives it.</p><form onSubmit={submit} className="mt-6 grid gap-5"><Field label="Email" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /><Problem>{error}</Problem><button type="submit" className="btn btn-green" disabled={state === "busy"}>{state === "busy" ? "One moment…" : "Unsubscribe"}</button></form></>
      )}
    </div>
  )
}
