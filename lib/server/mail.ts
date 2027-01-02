import "server-only"
import nodemailer, { type Transporter } from "nodemailer"
import { SITE_URL } from "@/lib/seo"

const OWNER = process.env.EMAIL_USER || ""
let transporter: Transporter | null = null

export const esc = (value: unknown) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")
export const rs = (value: number) => `Rs. ${Math.round(value || 0).toLocaleString("en-PK")}`

/** One quiet, light layout for every email the store sends. */
export function layout(title: string, body: string, button?: { label: string; href: string }) {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head>
<body style="margin:0;background:#f4f1ea;font-family:Helvetica,Arial,sans-serif;color:#17352b">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fff;border:1px solid #e4ddcf">
<tr><td style="background:#123a2e;padding:22px 32px;color:#e3c27a;font-family:Georgia,serif;font-size:22px;letter-spacing:3px">BY12</td></tr>
<tr><td style="padding:32px"><h1 style="margin:0 0 16px;font-family:Georgia,serif;font-weight:400;font-size:26px;line-height:1.25">${esc(title)}</h1>
<div style="font-size:15px;line-height:1.65">${body}</div>
${button ? `<p style="margin:28px 0 0"><a href="${esc(button.href)}" style="display:inline-block;background:#123a2e;color:#fff;text-decoration:none;padding:13px 24px;font-size:15px">${esc(button.label)}</a></p>` : ""}
</td></tr><tr><td style="padding:18px 32px;border-top:1px solid #e4ddcf;font-size:12px;color:#66756e">BY12 by Bilal Yousaf, Lahore. <a href="${SITE_URL}" style="color:#66756e">bilalyousaf12.store</a></td></tr>
</table></td></tr></table></body></html>`
}

/** Returns false instead of throwing: a mail problem must never lose an order. */
export async function sendMail(to: string, subject: string, html: string, replyTo?: string) {
  if (!OWNER || !process.env.EMAIL_PASS || !to) return false
  try {
    transporter ||= nodemailer.createTransport({ service: "gmail", auth: { user: OWNER, pass: process.env.EMAIL_PASS } })
    await transporter.sendMail({ from: `"BY12 Perfumes" <${OWNER}>`, to, subject: subject.replace(/[\r\n]+/g, " "), html, ...(replyTo ? { replyTo } : {}) })
    return true
  } catch (error) {
    console.error("mail failed:", error instanceof Error ? error.message : "unknown")
    return false
  }
}

export const ownerEmail = () => OWNER
