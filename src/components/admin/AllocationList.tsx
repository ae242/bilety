import Link from "next/link";
import { adminEvents, ALLOC_STATUS, KIND, listAllocations, type Kind } from "@/lib/admin/data";
import { zl } from "@/lib/format";
import NewAllocation from "./NewAllocation";
import BankAccount from "./BankAccount";
import { bankAccount, DONATION_KEY } from "@/lib/group";
import { formatAccount } from "@/lib/bank";
import DeleteButton from "./DeleteButton";
import { currentAdmin } from "@/lib/admin/auth";

const d = (s: string | null) => (s ? new Date(s).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
const INTRO: Record<Kind, string> = {
  group: "Wstępna rezerwacja blokuje miejsca do wskazanej daty (potem wracają do sprzedaży). Po potwierdzeniu system wystawia bilety z kodami QR – z rabatem albo jako zaproszenia (rabat 100%).",
  partner: "Miejsca przekazane innym bileteriom znikają ze sprzedaży online. Oznaczaj miejsca sprzedane przez partnera, a niesprzedane zwracaj do sprzedaży. Bileteria drukuje własne bilety – listę miejsc pobierzesz w CSV.",
  blocked: "Miejsca wyłączone ze sprzedaży (technika, realizacja, goście organizatora). Zdjęcie blokady zwraca je do sprzedaży online.",
};

export default async function AllocationList({ kind }: { kind: Kind }) {
  const [rows, events, me] = await Promise.all([listAllocations(kind), adminEvents(), currentAdmin()]);
  const isAdmin = me?.role === "admin";
  const account = kind === "group" ? await bankAccount() : null;
  const donation = kind === "group" ? await bankAccount(DONATION_KEY) : null;
  const evs = events.map((e) => ({ id: e.id, label: `${e.title} – ${new Date(e.starts_at).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" })}` }));
  return (
    <>
      <div className="adm-head"><div><h1>{KIND[kind].list}</h1><p style={{ maxWidth: 760 }}>{INTRO[kind]}</p></div><NewAllocation kind={kind} events={evs} /></div>
      {kind === "group" && <BankAccount value={account ? formatAccount(account) : ""} canEdit={isAdmin} />}
      {kind === "group" && <BankAccount target="donation" value={donation ? formatAccount(donation) : ""} canEdit={isAdmin} />}
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr>
            <th>{kind === "partner" ? "Bileteria" : kind === "group" ? "Grupa" : "Powód"}</th><th>Koncert</th><th className="r">Miejsc</th>
            {kind === "partner" && <><th className="r">Sprzedane</th><th className="r">Zostało</th><th className="r">Zgłoszony przychód</th></>}
            {kind === "group" && <><th className="r">Wartość</th><th>Ważna do</th><th>Płatność</th></>}
            <th>Status</th><th><span className="sr">Akcje</span></th>
          </tr></thead>
          <tbody>
            {rows.map((a) => (
              <tr key={a.id}>
                <td><Link href={`/admin/przydzial/${a.id}`}>{a.name}</Link>{kind === "group" && a.delivery !== "email" && <span className="badge" style={{ marginLeft: 6 }}>kolekcjonerskie</span>}{(a.organization || a.contact_name) && <span className="sub">{[a.organization, a.contact_name].filter(Boolean).join(" · ")}</span>}</td>
                <td>{events.find((e) => e.slug === a.event_slug)?.title ?? a.event_city}</td>
                <td className="r">{a.seats}</td>
                {kind === "partner" && <><td className="r">{a.ext_sold}</td><td className="r">{a.seats - a.ext_sold}</td><td className="r">{zl(a.reported_revenue_grosze)}</td></>}
                {kind === "group" && <><td className="r">{zl(Math.round(a.value_grosze * (100 - Number(a.discount_pct)) / 100))}{Number(a.discount_pct) > 0 && <span className="sub">rabat {Number(a.discount_pct)}%</span>}</td><td>{a.status === "active" ? d(a.option_until) : "—"}</td><td>{a.paid ? "opłacona" : (a.payment_method ?? "—")}</td></>}
                <td><span className={`badge b-${a.status}`}>{ALLOC_STATUS[kind][a.status]}</span></td>
                <td className="r"><div className="row-actions">
                  <Link className="btn sm ghost" href={`/admin/przydzial/${a.id}`} aria-label={`${a.status === "released" ? "Otwórz" : "Edytuj"}: ${a.name}`}>{a.status === "released" ? "Otwórz" : "Edytuj"}</Link>
                  {isAdmin && !a.order_id && !a.ext_sold && <DeleteButton url={`/api/admin/allocations/${a.id}/delete`} what={a.name} warning={a.seats ? `${a.seats} miejsc wróci do sprzedaży online.` : undefined} />}
                </div></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={9} className="empty">Brak pozycji. Utwórz pierwszą przyciskiem powyżej.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
