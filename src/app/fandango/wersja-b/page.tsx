import type { Metadata } from "next";
import FandangoPage from "@/components/fandango/FandangoPage";

export const revalidate = 300;

export const metadata: Metadata = {
  title: { absolute: "Fandango Polska – wersja B (podgląd)" },
  robots: { index: false, follow: false },
};

export default function Page() {
  return <FandangoPage variant="b" />;
}
