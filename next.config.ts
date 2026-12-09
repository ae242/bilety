import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Czcionki do PDF z biletami muszą trafić do funkcji serwerowych na Vercelu.
  outputFileTracingIncludes: { "/api/**/*": ["./src/assets/fonts/**/*", "./src/assets/fandango-logo.png"] },
  async headers() {
    return [{ source: "/(.*)", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "X-Frame-Options", value: "DENY" },
    ] }];
  },
};

export default nextConfig;
