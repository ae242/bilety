import Link from "next/link";
import { notFound } from "next/navigation";
import { adminEvents, ALLOC_STATUS, allocationSeats, getAllocation, KIND } from "@/lib/admin/data";
import { emailConfigured } from "@/lib/email";
import { zl } from "@/lib/format";
import { bankAccount, groupAmount } from "@/lib/group";
import { formatAccount } from "@/lib/bank";
import AdminSeatMap from "@/components/admin/AdminSeatMap";
import GaAllocation from "@/components/admin/GaAllocation";
import { eventStats } from "@/lib/admin/data";
import AllocationEditor from "@/components/admin/AllocationEditor";
import DeleteButton from "@/components/admin/DeleteButton";
import { currentAdmin } from "@/lib/admin/auth";

export const metadata = { title: "Przydział miejsc" };

export default async function AllocationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await getAllocation(id);
  if (!a) notFound();
  const [events, seats, me] = await Promise.all([adminEvents(), allocationSeats(id), currentAdmin()]);
  const ev = events.find((e) => e.id === a.event_id)!;
  const byCat = new Map<string, { name: string; n: number; sold: number; value: number }>();
  for (const s of seats) {
    const c = byCat.get(s.cat.code) ?? { name: s.cat.name, n: 0, sold: 0, value: 0 };
    c.n++; c.value += s.cat.price_grosze; if (s.ext_sold) c.sold++;
    byCat.set(s.cat.code, c);
  }
  const value = seats.reduce((t, s) => t + s.cat.price_grosze, 0);
  const after = Math.round(value * (100 - Number(a.discount_pct)) / 100);
  const due = a.kind === "group" ? await groupAmount(a, seats) : null;
  const account = a.kind === "group" ? await bankAccount() : null;
  return (
    <>
      <div className="adm-head">
        <div>
          <p><Link href={`/admin/${KIND[a.kind].path}`}>← {KIND[a.kind].list}</Link></p>
          <h1>{a.name}</h1>
          <p>{KIND[a.kind].one} · {ev.title}, {new Date(ev.starts_at).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" })} · <span className={`badge b-${a.status}`}>{ALLOC_STATUS[a.kind][a.status]}</span></p>
        </div>
        <div className="row-actions">
          {seats.length > 0 && <a className="btn sm ghost" href={`/api/admin/allocations/${a.id}/csv`}>Lista miejsc CSV</a>}
          {me?.role === "admin" && !a.order_id && !a.ext_sold && <DeleteButton url={`/api/admin/allocations/${a.id}/delete`} what={a.name} redirectTo={`/admin/${KIND[a.kind].path}`} warning={seats.length ? `${seats.length} miejsc wróci do sprzedaży online.` : undefined} />}
        </div>
      </div>

      <div className="stats">
        <div className="stat"><b>{seats.length}</b><span>miejsc w przydziale</span></div>
        {a.kind === "partner" && <><div className="stat"><b>{a.ext_sold}</b><span>sprzedane przez bileterię</span></div><div className="stat"><b>{seats.length - a.ext_sold}</b><span>niesprzedane</span></div></>}
        <div className="stat"><b>{zl(value)}</b><span>wartość wg cennika</span></div>
        {a.kind === "group" && Number(a.discount_pct) > 0 && <div className="stat"><b>{zl(after)}</b><span>po rabacie {Number(a.discount_pct)}%</span></div>}
        {due && seats.length > 0 && <div className="stat"><b>{zl(due.total)}</b><span>do zapłaty{due.shipping ? ` (w tym ${due.fee ? `opłata kolekcjonerska ${zl(due.fee)} i ` : ""}dostawa ${zl(due.shipping)})` : ""}</span></div>}
        {[...byCat.values()].map((c) => <div className="stat" key={c.name}><b>{c.n}</b><span>{c.name}{a.kind === "partner" ? ` · sprzedane ${c.sold}` : ""}</span></div>)}
      </div>

      {ev.venue.layout.generalAdmission
        ? <GaAllocation id={a.id} kind={a.kind} status={a.status} count={seats.length} sold={a.ext_sold} free={(await eventStats(ev.id)).available} isAdmin={me?.role === "admin"} />
        : <AdminSeatMap eventId={ev.id} levels={ev.venue.layout.levels} seatRadius={ev.venue.layout.seatRadius}
            categories={ev.categories} allocation={{ id: a.id, kind: a.kind, status: a.status }} />}

      <section className="card" style={{ marginTop: 20 }}>
        <AllocationEditor a={{ ...a, discount_pct: Number(a.discount_pct) }} seatCount={seats.length} emailReady={emailConfigured()} due={due?.total ?? 0} account={account ? formatAccount(account) : null} />
      </section>
    </>
  );
}
