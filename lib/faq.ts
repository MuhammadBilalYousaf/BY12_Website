import type { StoreSettings } from "@/lib/store-settings"
import { isPayable } from "@/lib/store-settings"

const rs = (n: number) => `Rs ${n.toLocaleString("en-PK")}`

/** Answers always match the delivery fee and payment options set in the admin panel. */
export function storeFaq(s: StoreSettings) {
  const accounts = s.accounts.filter(isPayable)
  return [
    { question: "Are these original designer perfumes?", answer: "No. Every bottle is a BY12 perfume. When a name says “inspired by” or “impression of”, it tells you which well-known fragrance the scent takes its direction from." },
    { question: "Can I try a perfume before I buy a bottle?", answer: "Yes. Order a 3ml tester and wear it for a few days. Testers are limited to one of each per order." },
    { question: "How can I pay?", answer: [s.codEnabled && "Pay the rider in cash when your parcel arrives.", accounts.length > 0 && `You can also pay before delivery by ${accounts.map(a => a.label).join(" or ")} and upload a screenshot of the transfer. We check it and then pack your order.`].filter(Boolean).join(" ") },
    { question: "How much is delivery, and how long does it take?", answer: `Delivery is ${rs(s.shippingFee)} anywhere in Pakistan and free on orders over ${rs(s.freeShippingOver)}. We send orders within 1 to 2 working days, and delivery usually takes 3 to 5 working days.` },
    { question: "Can I return a perfume?", answer: "Yes, within 7 days of delivery if it is unopened and in its original packaging. If it arrives damaged, or we sent the wrong item, we replace it at no cost to you." },
    { question: "How should I store my perfume?", answer: "Keep it in its box, somewhere cool and dry, away from sunlight. Bathrooms are too warm and humid." },
  ]
}
