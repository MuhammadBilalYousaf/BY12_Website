// Shared shape of one visitor profile (collection "visitorProfiles", one doc per browser/visitor).
// Written only by the server route /api/track, read only by admins via /api/admin/visitors.

export type FormType =
  | "contact_form" | "checkout" | "tester_request_form" | "newsletter" | "sign_up_form"
  | "review_form" | "track_order_form" | "profile_form" | "other_form"

export const FORM_LABELS: Record<string, string> = {
  contact_form: "Contact form",
  checkout: "Checkout",
  tester_request_form: "Tester request",
  newsletter: "Newsletter",
  sign_up_form: "Sign up",
  review_form: "Product review",
  track_order_form: "Track order",
  profile_form: "Profile",
  other_form: "Other form",
}

export type TrackEvent =
  | { type: "page_view"; path: string }
  | { type: "product_view"; productId: string; productName: string }
  | { type: "cart"; op: "add" | "remove"; productId: string; productName: string; quantity: number }
  | { type: "form"; form: FormType; fields: Record<string, string>; submitted?: boolean; ref?: string }
  | { type: "identify"; email?: string; name?: string; phone?: string; city?: string; userId?: string }
  | { type: "account"; action: "sign_up" | "sign_in"; userId: string; email: string; name?: string }
  | { type: "order"; orderId: string; total: number; paymentMethod?: string }

export interface FormRecord {
  fields: Record<string, string>
  status: "draft" | "submitted"
  startedAt: number
  updatedAt: number
  submittedAt?: number
  submissions?: number
  lastRef?: string
}

export interface VisitorProfile {
  id: string
  email?: string
  name?: string
  phone?: string
  city?: string
  userId?: string
  firstSeen: number
  lastSeen: number
  visits: number
  pageViews: number
  landingPage?: string
  referrer?: string
  refCode?: string
  device?: string
  lastPage?: string
  recentPages?: { path: string; at: number }[]
  products?: Record<string, { name: string; views: number; lastAt: number }>
  cart?: Record<string, { name: string; quantity: number; inCart: boolean; at: number }>
  forms?: Partial<Record<FormType, FormRecord>>
  orders?: { orderId: string; total: number; paymentMethod?: string; at: number }[]
  totalSpent?: number
  account?: { signedUpAt?: number; lastSignInAt?: number }
  timeline?: { at: number; type: string; label: string }[]
  status?: VisitorStatus
}

export type VisitorStatus = "customer" | "abandoned_checkout" | "lead" | "draft_form" | "cart" | "browsing"

export const STATUS_INFO: Record<VisitorStatus, { label: string; color: string; order: number }> = {
  customer: { label: "Customer (ordered)", color: "bg-green-500/20 text-green-300 border-green-500/30", order: 0 },
  abandoned_checkout: { label: "Left checkout", color: "bg-red-500/20 text-red-300 border-red-500/30", order: 1 },
  lead: { label: "Lead (form sent)", color: "bg-blue-500/20 text-blue-300 border-blue-500/30", order: 2 },
  draft_form: { label: "Unsent form", color: "bg-amber-500/20 text-amber-300 border-amber-500/30", order: 3 },
  cart: { label: "Added to cart", color: "bg-purple-500/20 text-purple-300 border-purple-500/30", order: 4 },
  browsing: { label: "Just browsing", color: "bg-slate-500/20 text-slate-300 border-slate-500/30", order: 5 },
}

export function computeStatus(p: Partial<VisitorProfile>): VisitorStatus {
  if (p.orders && p.orders.length) return "customer"
  const forms = Object.values(p.forms || {}) as FormRecord[]
  const checkout = p.forms?.checkout
  if (checkout && checkout.status === "draft" && Object.keys(checkout.fields || {}).length) return "abandoned_checkout"
  if (forms.some(f => f.status === "submitted")) return "lead"
  if (forms.some(f => f.status === "draft" && Object.keys(f.fields || {}).length)) return "draft_form"
  if (Object.values(p.cart || {}).some(c => c.inCart)) return "cart"
  return "browsing"
}

// Never store payment or credential data
export const SENSITIVE_FIELD = /card|cvv|cvc|password|secret|token|expiry|expiration|iban|^pin$/i
