import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Jesse Cook w Polsce 2027 – bilety",
    short_name: "Jesse Cook 2027",
    description: "Oficjalna sprzedaż biletów: Wrocław NFM 28.11.2027, Warszawa Filharmonia Narodowa 1.12.2027.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0a09",
    theme_color: "#0b0a09",
    lang: "pl",
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
