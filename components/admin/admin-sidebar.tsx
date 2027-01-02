"use client"

import { useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Activity, BadgePercent, BarChart3, ExternalLink, FileText, Inbox, LayoutDashboard, LogOut, Mail, Menu, MessageSquare, Package, Settings, ShoppingCart, Sparkles, Star, Tag, UserPlus, Users, X } from "lucide-react"
import { useAdminAuth } from "@/lib/contexts/admin-auth-context"

const GROUPS = [
  ["Sell", [["Overview", "/admin", LayoutDashboard], ["Orders", "/admin/orders", ShoppingCart], ["Perfumes", "/admin/products", Package], ["Testers", "/admin/testers", Sparkles], ["Sets and deals", "/admin/deals", BadgePercent]]],
  ["Promote", [["Coupons", "/admin/coupons", Tag], ["Coupon report", "/admin/coupon-report", BarChart3], ["Journal", "/admin/blogs", FileText], ["Subscribers", "/admin/subscribers", Mail]]],
  ["People", [["Messages", "/admin/messages", Inbox], ["Tester applications", "/admin/tester-applications", UserPlus], ["Reviews", "/admin/reviews", Star], ["Testimonials", "/admin/testimonials", MessageSquare], ["Customers", "/admin/customers", Users], ["Visitor activity", "/admin/customer-interactions", Activity]]],
] as const

export default function AdminSidebar() {
  const pathname = usePathname()
  const { user, signOut } = useAdminAuth()
  const [open, setOpen] = useState(false)
  const item = (name: string, href: string, Icon: typeof Tag) => {
    const active = href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`)
    return (
      <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded px-3 py-1.5 text-[15px] transition-colors ${active ? "bg-white font-semibold text-green" : "text-white/85 hover:bg-white/10 hover:text-white"}`}>
        <Icon size={18} />{name}
      </Link>
    )
  }
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card px-3 lg:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open admin menu" className="p-2"><Menu size={22} /></button><span className="font-semibold">BY12 admin</span>
      </div>
      {open && <div onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-ink/50 lg:hidden" />}
      <aside className={`on-green fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-green text-white transition-transform duration-200 lg:visible lg:translate-x-0 ${open ? "translate-x-0" : "invisible -translate-x-full"}`}>
        <div className="flex items-center justify-between px-5 pb-3 pt-4">
          <Link href="/admin" className="flex items-center gap-3"><Image src="/brand/by12-gold-mark.webp" alt="" width={329} height={480} unoptimized className="h-11 w-auto" /><span className="text-lg font-semibold">BY12 admin</span></Link>
          <button onClick={() => setOpen(false)} aria-label="Close admin menu" className="p-2 lg:hidden"><X size={20} /></button>
        </div>
        <nav aria-label="Admin" className="flex-1 space-y-3.5 overflow-y-auto px-3 pb-6">
          {GROUPS.map(([title, links]) => <div key={title}><p className="px-3 pb-1 text-sm text-gold-light">{title}</p>{links.map(([n, h, I]) => item(n, h, I))}</div>)}
          <div>{item("Settings", "/admin/settings", Settings)}
            <a href="/" target="_blank" className="flex items-center gap-3 rounded px-3 py-1.5 text-[15px] text-white/85 hover:bg-white/10"><ExternalLink size={18} />View the shop</a></div>
        </nav>
        <div className="flex items-center justify-between gap-3 border-t border-white/20 px-5 py-3 text-sm">
          <span className="min-w-0"><span className="block truncate font-semibold">{user?.name}</span><span className="block truncate text-white/75">{user?.email}</span></span>
          <button onClick={signOut} aria-label="Sign out" title="Sign out" className="p-2"><LogOut size={18} /></button>
        </div>
      </aside>
    </>
  )
}
