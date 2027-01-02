import { Plus } from "lucide-react"
import { FAQSchema } from "@/components/seo-schemas"

export default function FaqList({ items, schema = true }: { items: { question: string; answer: string }[]; schema?: boolean }) {
  return (
    <div className="border-t border-line">
      {schema && <FAQSchema questions={items} />}
      {items.map(i => (
        <details key={i.question} className="group border-b border-line">
          <summary className="flex min-h-16 list-none items-center justify-between gap-6 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden">{i.question}<Plus size={20} strokeWidth={1.6} className="shrink-0 transition-transform duration-200 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="max-w-[65ch] pb-6">{i.answer}</p>
        </details>
      ))}
    </div>
  )
}
