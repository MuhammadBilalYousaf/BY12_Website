"use client"

import { useState } from "react"
import { useAuth } from "@/lib/contexts"
import { api } from "@/lib/store-api"
import { linkGuestInteractionsToEmail, trackFormSnapshot, trackFormSubmission } from "@/lib/tracking"
import { Area, Choice, Field, Problem } from "@/components/store/form-bits"

const SCENTS = ["Floral", "Woody", "Fresh", "Sweet", "Spicy", "Oud", "Musk", "Citrus"]
const EMPTY = { firstName: "", lastName: "", email: "", phone: "", age: "", location: "", experience: "", heard: "", message: "" }

export default function TesterForm() {
  const { user } = useAuth()
  const [form, setForm] = useState(EMPTY)
  const [scents, setScents] = useState<string[]>([])
  const [state, setState] = useState<"idle" | "busy" | "done">("idle")
  const [error, setError] = useState("")
  const set = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const next = { ...form, [e.target.name]: e.target.value }
    setForm(next); trackFormSnapshot("tester_request_form", { ...next, fragrancePreferences: scents.join(", ") })
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!scents.length) { setError("Choose at least one kind of scent you enjoy."); return }
    setState("busy"); setError("")
    try {
      await api("/api/tester-request", { ...form, scents })
      const email = form.email.toLowerCase()
      trackFormSubmission({ email, name: `${form.firstName} ${form.lastName}`.trim(), interactionType: "tester_request_form", messageId: "tester_request_submitted", customerId: user?.id, conversionType: "contact_submission", extra: { phone: form.phone } }).catch(() => {})
      if (!user) linkGuestInteractionsToEmail(email).catch(() => {})
      setState("done"); window.scrollTo({ top: 0 })
    } catch (err) { setError((err as Error).message); setState("idle") }
  }
  if (state === "done") return <div role="status" className="self-start bg-green-soft p-8"><h2 className="subtitle">Thank you, {form.firstName}</h2><p className="mt-2">We have your application. If you suit the next round, we will write to {form.email}.</p></div>
  return (
    <form onSubmit={submit} className="grid gap-5 sm:grid-cols-2">
      <Field label="First name" name="firstName" autoComplete="given-name" required value={form.firstName} onChange={set} />
      <Field label="Last name" name="lastName" autoComplete="family-name" required value={form.lastName} onChange={set} />
      <Field label="Email" name="email" type="email" autoComplete="email" required value={form.email} onChange={set} />
      <Field label="Mobile number" name="phone" type="tel" autoComplete="tel" required placeholder="0300 1234567" value={form.phone} onChange={set} />
      <Field label="City" name="location" autoComplete="address-level2" required value={form.location} onChange={set} />
      <Choice label="Age" optional name="age" value={form.age} onChange={set}><option value="">Choose</option>{["18-25", "26-35", "36-45", "46-55", "56+"].map(a => <option key={a}>{a}</option>)}</Choice>
      <fieldset className="sm:col-span-2">
        <legend className="label">Scents you enjoy</legend>
        <div className="flex flex-wrap gap-2">{SCENTS.map(s => { const on = scents.includes(s); return <label key={s} className={`inline-flex min-h-11 cursor-pointer items-center rounded-[3px] border px-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-green ${on ? "border-green bg-green text-white" : "border-input bg-white"}`}><input type="checkbox" className="sr-only" checked={on} onChange={() => setScents(on ? scents.filter(x => x !== s) : [...scents, s])} />{s}</label> })}</div>
      </fieldset>
      <Choice label="How well do you know perfume?" optional name="experience" value={form.experience} onChange={set}><option value="">Choose</option><option value="beginner">I am just starting</option><option value="intermediate">I own a few</option><option value="advanced">I collect them</option></Choice>
      <Choice label="How did you hear about us?" optional name="heard" value={form.heard} onChange={set}><option value="">Choose</option><option value="social_media">Social media</option><option value="friend_referral">A friend</option><option value="google">Google</option><option value="website">Another website</option><option value="other">Somewhere else</option></Choice>
      <Area wrap="sm:col-span-2" label="Anything you would like to add?" optional name="message" value={form.message} onChange={set} />
      <div className="sm:col-span-2"><Problem>{error}</Problem><button type="submit" disabled={state === "busy"} className="btn btn-green mt-2 w-full sm:w-auto sm:min-w-56">{state === "busy" ? "Sending…" : "Send application"}</button></div>
    </form>
  )
}
