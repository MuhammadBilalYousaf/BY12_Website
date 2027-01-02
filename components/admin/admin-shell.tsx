"use client"

import { useEffect } from "react"
import { usePathname, useRouter } from "next/navigation"
import { AdminAuthProvider, useAdminAuth } from "@/lib/contexts/admin-auth-context"
import AdminSidebar from "@/components/admin/admin-sidebar"

function Shell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAdminAuth()
  const pathname = usePathname()
  const router = useRouter()
  const open = pathname === "/admin/sign-in"
  useEffect(() => { if (!loading && !user && !open) router.replace("/admin/sign-in") }, [user, loading, open, router])

  if (open) return <div className="admin">{children}</div>
  if (!user) return <div className="admin grid min-h-screen place-items-center text-muted-foreground"><p role="status">{loading ? "Opening the admin panel" : "Taking you to sign in"}</p></div>
  return (
    <div className="admin min-h-screen">
      <AdminSidebar />
      <main className="min-w-0 pt-14 lg:ml-64 lg:pt-0">{children}</main>
    </div>
  )
}

export const AdminShell = ({ children }: { children: React.ReactNode }) => <AdminAuthProvider><Shell>{children}</Shell></AdminAuthProvider>
