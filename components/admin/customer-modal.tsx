"use client"

import { X, Mail, Phone, Calendar, ShoppingBag } from "lucide-react"
import { Customer } from "@/lib/hooks/use-customers"

interface CustomerModalProps {
  isOpen: boolean
  onClose: () => void
  customer: Customer | null
}

export default function CustomerModal({ isOpen, onClose, customer }: CustomerModalProps) {
  if (!isOpen || !customer) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <h2 className="text-2xl font-bold text-foreground">Customer Details</h2>
          <button
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground transition"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Customer Info */}
          <div className="bg-muted rounded-lg p-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white text-2xl font-bold">
                {customer.name?.charAt(0).toUpperCase() || customer.email?.charAt(0).toUpperCase() || "?"}
              </div>
              <div>
                <h3 className="text-xl font-bold text-foreground">{customer.name || "N/A"}</h3>
                <p className="text-sm text-muted-foreground">Customer ID: {customer.id}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-secondary rounded-lg">
                  <Mail className="text-primary" size={20} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="text-foreground">{customer.email}</p>
                </div>
              </div>

              {customer.phone && (
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-secondary rounded-lg">
                    <Phone className="text-primary" size={20} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Phone</p>
                    <p className="text-foreground">{customer.phone}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <div className="p-2 bg-secondary rounded-lg">
                  <Calendar className="text-primary" size={20} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Joined</p>
                  <p className="text-foreground">
                    {customer.createdAt?.toDate?.()?.toLocaleDateString() || "N/A"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="p-2 bg-secondary rounded-lg">
                  <ShoppingBag className="text-primary" size={20} />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Role</p>
                  <p className="text-foreground capitalize">{customer.role || "Customer"}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Additional Info */}
          <div className="bg-muted rounded-lg p-6">
            <h4 className="text-lg font-semibold text-foreground mb-4">Account Information</h4>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Account Status</span>
                <span className="text-green-700 font-semibold">Active</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Orders</span>
                <span className="text-foreground font-semibold">0</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Spent</span>
                <span className="text-foreground font-semibold">Rs. 0.00</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2 bg-muted text-foreground rounded-lg hover:bg-secondary transition"
            >
              Close
            </button>
            <button className="px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition">
              Send Email
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}