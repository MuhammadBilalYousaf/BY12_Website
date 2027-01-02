"use client"

import { useState } from "react"
import { Bookmark, Share2 } from "lucide-react"
import { useLikedBlogs } from "@/lib/hooks/use-liked-blogs"

export default function ArticleTools({ post }: { post: { id: string; title: string; imageUrl: string; category: string } }) {
  const { isLiked, toggleLike } = useLikedBlogs()
  const [copied, setCopied] = useState(false)
  const saved = isLiked(post.id)
  async function share() {
    try {
      if (navigator.share) return await navigator.share({ title: post.title, url: location.href })
      await navigator.clipboard.writeText(location.href); setCopied(true); setTimeout(() => setCopied(false), 2500)
    } catch {}
  }
  return (
    <div className="mt-12 flex flex-wrap gap-3 border-t border-line pt-6">
      <button type="button" className="btn btn-line" aria-pressed={saved} onClick={() => toggleLike(post)}><Bookmark size={18} strokeWidth={1.6} fill={saved ? "currentColor" : "none"} />{saved ? "Saved" : "Save article"}</button>
      <button type="button" className="btn btn-line" onClick={share}><Share2 size={18} strokeWidth={1.6} /><span aria-live="polite">{copied ? "Link copied" : "Share"}</span></button>
    </div>
  )
}
