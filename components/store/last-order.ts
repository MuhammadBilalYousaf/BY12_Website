import type { publicOrder } from "@/lib/server/orders"

export type StoreOrder = ReturnType<typeof publicOrder>
export interface LastOrder { order: StoreOrder; contact: string }
const KEY = "by12_last_order"

export function saveLastOrder(value: LastOrder) { try { localStorage.setItem(KEY, JSON.stringify(value)); localStorage.removeItem("last_order") } catch {} }
export function readLastOrder(): LastOrder | null { try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); return v?.order?.orderId ? v : null } catch { return null } }
