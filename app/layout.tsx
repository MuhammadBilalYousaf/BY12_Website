import type React from "react"
import type { Metadata, Viewport } from "next"
import { Forum, Hanken_Grotesk } from "next/font/google"
import "./globals.css"
import { Toaster } from "@/components/ui/toaster"
import { OrganizationSchema, WebsiteSchema } from "@/components/seo-schemas"

const forum = Forum({ subsets: ["latin"], weight: "400", variable: "--font-forum", display: "swap" })
const hanken = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body", display: "swap" })

export const viewport: Viewport = { themeColor: "#123a2e", colorScheme: "light", width: "device-width", initialScale: 1 }

export const metadata: Metadata = {
  metadataBase: new URL("https://www.bilalyousaf12.store"),
  title: {
    default: "BY12 – Bilal Yousaf 12 | Official Website",
    template: "%s"
  },
  description: "Explore BY12 inspired perfumes for men and women in Pakistan. Compare scent profiles, sizes and prices, with Cash on Delivery across Pakistan.",
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/tab_icon.png", type: "image/png", sizes: "48x48" }, { url: "/brand/by12-icon-192.png", type: "image/png", sizes: "192x192" }],
    apple: "/apple-icon.png",
  },
  manifest: "/site.webmanifest",
  applicationName: "BY12",
  authors: [{ name: "Bilal Yousaf" }],
  creator: "Bilal Yousaf",
  publisher: "BY12",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.bilalyousaf12.store",
    siteName: "BY12",
    title: "BY12 – Bilal Yousaf 12 | Official Website",
    description: "Explore BY12 inspired perfumes for men and women in Pakistan. Compare scent profiles, bottle sizes and current prices.",
    images: [
      {
        url: "/brand/share-home.jpg",
        width: 1200,
        height: 630,
        alt: "BY12 – Bilal Yousaf 12 perfumes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "BY12 – Bilal Yousaf 12 | Official Website",
    description: "Explore BY12 inspired perfumes in Pakistan, with current bottle sizes, prices and available samples.",
    images: ["/brand/share-home.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: {
    // Add these when you have them
    // google: "your-google-verification-code",
    // yandex: "your-yandex-verification-code",
  },
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-PK" className={`${forum.variable} ${hanken.variable}`}>
      <head>
        <OrganizationSchema />
        <WebsiteSchema />
      </head>
      <body>
        <a href="#main-content" className="skip-link">Skip to main content</a>
        {children}
        <Toaster />
      </body>
    </html>
  )
}
