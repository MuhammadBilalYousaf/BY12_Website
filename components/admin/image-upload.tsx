"use client"

import { useRef, useState } from "react"
import { ImagePlus, Loader2, X } from "lucide-react"
import { auth } from "@/lib/firebase"
import { shrinkImage, useUploadThing } from "@/lib/store-api"

export function useAdminUpload() {
  const [error, setError] = useState("")
  const [progress, setProgress] = useState(0)
  const { startUpload, isUploading } = useUploadThing("adminImage", {
    headers: async () => ({ Authorization: `Bearer ${await auth.currentUser?.getIdToken()}` }),
    onUploadProgress: setProgress,
    onUploadError: e => setError(e.message || "The upload did not finish. Please try again."),
  })
  async function upload(list: FileList | File[] | null) {
    const files = [...(list || [])].filter(f => f.type.startsWith("image/")).slice(0, 8)
    setError(""); setProgress(0)
    if (!files.length) { setError("Choose a picture file."); return [] }
    const done = await startUpload(await Promise.all(files.map(f => shrinkImage(f, 2200))))
    return (done || []).map(f => f.ufsUrl)
  }
  return { upload, isUploading, progress, error }
}

/** One picture: shows it, replaces it, removes it. */
export function ImageUpload({ label, hint, value, onChange, fit = "cover" }: { label: string; hint?: string; value: string; onChange: (url: string) => void; fit?: "cover" | "contain" }) {
  const input = useRef<HTMLInputElement>(null)
  const { upload, isUploading, progress, error } = useAdminUpload()
  return (
    <div>
      <p className="mb-1 text-sm font-semibold text-foreground">{label}</p>
      <div className="relative">
        <button type="button" onClick={() => input.current?.click()} disabled={isUploading} className="flex aspect-[4/5] w-full max-w-40 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border border-dashed border-border bg-muted text-sm text-muted-foreground transition hover:border-primary hover:text-foreground">
          {isUploading ? <><Loader2 size={20} className="animate-spin" />{progress}%</> : value
            // eslint-disable-next-line @next/next/no-img-element
            ? <img src={value} alt="" className={`h-full w-full ${fit === "contain" ? "object-contain p-2" : "object-cover"}`} />
            : <><ImagePlus size={20} />Upload</>}
        </button>
        {value && !isUploading && <button type="button" aria-label={`Remove ${label}`} onClick={() => onChange("")} className="absolute left-2 top-2 rounded-full bg-white p-1 text-ink shadow"><X size={14} /></button>}
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={async e => { const files = e.target.files ? [...e.target.files] : []; e.target.value = ""; const [url] = await upload(files); if (url) onChange(url) }} />
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {error && <p role="alert" className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  )
}

/** A plain upload button for lists of pictures. */
export function UploadButton({ onUploaded, multiple = true, children = "Upload pictures" }: { onUploaded: (urls: string[]) => void; multiple?: boolean; children?: React.ReactNode }) {
  const input = useRef<HTMLInputElement>(null)
  const { upload, isUploading, progress, error } = useAdminUpload()
  return (
    <span className="inline-flex flex-wrap items-center gap-3">
      <button type="button" disabled={isUploading} onClick={() => input.current?.click()} className="inline-flex items-center gap-2 rounded-lg border border-border bg-white px-4 py-2 text-sm font-medium text-foreground transition hover:bg-secondary disabled:opacity-60">
        {isUploading ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}{isUploading ? `Uploading ${progress}%` : children}
      </button>
      <input ref={input} type="file" accept="image/*" multiple={multiple} className="hidden" onChange={async e => { const files = e.target.files ? [...e.target.files] : []; e.target.value = ""; const urls = await upload(files); if (urls.length) onUploaded(urls) }} />
      {error && <span role="alert" className="text-sm text-red-700">{error}</span>}
    </span>
  )
}
