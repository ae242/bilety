import type { Metadata } from "next";
import FandangoPage from "@/components/fandango/FandangoPage";

export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: "Fandango Polska – koncerty, Festiwal Flamenco Miasto Krasnali, edukacja" },
  description: "Fandango Polska z Wrocławia: Festiwal Flamenco Miasto Krasnali, koncerty (Jesse Cook, Piotr Restecki), Hiszpańska Przygoda i Wieczory Flamenco. Kalendarz wydarzeń i bilety.",
  alternates: { canonical: "https://elfandango.pl/", types: { "application/rss+xml": [{ url: "https://elfandango.pl/rss.xml", title: "Fandango Polska – aktualności" }] } },
  openGraph: { type: "website", locale: "pl_PL", siteName: "Fandango Polska", url: "https://elfandango.pl/", title: "Fandango Polska – flamenco i koncerty we Wrocławiu", images: [{ url: "/img/jesse-cook-16x9.jpg", width: 1920, height: 1080 }] },
};

export default function Page() {
  return <FandangoPage variant="a" />;
}
