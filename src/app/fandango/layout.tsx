import { Cormorant_Garamond } from "next/font/google";
import "./fandango.css";

const serif = Cormorant_Garamond({ subsets: ["latin", "latin-ext"], weight: ["500", "600"], style: ["italic"], variable: "--font-serif", display: "swap" });

export default function FandangoLayout({ children }: { children: React.ReactNode }) {
  return <div className={serif.variable} style={{ display: "contents" }}>{children}</div>;
}
