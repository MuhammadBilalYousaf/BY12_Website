/** Accepts 03001234567, +92 300 1234567, 92-300-1234567. Returns 03001234567 or null. */
export function normalizePkMobile(value: string): string | null {
  const digits = value.replace(/\D/g, "").replace(/^0092/, "92")
  const local = digits.startsWith("92") ? digits.slice(2) : digits.startsWith("0") ? digits.slice(1) : digits
  return /^3\d{9}$/.test(local) ? `0${local}` : null
}

/** 03001234567 becomes 923001234567, the form WhatsApp links need. Empty when it is not a mobile number. */
export const toWhatsApp = (value: string) => normalizePkMobile(value)?.replace(/^0/, "92") || ""
