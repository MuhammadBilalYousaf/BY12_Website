"use client"

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeContent: "center start", padding: "2rem", background: "#faf7f1", color: "#1e1b16", fontFamily: "Georgia, serif" }}>
        <h1 style={{ fontWeight: 400, fontSize: "2.25rem", margin: 0 }}>BY12 did not open properly</h1>
        <p style={{ fontSize: "1.125rem", maxWidth: "44ch" }}>Please try again. You can also reach us on WhatsApp at 0311 5318776.</p>
        <button onClick={reset} style={{ justifySelf: "start", padding: ".9rem 1.5rem", border: 0, borderRadius: 3, background: "#12392e", color: "#fff", fontSize: "1rem", cursor: "pointer" }}>Try again</button>
      </body>
    </html>
  )
}
