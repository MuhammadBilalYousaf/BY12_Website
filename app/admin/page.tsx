"use client"

import { rupees } from "@/lib/world"
import { useAdminAuth } from "@/lib/contexts/admin-auth-context"
import { Package, ShoppingCart, Users, Banknote, TrendingUp, Clock } from "lucide-react"
import Link from "next/link"
import { useProducts } from "@/lib/hooks/use-products"
import { useOrders } from "@/lib/hooks/use-orders"
import { attributedCode, orderDate } from "@/lib/admin/order-filters"
import { useCustomers } from "@/lib/hooks/use-customers"

export default function AdminDashboard() {
  const { user } = useAdminAuth()
  const { products, loading: productsLoading } = useProducts()
  const { orders, loading: ordersLoading, getOrderStats } = useOrders()
  const { customers, loading: customersLoading } = useCustomers()

  const orderStats = getOrderStats()
  
  // Calculate monthly revenue from orders
  const monthlyRevenue = orders
    .filter(order => order.status === "Completed")
    .reduce((sum, order) => sum + order.total, 0)

  const stats = [
    { 
      name: "Total Products", 
      value: productsLoading ? "..." : products.length.toString(), 
      icon: Package, 
      color: "", 
      link: "/admin/products" 
    },
    { 
      name: "Pending Orders", 
      value: ordersLoading ? "..." : orderStats.pending.toString(), 
      icon: ShoppingCart, 
      color: "", 
      link: "/admin/orders" 
    },
    { 
      name: "Total Customers", 
      value: customersLoading ? "..." : customers.length.toString(), 
      icon: Users, 
      color: "", 
      link: "/admin/customers" 
    },
    { 
      name: "Monthly Revenue", 
      value: ordersLoading ? "..." : rupees(monthlyRevenue), 
      icon: Banknote, 
      color: "", 
      link: "/admin/dashboard" 
    },
  ]

  // Top coupon / influencer codes in the last 7 days
  const weekAgo = Date.now() - 7 * 864e5
  const codeStats = new Map<string, { orders: number; revenue: number }>()
  for (const o of orders) {
    const code = attributedCode(o); const d = orderDate(o)
    if (!code || !d || d.getTime() < weekAgo || o.status === "Cancelled") continue
    const r = codeStats.get(code) || { orders: 0, revenue: 0 }
    r.orders++; r.revenue += o.total || 0
    codeStats.set(code, r)
  }
  const topCodes = [...codeStats.entries()].sort((a, b) => b[1].orders - a[1].orders || b[1].revenue - a[1].revenue).slice(0, 5)

  // Get recent orders (last 3)
  const recentOrders = orders.slice(0, 3).map(order => ({
    id: order.orderId || order.id,
    customer: order.customerName || "Unknown",
    amount: rupees(order.total || 0),
    status: order.status,
  }))

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
            <p className="text-sm text-muted-foreground mt-1">Welcome back, {user?.name}!</p>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Clock size={16} />
            <span className="text-sm">{new Date().toLocaleDateString()}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6">
        {orderStats.receipts > 0 && (
          <Link href="/admin/orders" className="mb-6 flex items-center justify-between gap-4 rounded-lg bg-primary p-4 font-semibold text-white">
            {orderStats.receipts} payment {orderStats.receipts === 1 ? "receipt is" : "receipts are"} waiting for you to check<span className="underline">Open orders</span>
          </Link>
        )}
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat) => {
            const Icon = stat.icon
            return (
              <Link
                key={stat.name}
                href={stat.link}
                className={`bg-card ${stat.color} rounded-lg p-6 text-foreground hover:border-primary transition-colors cursor-pointer`}
              >
                <div className="flex items-center justify-between mb-4">
                  <Icon size={32} />
                  <span className="text-3xl font-bold">{stat.value}</span>
                </div>
                <p className="text-foreground">{stat.name}</p>
              </Link>
            )
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Orders */}
          <div className="bg-card rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-foreground">Recent Orders</h2>
              <Link href="/admin/orders" className="text-sm text-primary hover:text-primary">
                View All →
              </Link>
            </div>
            {ordersLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading orders...</div>
            ) : recentOrders.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No orders yet</div>
            ) : (
              <div className="space-y-3">
                {recentOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                    <div className="flex-1">
                      <p className="text-foreground font-semibold">{order.id}</p>
                      <p className="text-sm text-muted-foreground">{order.customer}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-foreground font-semibold">{order.amount}</p>
                      <span className={`text-xs px-2 py-1 rounded ${
                        order.status === "Completed" ? "bg-green-500/20 text-green-700" :
                        order.status === "Processing" ? "bg-blue-500/20 text-blue-700" :
                        "bg-yellow-500/20 text-yellow-800"
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Top codes this week */}
          <div className="bg-card rounded-lg p-6 lg:col-span-2 order-last">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-foreground">Top codes this week</h2>
              <Link href="/admin/coupon-report" className="text-sm text-primary hover:underline">Full report →</Link>
            </div>
            {ordersLoading ? <p className="text-muted-foreground text-sm">Loading...</p> : topCodes.length === 0 ? (
              <p className="text-muted-foreground text-sm">No coupon or influencer-link orders in the last 7 days.</p>
            ) : (
              <div className="space-y-2">
                {topCodes.map(([code, r], i) => (
                  <Link key={code} href={`/admin/orders?coupon=${encodeURIComponent(code)}`} className="flex items-center justify-between p-3 bg-muted hover:bg-secondary rounded-lg">
                    <span className="text-foreground font-semibold"><span className="text-muted-foreground mr-2">{i + 1}.</span>{code}</span>
                    <span className="text-sm text-foreground">{r.orders} {r.orders === 1 ? "order" : "orders"} · Rs. {r.revenue.toLocaleString()}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-card rounded-lg p-6">
            <h2 className="text-xl font-bold text-foreground mb-4">Quick Actions</h2>
            <div className="grid grid-cols-1 gap-3">
              <Link
                href="/admin/products"
                className="p-4 bg-muted hover:bg-secondary rounded-lg text-foreground transition"
              >
                <p className="font-semibold mb-1">Manage Products</p>
                <p className="text-sm text-muted-foreground">Add, edit, or remove products</p>
              </Link>
              <Link
                href="/admin/orders"
                className="p-4 bg-muted hover:bg-secondary rounded-lg text-foreground transition"
              >
                <p className="font-semibold mb-1">View Orders</p>
                <p className="text-sm text-muted-foreground">Process customer orders</p>
              </Link>
              <Link
                href="/admin/customers"
                className="p-4 bg-muted hover:bg-secondary rounded-lg text-foreground transition"
              >
                <p className="font-semibold mb-1">Customer Management</p>
                <p className="text-sm text-muted-foreground">View and manage customers</p>
              </Link>
            </div>
          </div>
        </div>

        {/* Performance Chart Placeholder */}
        <div className="mt-6 bg-card rounded-lg p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="text-green-700" size={24} />
            <h2 className="text-xl font-bold text-foreground">Sales Performance</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-muted-foreground text-sm mb-1">Pending</p>
              <p className="text-2xl font-bold text-yellow-800">{orderStats.pending}</p>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-muted-foreground text-sm mb-1">Processing</p>
              <p className="text-2xl font-bold text-blue-700">{orderStats.processing}</p>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-muted-foreground text-sm mb-1">Completed</p>
              <p className="text-2xl font-bold text-green-700">{orderStats.completed}</p>
            </div>
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-muted-foreground text-sm mb-1">Cancelled</p>
              <p className="text-2xl font-bold text-red-700">{orderStats.cancelled}</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
