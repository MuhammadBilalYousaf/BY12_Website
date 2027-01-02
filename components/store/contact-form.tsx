"use client"

import { useState } from "react"
import { useAuth } from "@/lib/contexts"
import { api } from "@/lib/store-api"
import { linkGuestInteractionsToEmail, trackContactSubmission, trackFormSnapshot } from "@/lib/tracking"
import { Area, Field, Problem } from "@/components/store/form-bits"

export default function ContactForm() {
  const { user } = useAuth()
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" })
  const [state, setState] = useState<"idle" | "busy" | "done">("idle")
  const [error, setError] = useState("")
  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const next = { ...form, [e.target.name]: e.target.value }
    setForm(next); trackFormSnapshot("contact_form", next)
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setState("busy"); setError("")
    try {
      await api("/api/contact", { ...form, subject: form.subject.trim() ? `About order ${form.subject.trim()}` : "" })
      const email = form.email.toLowerCase()
      trackContactSubmission(email, form.name, "contact_submitted", user?.id).catch(() => {})
      if (!user) linkGuestInteractionsToEmail(email).catch(() => {})
      setState("done")
    } catch (err) { setError((err as Error).message); setState("idle") }
  }
  if (state === "done") return <div role="status" className="self-start bg-green-soft p-8"><h2 className="subtitle">We have your message</h2><p className="mt-2">Thank you, {form.name.split(" ")[0]}. We will reply to {form.email}.</p></div>
  return (
    <form onSubmit={submit}>
      <h2 className="title">Write to us</h2>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Field label="Your name" name="name" autoComplete="name" required value={form.name} onChange={set} />
        <Field label="Email" name="email" type="email" autoComplete="email" required value={form.email} onChange={set} />
        <Field label="Mobile number" optional name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set} />
        <Field label="Order number" optional name="subject" placeholder="BY-" value={form.subject} onChange={set} />
        <Area wrap="sm:col-span-2" label="Your message" name="message" rows={6} required value={form.message} onChange={set} />
      </div>
      <div className="mt-5"><Problem>{error}</Problem></div>
      <button type="submit" disabled={state === "busy"} className="btn btn-green mt-5 w-full sm:w-auto sm:min-w-48">{state === "busy" ? "Sending…" : "Send message"}</button>
    </form>
  )
}
