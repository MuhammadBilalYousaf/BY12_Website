import Image from "next/image"
import type { PublicReview } from "@/lib/catalog"

export function Stars({ value }: { value: number }) {
  const full = Math.round(value)
  return <span className="stars" role="img" aria-label={`${value} out of 5`}>{"★".repeat(full)}<span className="text-stone-deep">{"★".repeat(5 - full)}</span></span>
}

export function ReviewCard({ review }: { review: PublicReview }) {
  return (
    <figure className="border-t border-line pt-5">
      <Stars value={review.rating} />
      <blockquote className="mt-3 whitespace-pre-line leading-relaxed">{review.comment}</blockquote>
      {review.images.length > 0 && <div className="mt-4 flex gap-2">{review.images.map(src => <a key={src} href={src} target="_blank" rel="noopener"><Image src={src} alt={`Photo from ${review.name}`} width={128} height={128} className="size-20 rounded-sm object-cover" /></a>)}</div>}
      {review.reply && <p className="mt-4 border-l-2 border-gold pl-4 text-[.9375rem]"><strong>BY12 replied:</strong> {review.reply}</p>}
      <figcaption className="mt-4 text-[.9375rem]"><strong>{review.name}</strong>{review.verified && <span className="text-quiet">, verified buyer</span>}</figcaption>
    </figure>
  )
}
