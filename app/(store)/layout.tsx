import Header from "@/components/store/header"
import Footer from "@/components/store/footer"
import BagDrawer from "@/components/store/bag-drawer"
import { ArchDefs } from "@/components/store/arch"
import MotionRestore from "@/components/store/motion-restore"
import VisitorTracker from "@/components/visitor-tracker"
import ReferralCapture from "@/components/referral-capture"
import FormAutoTracker from "@/components/form-auto-tracker"
import GoogleAnalytics from "@/components/google-analytics"
import { AuthProvider, CartProvider, WishlistProvider } from "@/lib/contexts"
import { getPublicSettings } from "@/lib/server/settings"
import { rupees } from "@/lib/world"

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const settings = await getPublicSettings()
  const notice = `Free delivery over ${rupees(settings.freeShippingOver)}${settings.codEnabled ? ". Cash on delivery." : " across Pakistan."}`
  return (
    <AuthProvider>
      <CartProvider>
        <WishlistProvider>
          <ArchDefs />
          <MotionRestore />
          <VisitorTracker />
          <ReferralCapture />
          <FormAutoTracker />
          <GoogleAnalytics />
          <Header notice={notice} />
          <main id="main-content" tabIndex={-1} className="min-h-[60vh] outline-none">{children}</main>
          <Footer />
          <BagDrawer freeOver={settings.freeShippingOver} />
        </WishlistProvider>
      </CartProvider>
    </AuthProvider>
  )
}
