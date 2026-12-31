import Link from "next/link";
import type { Metadata } from "next";
import FdShell from "@/components/fandango/FdShell";
import { donationStatus } from "@/lib/payments/mollie";

export const metadata: Metadata = { title: { absolute: "Darowizna – Fandango Polska" }, robots: { index: false, follow: true } };
export const dynamic = "force-dynamic";

export default async function Dziekujemy({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const id = (await searchParams).p;
  const status = id && /^tr_[A-Za-z0-9]{6,40}$/.test(id) ? await donationStatus(id) : null;
  const [title, text] =
    status === "paid" ? ["Dziękujemy!", "Twoja darowizna do nas dotarła. Dziękujemy, że jesteś z nami."]
    : status === "failed" || status === "expired" ? ["Płatność nieudana", "Wpłata nie została zrealizowana i nic nie pobraliśmy. Możesz spróbować jeszcze raz."]
    : ["Sprawdzamy płatność", "Nie mamy jeszcze potwierdzenia wpłaty. Jeśli pieniądze zeszły z konta, odśwież stronę za kilka minut."];
  return (
    <FdShell popup={false}>
      <section className="fd-sec">
        <div className="fd-wrap fd-doc">
          <h1 className="fd-h1">{title}</h1>
          <p className="fd-lead">{text}</p>
          <p className="fd-row"><Link className="fd-btn" href="/wesprzyj">Wróć do „Wesprzyj nas”</Link><Link className="fd-btn ghost" href="/">Strona główna</Link></p>
        </div>
      </section>
    </FdShell>
  );
}
