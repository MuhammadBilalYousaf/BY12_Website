"use client"

import { useEffect } from "react"
import Link from "next/link"

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error) }, [error])
  return (
    <main className="wrap flex min-h-[70vh] flex-col items-start justify-center py-16">
      <h1 className="title">This page did not open properly</h1>
      <p className="mt-4 max-w-[48ch] text-lg">Your bag is safe. Try again, and if it still does not work, message us and we will help you order.</p>
      <div className="mt-8 flex flex-wrap gap-3"><button onClick={reset} className="btn btn-green">Try again</button><Link href="/contact" className="btn btn-line">Contact us</Link></div>
    </main>
  )
}
