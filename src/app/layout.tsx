import type { Metadata } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import "./globals.css";

// next/font: pliki z naszej domeny, preload i zastępcza czcionka z dopasowanymi metrykami (bez skoku układu, CLS).
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });
const barlow = Barlow_Condensed({ subsets: ["latin", "latin-ext"], weight: ["500", "600", "700"], variable: "--font-barlow", display: "swap" });

import { abEnabled, themeInitScript } from "@/lib/theme";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Jesse Cook – bilety", template: "%s · bilety" },
  description: "Bilety na koncerty Jesse Cooka we Wrocławiu i w Warszawie, z wyborem miejsca na planie sali.",
  applicationName: "Jesse Cook w Polsce 2027",
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: "Jesse Cook w Polsce – aktualności" }] } },
  formatDetection: { telephone: false },
  // Potwierdzenie domeny dla Google Merchant Center – nie usuwać, inaczej Google cofnie weryfikację.
  verification: { google: "Q7PwWZIL7I9MZVXA09dmBVHqR0-9Oazs1ZURPBAUoA0" },
  // Ikony w rozmiarach wielokrotności 48 px – takie Google pokazuje przy wynikach wyszukiwania.
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "48x48", type: "image/x-icon" },
      { url: "/icon-48.png", sizes: "48x48", type: "image/png" },
      { url: "/icon-96.png", sizes: "96x96", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.ico",
    apple: { url: "/apple-icon.png", sizes: "180x180", type: "image/png" },
  },
};

export const viewport = { themeColor: "#0b0a09" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" className={`${inter.variable} ${barlow.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript(abEnabled()) }} />
        {/* Baner cookies jest w HTML od pierwszego renderu (bez późnego „wskoczenia” i złego LCP); gdy wybór jest zapisany, ukrywa go CSS. */}
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("consent-analytics"))document.documentElement.dataset.consent="1"}catch(e){}` }} />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" />
      </head>
      <body>{children}</body>
    </html>
  );
}
