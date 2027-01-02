"use client"

import { useEffect, useState } from "react"
import { collection, doc, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore"
import { db } from "@/lib/firebase"
import { toWhatsApp } from "@/lib/phone"

type Application = { id: string; firstName?: string; lastName?: string; email?: string; phone?: string; age?: string; location?: string; fragrancePreferences?: string; experience?: string; howYouHeardAboutUs?: string; message?: string; status?: string; createdAt?: any }
const STATUS: Record<string, string> = { pending: "New", approved: "Accepted", rejected: "Not this time" }

export default function TesterApplications() {
  const [list, setList] = useState<Application[] | null>(null)
  const [show, setShow] = useState("all")
  const [error, setError] = useState("")
  useEffect(() => onSnapshot(query(collection(db, "testerRequests"), orderBy("createdAt", "desc")),
    snap => setList(snap.docs.map(d => ({ ...d.data(), id: d.id }))), e => { setError(e.message); setList([]) }), [])
  const change = (id: string, status: string) => updateDoc(doc(db, "testerRequests", id), { status }).catch((e: Error) => setError(e.message))
  const rows = (list || []).filter(a => show === "all" || (a.status || "pending") === show)

  return (
    <div>
      <header className="border-b border-border bg-card px-6 py-5"><h1 className="text-2xl font-semibold">Tester applications</h1><p className="mt-1 text-sm text-muted-foreground">People who asked to try new perfumes before launch.</p></header>
      <div className="p-4 sm:p-6">
        <label className="text-sm font-semibold">Show <select value={show} onChange={e => setShow(e.target.value)} className="ml-2 rounded border border-border px-3 py-2 font-normal"><option value="all">Everyone</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        {error && <p role="alert" className="mt-4 text-red-700">{error}</p>}
        {!list ? <p className="mt-6 text-muted-foreground">Loading applications</p> : !rows.length ? <p className="mt-6 rounded-lg border border-dashed border-border p-8 text-muted-foreground">Nothing here yet. New applications from the website appear in this list.</p> : (
          <ul className="mt-5 grid gap-4 xl:grid-cols-2">
            {rows.map(a => {
              const wa = a.phone ? toWhatsApp(a.phone) : ""
              return (
                <li key={a.id} className="rounded-lg border border-border bg-card p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div><h2 className="text-lg font-semibold">{a.firstName} {a.lastName}</h2><p className="text-sm text-muted-foreground">{[a.location, a.age && `age ${a.age}`, a.createdAt?.toDate?.()?.toLocaleDateString("en-GB", { dateStyle: "medium" })].filter(Boolean).join(", ")}</p></div>
                    <select aria-label={`Status for ${a.firstName}`} value={a.status || "pending"} onChange={e => change(a.id, e.target.value)} className="rounded border border-border px-3 py-2 text-sm">{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                  </div>
                  {a.message && <p className="mt-3">{a.message}</p>}
                  <p className="mt-3 text-sm text-muted-foreground">{[a.fragrancePreferences && `Likes ${a.fragrancePreferences}`, a.experience, a.howYouHeardAboutUs && `Found us: ${a.howYouHeardAboutUs}`].filter(Boolean).join(". ")}</p>
                  <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">{a.email && <a href={`mailto:${a.email}`} className="text-primary underline">{a.email}</a>}{a.phone && <a href={wa ? `https://wa.me/${wa}` : `tel:${a.phone}`} className="text-primary underline">{a.phone}</a>}</p>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}
