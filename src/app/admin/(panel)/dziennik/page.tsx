import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import { auditLog } from "@/lib/admin/data";

export const metadata = { title: "Dziennik zmian" };

const ACTIONS: Record<string, string> = {
  login: "Logowanie", login_failed: "Nieudane logowanie", setup_first_admin: "Utworzenie pierwszego konta", password_change: "Zmiana hasła",
  user_create: "Nowe konto", scanner_pin_change: "Zmiana PIN-u skanera", user_update: "Zmiana konta", allocation_create: "Nowy przydział", newsletter_sync: "Newsletter – przeniesienie zgód", newsletter_cleanup: "Newsletter – usunięcie niepotwierdzonych", reservation_create: "Rezerwacja 24 h – nowa", group_reservation_email: "Rezerwacja grupowa – mail z potwierdzeniem", bank_account_change: "Zmiana numeru konta do przelewów", categories_save: "Kategorie cen – zapis", category_delete: "Kategoria cen – usunięcie", category_assign: "Kategoria cen – przypisanie miejsc", collector_print: "Bilety kolekcjonerskie – druk DL", shipment_sent: "Wysyłka – nadano", shipment_undo: "Wysyłka – cofnięto", product_update: "Płyta – zmiana", shipping_update: "Koszt dostawy – zmiana", reservation_resend: "Rezerwacja 24 h – ponowny link", reservation_extend: "Rezerwacja 24 h – przedłużenie", reservation_cancel: "Rezerwacja 24 h – anulowanie", article_approve: "Artykuł – zatwierdzenie", article_approve_at: "Artykuł – zatwierdzenie na termin", article_pause: "Artykuł – wstrzymanie", article_reject: "Artykuł – odrzucenie", article_reset: "Artykuł – przywrócenie do akceptacji", allocation_update: "Zmiana danych przydziału",
  allocation_close: "Zamknięcie przydziału", allocation_seats_add: "Dodanie miejsc", allocation_seats_release: "Zwrot miejsc do sprzedaży",
  allocation_seats_sold: "Sprzedane przez bileterię", allocation_seats_unsold: "Cofnięcie sprzedaży bileterii", group_confirm: "Potwierdzenie grupy – bilety",
  order_update: "Poprawa danych zamówienia", order_resend: "Ponowna wysyłka biletów", order_cancelled: "Anulowanie zamówienia", order_refunded: "Zwrot zamówienia",
  orders_export: "Eksport CSV", plan_save: "Zapis planu sprzedaży",
};

function link(entity: string | null, id: string | null) {
  if (!id) return null;
  if (entity === "order") return <Link href={`/admin/zamowienia/${id}`}>zamówienie</Link>;
  if (entity === "allocation") return <Link href={`/admin/przydzial/${id}`}>przydział</Link>;
  return null;
}

export default async function Log() {
  await requireAdminPage("admin");
  const rows = await auditLog(300);
  return (
    <>
      <div className="adm-head"><div><h1>Dziennik zmian</h1><p>Ostatnie 300 działań w panelu.</p></div></div>
      <div className="tbl-wrap">
        <table className="tbl">
          <thead><tr><th>Czas</th><th>Kto</th><th>Działanie</th><th>Szczegóły</th></tr></thead>
          <tbody>
            {rows.map((r) => {
              const det = r.details as Record<string, unknown> | null;
              const short = det ? Object.entries(det).filter(([k]) => !["seatIds", "before", "after"].includes(k)).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`).join(" · ") : "";
              return (
                <tr key={r.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{new Date(r.at).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })}</td>
                  <td>{r.user_email ?? "—"}</td>
                  <td>{ACTIONS[r.action] ?? r.action} {link(r.entity, r.entity_id)}</td>
                  <td style={{ fontSize: 12.5, color: "var(--mut)", maxWidth: 420, overflowWrap: "anywhere" }}>{short}</td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={4} className="empty">Pusto.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
