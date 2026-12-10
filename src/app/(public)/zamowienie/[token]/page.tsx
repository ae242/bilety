import { googleWalletConfigured } from "@/lib/wallet/google";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OrderStatus from "@/components/OrderStatus";
import { getOrderByToken } from "@/lib/data";
import { dateLong, time } from "@/lib/format";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Twoje zamówienie", robots: { index: false, follow: false } };

export default async function OrderPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const o = await getOrderByToken(token);
  if (!o) notFound();
  return (
    <main className="wrap" style={{ maxWidth: 760 }}>
      <h1>Zamówienie {o.id.slice(0, 8).toUpperCase()}</h1>
      <p className="muted">{o.event.title} · {dateLong(o.event.starts_at)}, {time(o.event.starts_at)} · {o.event.venue.name}</p>
      <OrderStatus token={token} initial={o.status} email={o.email} orderRef={o.id.slice(0, 8).toUpperCase()} eventTitle={o.event.title} googleWallet={googleWalletConfigured()} />
    </main>
  );
}
