/** Banners are pre-sized files in /public/brand, so they cost no image processing on Vercel. */
export default function Banner({ name, small, large, alt, priority, className, phone, sizes = "100vw" }: {
  name: string; small: number; large: number; alt: string; priority?: boolean; className?: string; sizes?: string
  /** A separate crop for narrow screens */
  phone?: { name: string; small: number; large: number }
}) {
  return (
    <picture>
      {phone && <source media="(max-width: 767px)" srcSet={`/brand/${phone.name}-${phone.small}.webp ${phone.small}w, /brand/${phone.name}-${phone.large}.webp ${phone.large}w`} sizes="100vw" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/brand/${name}-${large}.webp`} srcSet={`/brand/${name}-${small}.webp ${small}w, /brand/${name}-${large}.webp ${large}w`} sizes={sizes} alt={alt} width={1600} height={900}
        loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" className={className} />
    </picture>
  )
}
