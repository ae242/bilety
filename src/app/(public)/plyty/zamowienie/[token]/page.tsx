import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { syncPayment } from "@/lib/orders";
import { shipTo, shopOrderByToken } from "@/lib/shop";
import { zl } from "@/lib/format";
import ShopPurchase from "@/components/ShopPurchase";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Zamówienie płyt", robots: { index: false, follow: false } };

export default async function ShopOrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let o = await shopOrderByToken(token);
  if (!o) notFound();
  // webhook mógł jeszcze nie dotrzeć – sprawdzamy płatność w bramce
  if (o.status === "pending" && o.provider && o.provider_payment_id) {
    try { await syncPayment(o.provider, o.provider_payment_id); o = (await shopOrderByToken(token))!; } catch (e) { console.error("Sklep: sprawdzenie płatności", e); }
  }
  const paid = o.status === "paid";
  return (
    <main className="wrap" style={{ maxWidth: 760 }}>
      {o.status === "pending" && <meta httpEquiv="refresh" content="5" />}
      {paid && <ShopPurchase orderRef={o.ref} paidAt={o.paid_at} total={o.total_grosze} shipping={o.shipping_grosze} items={o.items} />}
      <h1>Zamówienie płyt {o.ref}</h1>
      <div className={`msg${paid ? " ok" : ""}`} role="status">
        {paid ? (o.shipped_at ? `Wysłaliśmy paczkę${o.tracking_no ? ` – numer przesyłki ${o.tracking_no}` : ""}.` : "Płatność przyjęta. Potwierdzenie i paragon wysłaliśmy mailem. Paczkę nadamy w ciągu 3 dni roboczych.")
          : o.status === "pending" ? "Czekamy na potwierdzenie płatności – strona odświeży się sama."
          : "Płatność nie została zakończona. Zamówienie jest anulowane – możesz złożyć je ponownie."}
      </div>
      <ul className="cart">
        {o.items.map((i) => <li key={`${i.title}-${i.price_grosze}`}><div><b>{i.title}</b><br />{i.qty} × {zl(i.price_grosze)}</div><span className="p">{zl(i.qty * i.price_grosze)}</span></li>)}
        <li><div>{o.delivery === "paczkomat" ? "Dostawa – Paczkomat InPost" : "Dostawa kurierska"}</div><span className="p">{zl(o.shipping_grosze)}</span></li>
      </ul>
      <div className="total"><span>Razem</span><span className="big">{zl(o.total_grosze)}</span></div>
      <p><b>Dostawa:</b> {shipTo(o)}</p>
      {!paid && o.status !== "pending" && <p><Link className="btn" href="/plyty">Wróć do płyt</Link></p>}
    </main>
  );
}
