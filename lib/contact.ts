export const PHONE = "+92 311 5318776"
export const PHONE_LINK = "tel:+923115318776"
export const EMAIL = "info.bilalyousaf12@gmail.com"
export const ADDRESS = "DHA Phase 8, Eden City, Lahore"
export const whatsapp = (text = "") => `https://wa.me/923115318776${text ? `?text=${encodeURIComponent(text)}` : ""}`
