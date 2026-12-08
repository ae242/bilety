import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "Panel", template: "%s · Panel biletów" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return children;
}
