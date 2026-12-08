import type { Metadata } from "next";
import "@fontsource-variable/inter";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./globals.css";
import Link from "next/link";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "Jesse Cook – bilety", template: "%s · bilety" },
  description: "Bilety na koncerty Jesse Cooka we Wrocławiu i w Warszawie, z wyborem miejsca na planie sali.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const org = process.env.ORGANIZER_NAME ?? "[NAZWA ORGANIZATORA]";
  return (
    <html lang="pl">
      <body>
        <header className="top"><Link href="/">Jesse Cook · bilety</Link></header>
        {children}
        <footer>
          <span>Organizator: {org}</span>
          <Link href="/regulamin">Regulamin sprzedaży</Link>
          <Link href="/polityka-prywatnosci">Polityka prywatności</Link>
        </footer>
      </body>
    </html>
  );
}
