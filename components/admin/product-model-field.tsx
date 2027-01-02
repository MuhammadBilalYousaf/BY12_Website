"use client"

import { useState } from "react"
import ProductModelCanvas from "@/components/product-model-canvas"
import { auth } from "@/lib/firebase"
import { useUploadThing } from "@/lib/store-api"
import { isProductModelUrl } from "@/lib/product-model"

interface ModelRow {
  size: number
  modelUrl?: string
}

interface Props {
  variants: ModelRow[]
  productName: string
  disabled: boolean
  onChange: (index: number, url: string) => void
}

export default function ProductModelField({ variants, productName, disabled, onChange }: Props) {
  const [previewUrl, setPreviewUrl] = useState("")
  const [error, setError] = useState("")
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null)
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState("")
  const [hasAssembly, setHasAssembly] = useState<boolean | null>(null)

  const showPreview = (url: string) => {
    const link = url.trim()
    if (!link) { setPreviewUrl(""); setError(""); return }
    if (!isProductModelUrl(link)) { setError("Enter a public HTTPS GLB link, or a model path on this website."); return }
    setError(""); setHasAssembly(null); setPreviewUrl(link)
  }

  const { startUpload } = useUploadThing("adminModel", {
    headers: async () => ({ Authorization: `Bearer ${await auth.currentUser?.getIdToken()}` }),
    onUploadProgress: setProgress,
    onUploadError: e => setError(e.message || "The upload did not finish. Please try again."),
  })

  const uploadModel = async (index: number, file: File) => {
    if (!file.name.toLowerCase().endsWith(".glb")) { setError("Choose a .glb file."); return }
    setError(""); setStatus(""); setProgress(0); setUploadingIndex(index)
    const done = await startUpload([new File([file], file.name, { type: "model/gltf-binary" })])
    setUploadingIndex(null)
    const url = done?.[0]?.ufsUrl
    if (!url) return
    onChange(index, url); setPreviewUrl(url); setHasAssembly(null)
    setStatus("Uploaded. Save the product to use it.")
  }

  return (
    <div className="md:col-span-2 rounded-lg border border-border bg-card p-4">
      <h3 className="mb-2 text-lg font-semibold text-foreground">GLB models <span className="text-sm font-normal text-muted-foreground">(one per size, optional)</span></h3>
      <p className="mb-4 text-xs text-muted-foreground">Each size can have its own 3D bottle. Upload a .glb file up to 64MB, or paste a link.</p>
      <div className="space-y-4">
        {variants.map((variant, index) => {
          const url = variant.modelUrl || ""
          return (
            <div key={`${variant.size}-${index}`} className="rounded-lg border border-border bg-muted p-3">
              <p className="mb-2 text-sm font-semibold text-foreground">{variant.size}ml</p>
              <input
                aria-label={`${variant.size}ml GLB link`}
                type="text"
                inputMode="url"
                value={url}
                disabled={disabled || uploadingIndex !== null}
                placeholder={`https://.../${variant.size}ml.glb`}
                onChange={(event) => { onChange(index, event.target.value); setPreviewUrl(""); setError("") }}
                className="mb-3 w-full rounded-lg border border-border bg-muted px-4 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
              />
              <div className="flex flex-wrap items-center gap-3">
                <label className={`rounded-lg border border-border bg-muted px-4 py-2 text-sm text-foreground ${disabled || uploadingIndex !== null ? "opacity-50" : "cursor-pointer"}`}>
                  {uploadingIndex === index ? (progress > 0 ? `Uploading ${progress}%` : "Uploading…") : "Upload GLB"}
                  <input type="file" accept=".glb,model/gltf-binary" className="hidden" disabled={disabled || uploadingIndex !== null} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) uploadModel(index, file) }} />
                </label>
                <button type="button" disabled={disabled || !url.trim()} onClick={() => showPreview(url)} className="rounded-lg border border-border bg-muted px-4 py-2 text-sm text-foreground disabled:opacity-50">Preview</button>
                {url.trim() && <button type="button" disabled={disabled || uploadingIndex !== null} onClick={() => { onChange(index, ""); if (previewUrl === url.trim()) setPreviewUrl(""); setError("") }} className="px-3 py-2 text-sm text-red-700 disabled:opacity-50">Remove</button>}
              </div>
            </div>
          )
        })}
      </div>
      {previewUrl && <div className="mt-4 h-72 overflow-hidden rounded-lg bg-secondary"><ProductModelCanvas key={previewUrl} modelUrl={previewUrl} productName={productName || "Product"} preview onReady={setHasAssembly} onError={() => setError("Preview could not load. Use a direct public GLB URL, not a sharing page, and allow cross-origin access on its host.")} /></div>}
      {previewUrl && <p className="mt-2 text-xs text-muted-foreground">Drag to rotate. {hasAssembly === false ? "No assembly animation found; the model displays as supplied." : "An embedded Assembly animation follows scrolling on the product page."}</p>}
      {status && <p className="mt-3 text-sm text-foreground">{status}</p>}
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
    </div>
  )
}
