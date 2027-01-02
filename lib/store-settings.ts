// Shared by server and browser. Nothing secret belongs here.
export type PaymentKind = "bank" | "wallet" | "qr"

export interface PaymentAccount {
  id: string
  kind: PaymentKind
  /** Name customers see, e.g. "Meezan Bank" or "JazzCash" */
  label: string
  accountTitle: string
  accountNumber: string
  iban: string
  /** UploadThing link to the QR picture */
  qrUrl: string
  instructions: string
  enabled: boolean
}

export interface StoreSettings {
  codEnabled: boolean
  codNote: string
  shippingFee: number
  freeShippingOver: number
  /** Optional reward for paying before delivery. 0 turns it off. */
  advanceDiscountPercent: number
  accounts: PaymentAccount[]
}

export const DEFAULT_SETTINGS: StoreSettings = {
  codEnabled: true,
  codNote: "Pay the rider in cash when your parcel arrives.",
  shippingFee: 250,
  freeShippingOver: 4000,
  advanceDiscountPercent: 0,
  accounts: [],
}

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "")
const amount = (value: unknown, fallback: number, max: number) => {
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n) : fallback
}

/** Cleans anything read from the database or sent by the admin form. */
export function normalizeSettings(raw: any): StoreSettings {
  const d = DEFAULT_SETTINGS
  if (!raw || typeof raw !== "object") return d
  const accounts = (Array.isArray(raw.accounts) ? raw.accounts : []).slice(0, 12).map((a: any, i: number): PaymentAccount => {
    const qr = text(a?.qrUrl, 500)
    return {
      id: text(a?.id, 40).replace(/[^a-zA-Z0-9_-]/g, "") || `account-${i + 1}`,
      kind: a?.kind === "wallet" || a?.kind === "qr" ? a.kind : "bank",
      label: text(a?.label, 60),
      accountTitle: text(a?.accountTitle, 80),
      accountNumber: text(a?.accountNumber, 40),
      iban: text(a?.iban, 40).toUpperCase(),
      qrUrl: qr.startsWith("https://") ? qr : "",
      instructions: text(a?.instructions, 300),
      enabled: a?.enabled !== false,
    }
  })
  return {
    codEnabled: raw.codEnabled !== false,
    codNote: text(raw.codNote, 200) || d.codNote,
    shippingFee: amount(raw.shippingFee, d.shippingFee, 5000),
    freeShippingOver: amount(raw.freeShippingOver, d.freeShippingOver, 1000000),
    advanceDiscountPercent: amount(raw.advanceDiscountPercent, 0, 50),
    accounts,
  }
}

/** An account customers can actually pay into. */
export function isPayable(a: PaymentAccount) {
  return a.enabled && !!a.label && (!!a.accountNumber || !!a.iban || !!a.qrUrl)
}

export function shippingFor(subtotal: number, s: Pick<StoreSettings, "shippingFee" | "freeShippingOver">) {
  return subtotal > s.freeShippingOver ? 0 : s.shippingFee
}

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  cod: "Cash on delivery",
  awaiting_proof: "Waiting for receipt",
  submitted: "Receipt sent, being checked",
  verified: "Payment confirmed",
  rejected: "Receipt not accepted",
}
