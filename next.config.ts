import type { NextConfig } from "next";

// jedna domena (elfandango.pl): na podglądzie włączona, na produkcji po ustawieniu SINGLE_DOMAIN=1
const singleDomain = process.env.SINGLE_DOMAIN ?? (process.env.VERCEL_ENV === "preview" ? "1" : "0");

const nextConfig: NextConfig = {
  // Zdjęcia z CDN jsDelivr (src/lib/imageLoader.ts) – bez optymalizacji obrazów i transferu Vercela.
  images: { loader: "custom", loaderFile: "./src/lib/imageLoader.ts", deviceSizes: [640, 828, 1200, 1920], imageSizes: [384] },
  env: {
    NEXT_PUBLIC_IMG_REF: process.env.VERCEL_GIT_COMMIT_SHA ?? "",
    NEXT_PUBLIC_SINGLE_DOMAIN: singleDomain,
    // po połączeniu domen adresem strony jest elfandango.pl (zmienna w Vercelu trzyma jeszcze starą subdomenę)
    ...(singleDomain === "1" ? { NEXT_PUBLIC_SITE_URL: "https://elfandango.pl" } : {}),
  },
  // Czcionki do PDF z biletami muszą trafić do funkcji serwerowych na Vercelu.
  outputFileTracingIncludes: { "/api/**/*": ["./src/assets/fonts/**/*", "./src/assets/fandango-logo.png", "./src/assets/fandango-logo-black.png", "./src/assets/regulamin.pdf", "./src/assets/regulamin-elfandango.pdf"] },
  async rewrites() {
    return { beforeFiles: singleDomain === "1" ? [{ source: "/regulamin.pdf", destination: "/regulamin-elfandango.pdf" }] : [], afterFiles: [], fallback: [] };
  },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Strict-Transport-Security", value: "max-age=63072000" },
    ] }];
  },
};

export default nextConfig;
