import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./globals.css";

import { abEnabled, themeInitScript } from "@/lib/theme";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Jesse Cook – bilety", template: "%s · bilety" },
  description: "Bilety na koncerty Jesse Cooka we Wrocławiu i w Warszawie, z wyborem miejsca na planie sali.",
  applicationName: "Jesse Cook w Polsce 2027",
  alternates: { types: { "application/rss+xml": [{ url: "/rss.xml", title: "Jesse Cook w Polsce – aktualności" }] } },
  formatDetection: { telephone: false },
};

export const viewport = { themeColor: "#0b0a09" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pl" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeInitScript(abEnabled()) }} /></head>
      <body>{children}</body>
    </html>
  );
}
