"use client"

import { useState, useEffect } from "react"
import Image from "next/image"
import { X, Star, Wand2, Plus, Trash2, GripVertical, FlaskConical } from "lucide-react"
import type { Product } from "@/lib/types"
import { api } from "@/lib/store-api"
import { TONES } from "@/lib/world"
import { ImageUpload, UploadButton } from "@/components/admin/image-upload"
import RichTextEditor from "./rich-text-editor"
import ProductModelField from "./product-model-field"
import { isProductModelUrl } from "@/lib/product-model"

interface SizeVariant {
  size: number
  price: number
  stock?: number
  onSale?: boolean
  saleType?: "percent" | "amount"
  saleValue?: number
  saleImageUrl?: string
  images?: string[]
  modelUrl?: string
}

interface ProductModalProps {
  isOpen: boolean
  onClose: () => void
  onSave: (product: Omit<Product, "id" | "createdAt" | "updatedAt">) => Promise<any>
  product?: Product | null
  mode: "add" | "edit"
}

export default function ProductModal({ isOpen, onClose, onSave, product, mode }: ProductModalProps) {
  const [formData, setFormData] = useState({
    name: "",
    brand: "",
    category: "Men",
    price: 0,
    size: 50,
    stock: 0,
    description: "",
    imageUrl: "",
    modelUrl: "",
    modelSize: 50,
    images: [] as string[],
    status: "Active" as "Active" | "Out of Stock",
    featured: false,
    isTester: false,
    testerQuantity: 100,
    testerSize: 5,
    metaTitle: "",
    metaDescription: "",
    ogTitle: "",
    ogDescription: "",
    keywords: "",
    imageFiles: [] as File[],
    altText: "",
    fragranceLine: "",
    topNotes: "",
    middleNotes: "",
    baseNotes: "",
    fragranceIngredients: "",
  })
  const [sizeVariants, setSizeVariants] = useState<SizeVariant[]>([{ size: 50, price: 0, stock: 0, onSale: false, saleType: "percent", saleValue: 0, saleImageUrl: "", images: [], modelUrl: "" }])
  const [variantImageInputs, setVariantImageInputs] = useState<string[]>([""])
  const [isSaving, setIsSaving] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [media, setMedia] = useState<NonNullable<Product["media"]>>({})
  const [tone, setTone] = useState("")
  const [error, setError] = useState("")
  const [newImageUrl, setNewImageUrl] = useState("")

  useEffect(() => {
    if (product && mode === "edit") {
      // Build images array from existing data
      const existingImages: string[] = product.images && product.images.length > 0
        ? [...product.images]
        : product.imageUrl
          ? [product.imageUrl]
          : []
      setFormData({
        name: product.name,
        brand: product.brand,
        category: product.category,
        price: product.price,
        size: product.size || 50,
        stock: product.stock || 0,
        description: product.description || "",
        imageUrl: product.imageUrl || "",
        modelUrl: product.modelUrl || "",
        modelSize: product.modelSize ?? product.sizeVariants?.[0]?.size ?? product.size ?? 50,
        images: existingImages,
        status: product.status || "Active",
        featured: product.featured || false,
        isTester: product.isTester || false,
        testerQuantity: product.testerQuantity || 100,
        testerSize: product.testerSize || 3,
        metaTitle: product.metaTitle || "",
        metaDescription: product.metaDescription || "",
        ogTitle: product.ogTitle || "",
        ogDescription: product.ogDescription || "",
        keywords: product.keywords || "",
        altText: product.altText || "",
        imageFiles: [],
        fragranceLine: product.fragranceLine || "",
        topNotes: (product.fragranceNotes?.top || []).join(", "),
        middleNotes: (product.fragranceNotes?.middle || []).join(", "),
        baseNotes: (product.fragranceNotes?.base || []).join(", "),
        fragranceIngredients: (product.fragranceIngredients || []).join(", "),
      })
      // Load size variants or create from single size/price
      if (product.sizeVariants && product.sizeVariants.length > 0) {
        const mappedVariants = product.sizeVariants.map((variant, index) => ({
            ...variant,
            onSale: variant.onSale ?? false,
            saleType: variant.saleType ?? "percent",
            saleValue: Number.isFinite(variant.saleValue) ? Math.trunc(variant.saleValue as number) : 0,
            saleImageUrl: variant.saleImageUrl ?? "",
            images: Array.isArray(variant.images)
              ? variant.images.filter((img): img is string => typeof img === "string" && img.trim().length > 0)
              : index === 0 && Array.isArray(product.images)
                ? product.images.filter((img): img is string => typeof img === "string" && img.trim().length > 0)
                : [],
            modelUrl: variant.modelUrl?.trim()
              || (product.modelSize === variant.size ? product.modelUrl || "" : ""),
          }))
        setSizeVariants(mappedVariants)
        setVariantImageInputs(new Array(mappedVariants.length).fill(""))
      } else {
        setSizeVariants([
          {
            size: product.size || 50,
            price: product.price,
            stock: product.stock || 0,
            onSale: false,
            saleType: "percent",
            saleValue: 0,
            saleImageUrl: "",
            images: Array.isArray(product.images) ? product.images : [],
            modelUrl: product.modelUrl || "",
          },
        ])
        setVariantImageInputs([""])
      }
    } else {
      setFormData({
        name: "",
        brand: "",
        category: "Men",
        price: 0,
        size: 50,
        stock: 0,
        description: "",
        imageUrl: "",
        modelUrl: "",
        modelSize: 50,
        images: [],
        status: "Active",
        featured: false,
        isTester: false,
        testerQuantity: 100,
        testerSize: 5,
        metaTitle: "",
        metaDescription: "",
        ogTitle: "",
        ogDescription: "",
        keywords: "",
        altText: "",
        imageFiles: [],
        fragranceLine: "",
        topNotes: "",
        middleNotes: "",
        baseNotes: "",
        fragranceIngredients: "",
      })
      setSizeVariants([{ size: 50, price: 0, stock: 0, onSale: false, saleType: "percent", saleValue: 0, saleImageUrl: "", images: [], modelUrl: "" }])
      setVariantImageInputs([""])
    }
    setMedia(mode === "edit" ? product?.media || {} : {})
    setTone(mode === "edit" ? product?.tone || "" : "")
    setNewImageUrl("")
    setError("")
  }, [product, mode, isOpen])

  const handleGenerateDescription = async () => {
    if (!formData.name.trim()) {
      setError("Please enter a product name first")
      return
    }

    setIsGenerating(true)
    setError("")

    try {
      const data = await api("/api/generate-description", {
          title: formData.name,
          existingDescription: formData.description,
        })
      setFormData({ 
        ...formData, 
        description: data.html,
        metaTitle: data.metaTitle || formData.name,
        metaDescription: data.metaDescription || "",
        ogTitle: data.ogTitle || formData.name,
        ogDescription: data.ogDescription || data.html?.substring(0, 160),
        keywords: data.keywords || "",
        altText: data.altText || "", // <-- add this line
      })
    } catch (err: any) {
      setError(err.message || "Failed to generate description")
      console.error("Generation error:", err)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleAddImageUrl = () => {
    const url = newImageUrl.trim()
    if (!url) return
    if (formData.images.includes(url)) {
      setError("This image URL already exists")
      return
    }
    setFormData(prev => ({
      ...prev,
      images: [...prev.images, url],
      imageUrl: prev.images.length === 0 ? url : prev.imageUrl,
    }))
    setNewImageUrl("")
    setError("")
  }

  const handleRemoveImage = (index: number) => {
    setFormData(prev => {
      const newImages = prev.images.filter((_, i) => i !== index)
      return {
        ...prev,
        images: newImages,
        imageUrl: newImages.length > 0 ? newImages[0] : "",
      }
    })
  }

  const handleMoveImage = (fromIndex: number, toIndex: number) => {
    if (toIndex < 0 || toIndex >= formData.images.length) return
    setFormData(prev => {
      const newImages = [...prev.images]
      const [moved] = newImages.splice(fromIndex, 1)
      newImages.splice(toIndex, 0, moved)
      return {
        ...prev,
        images: newImages,
        imageUrl: newImages[0] || "",
      }
    })
  }

  const handleGenerateAltText = async () => {
    if (!formData.name.trim()) {
      setError("Please enter a product name first")
      return
    }
    setIsGenerating(true)
    setError("")
    try {
      const data = await api("/api/generate-description", {
          title: formData.name,
          type: "altText"
        })
      setFormData({ ...formData, altText: data.altText || "" })
    } catch (err: any) {
      setError(err.message || "Failed to generate alt text")
      console.error("Alt text generation error:", err)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (sizeVariants.some((variant) => (variant.modelUrl || "").trim() && !isProductModelUrl(variant.modelUrl || ""))) { setError("Each GLB link must be a public HTTPS URL, or left empty."); return }
    setError("")
    setIsSaving(true)

    // Validate size variants - ensure all have size and stock >= 0
    // For testers, price can be 0; for regular products, price must be > 0
    const validVariants = sizeVariants
      .filter((v) => v.size > 0 && (formData.isTester || v.price > 0) && (v.stock ?? 0) >= 0)
      .map((v) => {
        const rawSaleValue = Math.trunc(Number(v.saleValue ?? 0))
        const saleValue = Math.max(0, rawSaleValue)
        const onSale = Boolean(v.onSale) && saleValue > 0
        const saleType = v.saleType ?? "percent"
        const saleImageUrl = typeof v.saleImageUrl === "string" ? v.saleImageUrl.trim() : ""
        const images = Array.isArray(v.images)
          ? v.images.filter((img): img is string => typeof img === "string" && img.trim().length > 0)
          : []

        return {
          size: v.size,
          price: v.price,
          stock: v.stock ?? 0,
          onSale,
          saleType,
          saleValue: onSale ? saleValue : 0,
          saleImageUrl: onSale ? saleImageUrl : "",
          images,
          modelUrl: typeof v.modelUrl === "string" && isProductModelUrl(v.modelUrl) ? v.modelUrl.trim() : "",
        }
      })
    if (validVariants.length === 0) {
      setError("Please add at least one size variant with valid size, price, and stock")
      setIsSaving(false)
      return
    }

    if (!formData.name || !formData.brand) {
      setError("Please fill in all required fields")
      setIsSaving(false)
      return
    }

    // Use the first variant's price as the base price for backward compatibility
    const basePrice = validVariants[0].price
    const baseSize = formData.isTester ? formData.testerSize : validVariants[0].size
    
    // Ensure first variant has images - if not, use product images
    const productImages = formData.images.filter((img): img is string => typeof img === "string" && img.trim().length > 0)
    const baseVariantImages = (validVariants[0].images ?? []).filter((img): img is string => typeof img === "string" && img.trim().length > 0)
    const finalVariantImages = baseVariantImages.length > 0 ? baseVariantImages : productImages
    
    // Update first variant with images if it doesn't have them, and update size/stock/price for testers
    const updatedVariants = validVariants.map((variant, index) => {
      if (index === 0) {
        const updates: any = {}
        if (!variant.images || variant.images.length === 0) {
          updates.images = finalVariantImages
        }
        if (formData.isTester) {
          updates.size = formData.testerSize
          updates.stock = formData.testerQuantity
          updates.price = variant.price
        }
        return { ...variant, ...updates }
      }
      return variant
    })
    
    // Calculate total stock from all variants
    const totalStock = updatedVariants.reduce((sum, v) => sum + v.stock, 0)

    const parseCommaList = (value: string) =>
      value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)

    const {
      imageFiles: _imageFiles,
      topNotes,
      middleNotes,
      baseNotes,
      fragranceIngredients: fragranceIngredientsRaw,
      ...formFields
    } = formData

    // Convert stock number to inStock boolean for consistency
    const productData = {
      ...formFields,
      modelUrl: updatedVariants.find((variant) => variant.modelUrl)?.modelUrl || "",
      modelSize: updatedVariants.find((variant) => variant.modelUrl)?.size || baseSize,
      price: basePrice,
      size: baseSize,
      stock: totalStock,
      sizeVariants: updatedVariants,
      media: Object.fromEntries(updatedVariants.map(v => [String(v.size), Object.fromEntries(Object.entries(media[String(v.size)] || {}).filter(([, x]) => x && x.length))]).filter(([, m]) => Object.keys(m).length)),
      tone,
      inStock: totalStock > 0,
      imageUrl: finalVariantImages[0] || "",
      images: finalVariantImages,
      isTester: formData.isTester,
      testerQuantity: formData.isTester ? formData.testerQuantity : 0,
      testerSize: formData.isTester ? formData.testerSize : 0,
      fragranceLine: formData.fragranceLine.trim(),
      fragranceNotes: {
        top: parseCommaList(topNotes),
        middle: parseCommaList(middleNotes),
        base: parseCommaList(baseNotes),
      },
      fragranceIngredients: parseCommaList(fragranceIngredientsRaw),
    }


    const result = await onSave(productData)
    
    if (result.success) {
      onClose()
    } else {
      setError(result.error || "Failed to save product")
    }
    
    setIsSaving(false)
  }

  const handleSizeVariantChange = (index: number, field: keyof SizeVariant, value: any) => {
    setSizeVariants((prev) => {
      const updated = [...prev]
      updated[index] = { ...updated[index], [field]: value }
      return updated
    })
  }

  const handleVariantImageInputChange = (index: number, value: string) => {
    setVariantImageInputs((prev) => {
      const next = [...prev]
      next[index] = value
      return next
    })
  }

  const handleAddVariantImage = (index: number) => {
    const url = (variantImageInputs[index] || "").trim()
    if (!url) return

    setSizeVariants((prev) => {
      const next = [...prev]
      const currentImages = next[index].images ?? []
      if (currentImages.includes(url)) {
        return next
      }
      next[index] = {
        ...next[index],
        images: [...currentImages, url],
      }
      return next
    })

    setVariantImageInputs((prev) => {
      const next = [...prev]
      next[index] = ""
      return next
    })
  }

  const handleRemoveVariantImage = (variantIndex: number, imageIndex: number) => {
    setSizeVariants((prev) => {
      const next = [...prev]
      const currentImages = next[variantIndex].images ?? []
      next[variantIndex] = {
        ...next[variantIndex],
        images: currentImages.filter((_, idx) => idx !== imageIndex),
      }
      return next
    })
  }

  const handleMoveVariantImage = (variantIndex: number, fromIndex: number, toIndex: number) => {
    setSizeVariants((prev) => {
      const next = [...prev]
      const currentImages = [...(next[variantIndex].images ?? [])]
      if (toIndex < 0 || toIndex >= currentImages.length) return next

      const [moved] = currentImages.splice(fromIndex, 1)
      currentImages.splice(toIndex, 0, moved)

      next[variantIndex] = {
        ...next[variantIndex],
        images: currentImages,
      }
      return next
    })
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-2xl font-bold text-foreground">
            {mode === "add" ? "Add New Product" : "Edit Product"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground transition"
          >
            <X size={24} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Product Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Brand *
              </label>
              <input
                type="text"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Category *
              </label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option>Men</option>
                <option>Women</option>
                <option>Unisex</option>
              </select>
            </div>

            {/* Size Variants Section */}
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-semibold text-foreground">
                  Size Variants (ml), Prices (Rs.) & Stock *
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setSizeVariants([
                      ...sizeVariants,
                      { size: 0, price: 0, stock: 0, onSale: false, saleType: "percent", saleValue: 0, saleImageUrl: "", images: [], modelUrl: "" },
                    ])
                    setVariantImageInputs((prev) => [...prev, ""])
                  }}
                  className="flex items-center gap-1 px-3 py-1 bg-primary text-white rounded-lg text-sm font-medium hover:bg-primary/90 transition"
                >
                  <Plus size={16} />
                  Add Size
                </button>
              </div>
              <div className="space-y-3">
                {sizeVariants.map((variant, index) => (
                  <div key={index} className="flex items-center gap-3 p-3 bg-muted rounded-lg border border-border">
                    <div className="flex-1">
                      <label className="block text-xs text-muted-foreground mb-1">Size (ml)</label>
                      <input
                        type="number"
                        value={variant.size || ''}
                        onChange={(e) => {
                          const newVariants = [...sizeVariants]
                          newVariants[index].size = parseInt(e.target.value) || 0
                          setSizeVariants(newVariants)
                        }}
                        className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        min="1"
                        placeholder="e.g. 50"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs text-muted-foreground mb-1">Price (Rs.)</label>
                      <input
                        type="number"
                        value={variant.price || ''}
                        onChange={(e) => {
                          const newVariants = [...sizeVariants]
                          newVariants[index].price = parseFloat(e.target.value) || 0
                          setSizeVariants(newVariants)
                        }}
                        className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        min="0"
                        step="0.01"
                        placeholder="e.g. 2500"
                      />
                    </div>
                    <div className="flex-1">
                      <label className="block text-xs text-muted-foreground mb-1">Stock</label>
                      <input
                        type="number"
                        value={variant.stock || ''}
                        onChange={(e) => {
                          const newVariants = [...sizeVariants]
                          newVariants[index].stock = parseInt(e.target.value) || 0
                          setSizeVariants(newVariants)
                        }}
                        className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                        min="0"
                        placeholder="e.g. 10"
                      />
                    </div>
                    <div className="flex-[1.2]">
                      <label className="block text-xs text-muted-foreground mb-1">Sale</label>
                      <div className="flex items-center gap-2 mb-2">
                        <input
                          id={`sale-toggle-${index}`}
                          type="checkbox"
                          checked={Boolean(variant.onSale)}
                          onChange={(e) => handleSizeVariantChange(index, "onSale", e.target.checked)}
                          className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
                        />
                        <label htmlFor={`sale-toggle-${index}`} className="text-xs text-foreground">
                          On Sale
                        </label>
                      </div>
                      <div className="flex gap-2">
                        <select
                          value={variant.saleType ?? "percent"}
                          onChange={(e) => handleSizeVariantChange(index, "saleType", e.target.value)}
                          disabled={!variant.onSale}
                          className="w-24 px-2 py-2 bg-muted border border-border rounded-lg text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                        >
                          <option value="percent">Percent</option>
                          <option value="amount">Amount</option>
                        </select>
                        <input
                          type="number"
                          value={variant.saleValue ?? 0}
                          onChange={(e) => handleSizeVariantChange(index, "saleValue", parseInt(e.target.value, 10) || 0)}
                          placeholder="Value"
                          min="0"
                          step="1"
                          disabled={!variant.onSale}
                          className="flex-1 px-3 py-2 bg-muted border border-border rounded-lg text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                        />
                      </div>
                      <input
                        type="url"
                        value={variant.saleImageUrl ?? ""}
                        onChange={(e) => handleSizeVariantChange(index, "saleImageUrl", e.target.value)}
                        placeholder="Sale image URL (optional)"
                        disabled={!variant.onSale}
                        className="w-full px-3 py-2 bg-muted border border-border rounded-lg text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50"
                      />

                      <div className="mt-2 space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="url"
                            value={variantImageInputs[index] ?? ""}
                            onChange={(e) => handleVariantImageInputChange(index, e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault()
                                handleAddVariantImage(index)
                              }
                            }}
                            placeholder="Variant image URL"
                            className="flex-1 px-3 py-2 bg-muted border border-border rounded-lg text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddVariantImage(index)}
                            className="px-2 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition text-xs"
                          >
                            Add
                          </button>
                        </div>

                        {(variant.images?.length ?? 0) > 0 && (
                          <div className="grid grid-cols-3 gap-2">
                            {variant.images?.map((img, imgIndex) => (
                              <div key={`${img}-${imgIndex}`} className="relative rounded border border-border overflow-hidden bg-card">
                                <div className="aspect-square relative">
                                  <Image
                                    src={img}
                                    alt={`Variant ${variant.size}ml image ${imgIndex + 1}`}
                                    fill
                                    className="object-cover"
                                  />
                                </div>
                                <div className="absolute inset-x-0 bottom-0 bg-black/60 flex items-center justify-center gap-1 py-1">
                                  {imgIndex > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => handleMoveVariantImage(index, imgIndex, imgIndex - 1)}
                                      className="px-1 py-0.5 text-[10px] bg-muted text-foreground rounded"
                                    >
                                      ←
                                    </button>
                                  )}
                                  {imgIndex < (variant.images?.length ?? 0) - 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleMoveVariantImage(index, imgIndex, imgIndex + 1)}
                                      className="px-1 py-0.5 text-[10px] bg-muted text-foreground rounded"
                                    >
                                      →
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveVariantImage(index, imgIndex)}
                                    className="px-1 py-0.5 text-[10px] bg-red-600 text-white rounded"
                                  >
                                    X
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    {sizeVariants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const newVariants = sizeVariants.filter((_, i) => i !== index)
                          setSizeVariants(newVariants)
                          setVariantImageInputs((prev) => prev.filter((_, i) => i !== index))
                        }}
                        className="p-2 text-red-700 hover:text-red-700 hover:bg-red-500/20 rounded-lg transition mt-5"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Add multiple sizes with different prices and stock levels. The first size will be the default.
              </p>
            </div>

            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as "Active" | "Out of Stock" })}
                className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option>Active</option>
                <option>Out of Stock</option>
              </select>
            </div>

            {/* Website photos */}
            <div className="md:col-span-2 rounded-lg border border-border p-4">
              <p className="font-semibold text-foreground">Website photos</p>
              <p className="mb-4 text-sm text-muted-foreground">These appear on the shop first. Each size has its own, because the bottles look different.</p>
              <div className="space-y-6">
                {sizeVariants.filter(v => v.size > 0).map((v, i) => {
                  const key = String(v.size)
                  const set = (field: "scene" | "box" | "cutout") => (url: string) => setMedia(m => ({ ...m, [key]: { ...m[key], [field]: url } }))
                  return (
                    <div key={`${key}-${i}`}>
                      <p className="mb-2 text-sm font-semibold text-foreground">{v.size}ml</p>
                      <div className="grid grid-cols-3 gap-3">
                        <ImageUpload label="Main photo" hint="Bottle in the niche, 4:5" value={media[key]?.scene || ""} onChange={set("scene")} />
                        <ImageUpload label="With box" hint="Second photo, 4:5" value={media[key]?.box || ""} onChange={set("box")} />
                        <ImageUpload label="Cutout" hint="Bottle only, clear background" value={media[key]?.cutout || ""} onChange={set("cutout")} fit="contain" />
                      </div>
                    </div>
                  )
                })}
              </div>
              <label className="mt-5 block text-sm font-semibold text-foreground">Wall colour
                <select value={tone} onChange={e => setTone(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-muted px-4 py-2 font-normal"><option value="">Choose for me</option>{TONES.map(t => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}</select>
              </label>
            </div>

            {/* Multiple Images Section */}
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-semibold text-foreground">
                  Product Images
                </label>
                <span className="text-xs text-muted-foreground">
                  {formData.images.length} image{formData.images.length !== 1 ? 's' : ''} • First image is primary
                </span>
              </div>

              {/* Current Images Grid */}
              {formData.images.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 mb-4">
                  {formData.images.map((url, index) => (
                    <div
                      key={index}
                      className={`relative group rounded-lg overflow-hidden border-2 ${
                        index === 0 ? 'border-primary' : 'border-border'
                      } bg-muted`}
                    >
                      <div className="aspect-square relative">
                        <Image
                          src={url}
                          alt={`Product image ${index + 1}`}
                          fill
                          className="object-cover"
                        />
                      </div>
                      {index === 0 && (
                        <div className="absolute top-1 left-1 bg-primary text-white text-[10px] px-1.5 py-0.5 rounded font-semibold">
                          Primary
                        </div>
                      )}
                      {/* Overlay Controls */}
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => handleMoveImage(index, index - 1)}
                            className="p-1.5 bg-muted text-foreground rounded hover:bg-secondary transition text-xs"
                            title="Move left"
                          >
                            ←
                          </button>
                        )}
                        {index < formData.images.length - 1 && (
                          <button
                            type="button"
                            onClick={() => handleMoveImage(index, index + 1)}
                            className="p-1.5 bg-muted text-foreground rounded hover:bg-secondary transition text-xs"
                            title="Move right"
                          >
                            →
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(index)}
                          className="p-1.5 bg-red-600 text-white rounded hover:bg-red-700 transition"
                          title="Remove image"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add Image by URL */}
              <div className="flex gap-2 mb-3">
                <input
                  type="url"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddImageUrl() } }}
                  className="flex-1 px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary text-sm"
                  placeholder="Paste image URL and click Add..."
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition text-sm font-medium flex items-center gap-1"
                >
                  <Plus size={16} /> Add
                </button>
              </div>

              <UploadButton onUploaded={urls => setFormData(prev => ({ ...prev, images: [...prev.images, ...urls], imageUrl: prev.images[0] || urls[0] }))} />
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-semibold text-foreground">
                  Description
                </label>
                <button
                  type="button"
                  onClick={handleGenerateDescription}
                  disabled={isGenerating || !formData.name.trim()}
                  className={`flex items-center gap-2 px-3 py-1 rounded-lg text-sm font-medium transition ${
                    isGenerating || !formData.name.trim()
                      ? 'bg-secondary text-muted-foreground cursor-not-allowed opacity-50'
                      : 'bg-primary text-white hover:bg-primary/90'
                  }`}
                >
                  <Wand2 size={16} />
                  {isGenerating ? "Generating..." : "Generate with AI"}
                </button>
              </div>
              <RichTextEditor
                value={formData.description}
                onChange={(value) => setFormData({ ...formData, description: value })}
                placeholder="Write a detailed product description..."
                rows={6}
              />
            </div>

            <ProductModelField
              key={product?.id || "new-product"}
              variants={sizeVariants.map((variant) => ({ size: variant.size, modelUrl: variant.modelUrl || "" }))}
              productName={formData.name}
              disabled={isSaving}
              onChange={(index, modelUrl) => handleSizeVariantChange(index, "modelUrl", modelUrl)}
            />

            {/* Fragrance Story */}
            <div className="md:col-span-2">
              <h3 className="text-lg font-semibold text-foreground mb-2">Fragrance Story</h3>
              <p className="text-xs text-muted-foreground mb-4">
                Comma-separated. Used in the product scroll story.
              </p>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Fragrance Line
                  </label>
                  <input
                    type="text"
                    value={formData.fragranceLine}
                    onChange={(e) => setFormData({ ...formData, fragranceLine: e.target.value })}
                    className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="A short poetic line for the fragrance chapter"
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Top Notes
                    </label>
                    <input
                      type="text"
                      value={formData.topNotes}
                      onChange={(e) => setFormData({ ...formData, topNotes: e.target.value })}
                      className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="Bergamot, Black Pepper"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Middle Notes
                    </label>
                    <input
                      type="text"
                      value={formData.middleNotes}
                      onChange={(e) => setFormData({ ...formData, middleNotes: e.target.value })}
                      className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="Rose, Jasmine"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Base Notes
                    </label>
                    <input
                      type="text"
                      value={formData.baseNotes}
                      onChange={(e) => setFormData({ ...formData, baseNotes: e.target.value })}
                      className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="Oud, Amber, Musk"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Fragrance Ingredients
                  </label>
                  <input
                    type="text"
                    value={formData.fragranceIngredients}
                    onChange={(e) => setFormData({ ...formData, fragranceIngredients: e.target.value })}
                    className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Rose, Oud, Amber, Vanilla"
                  />
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-semibold text-foreground">
                  Alt Text (for image)
                </label>
                <button
                  type="button"
                  onClick={handleGenerateAltText}
                  disabled={isGenerating || !formData.name.trim()}
                  className={`flex items-center gap-2 px-3 py-1 rounded-lg text-sm font-medium transition ${
                    isGenerating || !formData.name.trim()
                      ? 'bg-secondary text-muted-foreground cursor-not-allowed opacity-50'
                      : 'bg-primary text-white hover:bg-primary/90'
                  }`}
                >
                  <Wand2 size={16} />
                  {isGenerating ? "Generating..." : "Generate with AI"}
                </button>
              </div>
              <input
                type="text"
                value={formData.altText}
                onChange={(e) => setFormData({ ...formData, altText: e.target.value })}
                className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="Describe the image for accessibility"
              />
            </div>

            {/* SEO & Meta Information */}
            <div className="md:col-span-2">
              <h3 className="text-lg font-semibold text-foreground mb-4">SEO & Meta Information</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Meta Title
                  </label>
                  <input
                    type="text"
                    value={formData.metaTitle}
                    onChange={(e) => setFormData({ ...formData, metaTitle: e.target.value })}
                    className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Leave empty to use product name"
                    maxLength={60}
                  />
                  <p className="text-xs text-muted-foreground mt-1">{formData.metaTitle.length}/60 characters</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Meta Description
                  </label>
                  <RichTextEditor
                    value={formData.metaDescription}
                    onChange={(value) => setFormData({ ...formData, metaDescription: value })}
                    placeholder="Brief description for search engines..."
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground mt-1">Recommended: 150-160 characters for best SEO results</p>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    Keywords
                  </label>
                  <input
                    type="text"
                    value={formData.keywords}
                    onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                    className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="perfume, fragrance, luxury, men"
                  />
                  <p className="text-xs text-muted-foreground mt-1">Comma-separated keywords</p>
                </div>
              </div>
            </div>

            {/* Open Graph Settings */}
            <div className="md:col-span-2">
              <h3 className="text-lg font-semibold text-foreground mb-4">Open Graph Settings</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    OG Title
                  </label>
                  <input
                    type="text"
                    value={formData.ogTitle}
                    onChange={(e) => setFormData({ ...formData, ogTitle: e.target.value })}
                    className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Title for social media sharing"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-foreground mb-2">
                    OG Description
                  </label>
                  <RichTextEditor
                    value={formData.ogDescription}
                    onChange={(value) => setFormData({ ...formData, ogDescription: value })}
                    placeholder="Description for social media sharing..."
                    rows={3}
                  />
                </div>
              </div>
            </div>

            {/* Featured Toggle */}
            <div className="md:col-span-2">
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg border border-border">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${formData.featured ? 'bg-yellow-500/20' : 'bg-secondary'}`}>
                    <Star 
                      size={20} 
                      className={formData.featured ? 'text-yellow-800 fill-yellow-400' : 'text-muted-foreground'} 
                    />
                  </div>
                  <div>
                    <p className="text-foreground font-semibold">Featured Product</p>
                    <p className="text-sm text-muted-foreground">
                      Display this product on the home page
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, featured: !formData.featured })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    formData.featured ? 'bg-primary' : 'bg-secondary'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      formData.featured ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Tester Product Toggle */}
            <div className="md:col-span-2">
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg border border-border">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg ${formData.isTester ? 'bg-amber-500/20' : 'bg-secondary'}`}>
                    <FlaskConical size={22} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-foreground font-semibold">Tester/Sample Product</p>
                    <p className="text-sm text-muted-foreground">
                      Mark this as a free fragrance sample/tester
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const newIsTester = !formData.isTester
                    setFormData({ ...formData, isTester: newIsTester })
                    // Update variant size when toggling tester mode
                    if (newIsTester) {
                      setSizeVariants((prev) => [
                        { ...prev[0], size: formData.testerSize },
                        ...prev.slice(1),
                      ])
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    formData.isTester ? 'bg-primary' : 'bg-secondary'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      formData.isTester ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Tester Configuration */}
              {formData.isTester && (
                <div className="md:col-span-2 mt-4 p-4 bg-muted rounded-lg border border-amber-500/30 space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Available Tester Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.testerQuantity}
                      onChange={(e) => {
                        const newQuantity = parseInt(e.target.value) || 0
                        setFormData({ ...formData, testerQuantity: newQuantity })
                        // Also update the first variant stock to keep them in sync
                        setSizeVariants((prev) => [
                          { ...prev[0], stock: newQuantity },
                          ...prev.slice(1),
                        ])
                      }}
                      className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="e.g. 100"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Number of tester samples available</p>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-foreground mb-2">
                      Tester Size (ml)
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={formData.testerSize}
                      onChange={(e) => {
                        const newSize = parseInt(e.target.value) || 5
                        setFormData({ ...formData, testerSize: newSize })
                        // Also update the first variant size to keep them in sync
                        setSizeVariants((prev) => [
                          { ...prev[0], size: newSize },
                          ...prev.slice(1),
                        ])
                      }}
                      className="w-full px-4 py-2 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                      placeholder="e.g. 5"
                    />
                    <p className="text-xs text-muted-foreground mt-1">Standard tester size (usually 5ml)</p>
                  </div>

                  <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded text-amber-800 text-sm">
                    Set the product price to 0 for completely free testers, or set a price if there's a cost
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 bg-muted text-foreground rounded-lg hover:bg-secondary transition"
              disabled={isSaving}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition disabled:opacity-50"
            >
              {isSaving ? "Saving..." : mode === "add" ? "Add Product" : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}


