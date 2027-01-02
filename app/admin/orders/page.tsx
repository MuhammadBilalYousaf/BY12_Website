"use client"

import { rupees } from "@/lib/world"
import { useState, useMemo, useEffect } from "react"
import { Search, Eye, CheckCircle, XCircle, Clock, Package, AlertCircle, X, Tag, Download } from "lucide-react"
import { DATE_PRESETS, DatePreset, orderDate, orderCoupon, dateRange, inRange, downloadCsv, attributedCode } from "@/lib/admin/order-filters"
import { useOrders } from "@/lib/hooks/use-orders"
import { PAYMENT_STATUS_LABEL } from "@/lib/store-settings"
import OrderDetailsModal from "@/components/admin/order-details-modal"

export default function AdminOrders() {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("All Status")
  const [selectedId, setSelectedId] = useState("")
  const [paymentFilter, setPaymentFilter] = useState("all")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [couponFilter, setCouponFilter] = useState("all")
  const [datePreset, setDatePreset] = useState<DatePreset>("all")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const { orders, loading, getOrderStats, updateOrderStatus, reviewPayment } = useOrders()

  // Allow deep links from the coupon report: /admin/orders?coupon=ALI10
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("coupon")
    if (c) setCouponFilter(c.toUpperCase())
  }, [])

  const orderStats = getOrderStats()

  const couponCodes = useMemo(
    () => Array.from(new Set(orders.map(attributedCode).filter(Boolean) as string[])).sort(),
    [orders]
  )

  // Filter orders
  const range = dateRange(datePreset, dateFrom, dateTo)
  const q = searchQuery.toLowerCase()
  const filteredOrders = orders.filter((order) => {
    const code = attributedCode(order)
    const matchesSearch =
      order.orderId?.toLowerCase().includes(q) ||
      order.customerName?.toLowerCase().includes(q) ||
      order.customerEmail?.toLowerCase().includes(q) ||
      (order.customerPhone || "").replace(/\D/g, "").includes(q.replace(/\D/g, "") || "none") ||
      (code || "").toLowerCase().includes(q)
    const matchesStatus = statusFilter === "All Status" || order.status === statusFilter
    const matchesCoupon =
      couponFilter === "all" ||
      (couponFilter === "with" && !!code) ||
      (couponFilter === "none" && !code) ||
      code === couponFilter
    const matchesPayment = paymentFilter === "all" || (order.paymentStatus || "cod") === paymentFilter
    return matchesSearch && matchesPayment && matchesStatus && matchesCoupon && inRange(orderDate(order), range)
  })

  const filteredActive = filteredOrders.filter(o => o.status !== "Cancelled")
  const filteredRevenue = filteredActive.reduce((s, o) => s + (o.total || 0), 0)
  const filteredDiscount = filteredActive.reduce((s, o) => s + (o.discount || 0), 0)
  const filteredWithCoupon = filteredOrders.filter(o => orderCoupon(o)).length
  const filtersOn = couponFilter !== "all" || datePreset !== "all" || statusFilter !== "All Status" || paymentFilter !== "all" || !!searchQuery

  const resetFilters = () => {
    setSearchQuery(""); setPaymentFilter("all"); setStatusFilter("All Status"); setCouponFilter("all"); setDatePreset("all"); setDateFrom(""); setDateTo("")
  }

  const exportCsv = () => {
    downloadCsv(`by12-orders-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["Order ID", "Date", "Customer", "Email", "Phone", "City", "Items", "Subtotal", "Discount", "Shipping", "Total", "Coupon", "Referral link code", "Status", "Payment", "Payment status"],
      ...filteredOrders.map(o => [
        o.orderId, orderDate(o)?.toLocaleString() || "", o.customerName, o.customerEmail, o.customerPhone || "",
        o.shippingAddress?.city || "", o.items?.reduce((n: number, i: any) => n + (i.quantity || 1), 0) || 0,
        o.subtotal || 0, o.discount || 0, o.shipping || 0, o.total || 0,
        orderCoupon(o) || "", o.referralCode || "", o.status, o.paymentMethod || "", PAYMENT_STATUS_LABEL[o.paymentStatus || "cod"],
      ]),
    ])
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Completed": return "bg-green-500/20 text-green-700"
      case "Shipped": return "bg-primary/10 text-primary"
      case "Processing": return "bg-blue-500/20 text-blue-700"
      case "Pending": return "bg-yellow-500/20 text-yellow-800"
      case "Cancelled": return "bg-red-500/20 text-red-700"
      default: return "bg-secondary text-muted-foreground"
    }
  }

  const handleViewOrder = (order: any) => {
    setSelectedId(order.id)
    setIsModalOpen(true)
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-primary border-t-transparent"></div>
          <p className="mt-4 text-foreground font-semibold">Loading orders...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <header className="bg-card border-b border-border px-4 sm:px-6 py-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">Orders</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'} total
            {', '}
            {rupees(orderStats.totalRevenue)} revenue
          </p>
        </div>
      </header>

      <main className="p-4 sm:p-6">
        {orderStats.receipts > 0 && paymentFilter !== "submitted" && (
          <button onClick={() => { resetFilters(); setPaymentFilter("submitted") }} className="mb-5 flex w-full items-center justify-between gap-4 rounded-lg bg-primary p-4 text-left text-white">
            <span className="font-semibold">{orderStats.receipts} payment {orderStats.receipts === 1 ? "receipt is" : "receipts are"} waiting for you to check</span><span className="whitespace-nowrap underline">Show</span>
          </button>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
          <div className="bg-card rounded-lg p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-1.5 sm:p-2 bg-yellow-500/20 rounded-lg">
                <Clock className="text-yellow-800" size={20} />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{orderStats.pending}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Pending</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-lg p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-1.5 sm:p-2 bg-blue-500/20 rounded-lg">
                <Package className="text-blue-700" size={20} />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{orderStats.processing}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Processing</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-lg p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-1.5 sm:p-2 bg-green-500/20 rounded-lg">
                <CheckCircle className="text-green-700" size={20} />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{orderStats.completed}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Completed</p>
              </div>
            </div>
          </div>
          <div className="bg-card rounded-lg p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="p-1.5 sm:p-2 bg-red-500/20 rounded-lg">
                <XCircle className="text-red-700" size={20} />
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-bold text-foreground">{orderStats.cancelled}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Cancelled</p>
              </div>
            </div>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-card rounded-lg p-4 mb-4 sm:mb-6">
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
              <input
                type="text"
                placeholder="Search orders..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 text-sm sm:text-base bg-muted border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 text-sm sm:text-base bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option>All Status</option>
              <option>Pending</option>
              <option>Processing</option>
              <option>Shipped</option>
              <option>Completed</option>
              <option>Cancelled</option>
            </select>
            <select value={paymentFilter} onChange={e => setPaymentFilter(e.target.value)} aria-label="Filter by payment" className="px-4 py-2 text-sm sm:text-base bg-muted border border-border rounded-lg text-foreground">
              <option value="all">All payments</option>
              {Object.entries(PAYMENT_STATUS_LABEL).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </select>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={couponFilter}
                onChange={(e) => setCouponFilter(e.target.value)}
                className="px-4 py-2 text-sm sm:text-base bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                aria-label="Filter by coupon"
              >
                <option value="all">All orders (any coupon)</option>
                <option value="with">Only coupon / influencer orders</option>
                <option value="none">Only orders without a code</option>
                {couponCodes.map(c => <option key={c} value={c}>Code: {c}</option>)}
              </select>
              <select
                value={datePreset}
                onChange={(e) => setDatePreset(e.target.value as DatePreset)}
                className="px-4 py-2 text-sm sm:text-base bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                aria-label="Filter by date"
              >
                {DATE_PRESETS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>
            {datePreset === "custom" && (
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-muted-foreground">From
                  <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="mt-1 w-full px-3 py-2 bg-muted border border-border rounded-lg text-foreground" />
                </label>
                <label className="text-xs text-muted-foreground">To
                  <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="mt-1 w-full px-3 py-2 bg-muted border border-border rounded-lg text-foreground" />
                </label>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs sm:text-sm text-foreground">
                <span className="text-foreground font-semibold">{filteredOrders.length}</span> orders
                {' • '}<span className="text-foreground font-semibold">{filteredWithCoupon}</span> with coupon
                {' • '}Rs. <span className="text-foreground font-semibold">{filteredRevenue.toLocaleString()}</span> revenue (excl. cancelled)
                {' • '}Rs. <span className="text-foreground font-semibold">{filteredDiscount.toLocaleString()}</span> discount given
              </p>
              <div className="flex gap-2">
                {filtersOn && (
                  <button onClick={resetFilters} className="flex items-center gap-1 px-3 py-2 text-sm text-foreground bg-muted hover:bg-secondary rounded-lg">
                    <X size={14} /> Clear filters
                  </button>
                )}
                <button onClick={exportCsv} disabled={!filteredOrders.length} className="flex items-center gap-1 px-3 py-2 text-sm text-white bg-primary hover:bg-primary/90 disabled:opacity-40 rounded-lg">
                  <Download size={14} /> Export CSV
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Orders - Mobile Cards / Desktop Table */}
        {filteredOrders.length === 0 ? (
          <div className="bg-card rounded-lg p-8 sm:p-12 text-center">
            <AlertCircle size={48} className="text-muted-foreground mx-auto mb-4" />
            <p className="text-muted-foreground text-base sm:text-lg mb-2">No orders found</p>
            <p className="text-sm text-muted-foreground">Orders will appear here once customers place them</p>
          </div>
        ) : (
          <>
            {/* Mobile Card View */}
            <div className="block lg:hidden space-y-4">
              {filteredOrders.map((order) => (
                <div key={order.id} className="bg-card rounded-lg p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="text-foreground font-semibold text-sm">{order.orderId}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {order.createdAt?.toDate?.()?.toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`px-2 py-1 text-xs font-semibold rounded ${getStatusColor(order.status)}`}>
                      {order.status}
                    </span>
                  </div>

                  <div className="space-y-2 mb-3 pb-3 border-b border-border">
                    <p className="text-foreground text-sm font-medium">{order.customerName}</p>
                    <p className="text-xs text-muted-foreground">{order.customerEmail}</p>
                    {orderCoupon(order) && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded bg-amber-500/20 text-amber-800">
                        <Tag size={12} /> {orderCoupon(order)}{order.discount ? ` · -Rs. ${order.discount}` : ""}
                      </span>
                    )}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">{order.items?.length || 0} items, {PAYMENT_STATUS_LABEL[order.paymentStatus || "cod"]}</span>
                      <span className="text-foreground font-semibold">{rupees(order.total || 0)}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => handleViewOrder(order)}
                    className="w-full flex items-center justify-center gap-2 p-2 text-blue-700 bg-blue-500/10 hover:bg-blue-500/20 rounded transition"
                  >
                    <Eye size={16} />
                    <span className="text-sm">View Details</span>
                  </button>
                </div>
              ))}
            </div>

            {/* Desktop Table View */}
            <div className="hidden lg:block bg-card rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-muted">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">Order ID</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">Customer</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">Date</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">Items</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">Total</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">Coupon</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">Status</th>
                      <th className="px-6 py-3 text-left text-xs font-semibold text-foreground uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-secondary transition">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-foreground font-semibold text-sm">{order.orderId}</p>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-foreground font-medium">{order.customerName || "Unknown"}</p>
                          <p className="text-sm text-muted-foreground">{order.customerEmail}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-foreground text-sm">
                            {order.createdAt?.toDate?.()?.toLocaleDateString()}
                          </p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-foreground">{order.items?.length || 0}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <p className="text-foreground font-semibold">{rupees(order.total || 0)}</p>
                          <p className="text-xs text-muted-foreground">{PAYMENT_STATUS_LABEL[order.paymentStatus || "cod"]}</p>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {orderCoupon(order) ? (
                            <button onClick={() => setCouponFilter(orderCoupon(order)!)} title="Show all orders with this coupon"
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded bg-amber-500/20 text-amber-800 hover:bg-amber-500/30">
                              <Tag size={12} /> {orderCoupon(order)}
                            </button>
                          ) : order.referralCode ? (
                            <button onClick={() => setCouponFilter(String(order.referralCode).toUpperCase())} title="Came from this influencer link (no discount)"
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs rounded bg-secondary text-foreground hover:bg-secondary">
                              via {String(order.referralCode).toUpperCase()}
                            </button>
                          ) : <span className="text-muted-foreground text-sm">—</span>}
                          {!!order.discount && <p className="text-xs text-muted-foreground mt-1">-Rs. {order.discount}</p>}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs font-semibold rounded ${getStatusColor(order.status)}`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button 
                            onClick={() => handleViewOrder(order)}
                            className="p-2 text-blue-700 hover:bg-blue-500/10 rounded transition" 
                            title="View Details"
                          >
                            <Eye size={18} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Order Details Modal */}
      <OrderDetailsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        order={orders.find(o => o.id === selectedId) || null}
        onUpdateStatus={updateOrderStatus}
        onReviewPayment={reviewPayment}
      />
    </div>
  )
}