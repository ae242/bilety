import { mailerliteConfigured, newsletterOverview, ML_GROUP_SITE, type MlGroup, type MlSubscriber } from "@/lib/mailerlite";
import { db } from "@/lib/db";
import { requireAdminPage } from "@/lib/admin/auth";
import { CleanupGroup, SyncConsents } from "@/components/admin/NewsletterActions";
import { TZ } from "@/lib/format";

export const metadata = { title: "Newsletter" };
export const dynamic = "force-dynamic";

const STATUS: Record<string, string> = { active: "aktywny", unconfirmed: "czeka na potwierdzenie", unsubscribed: "wypisany", bounced: "adres nie działa", junk: "spam" };
const when = (s: string) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(s.replace(" ", "T") + (s.includes("Z") || s.includes("+") ? "" : "Z")));

export default async function Newsletter() {
  const me = await requireAdminPage();
  const isAdmin = me.role === "admin";
  const { count: consents } = await db().from("orders").select("id", { count: "exact", head: true }).eq("status", "paid").eq("marketing_consent", true);
  let data: { groups: MlGroup[]; recent: MlSubscriber[] } | null = null;
  let err = "";
  if (mailerliteConfigured()) {
    try { data = await newsletterOverview(); } catch (e) { err = (e as Error).message; }
  }
  const total = data?.groups.reduce((a, g) => a + (g.active_count ?? 0), 0) ?? 0;

  return (
    <>
      <h1>Newsletter</h1>
      <p className="note">Newsletter piszesz i wysyłasz w MailerLite. Tu widać, kto się zapisuje: z formularza na elfandango.pl (grupa „{ML_GROUP_SITE}”) i przy zakupie biletów ze zgodą marketingową (grupy „Kupujący – …”).</p>
      <p><a className="btn sm" href="https://dashboard.mailerlite.com/" target="_blank" rel="noreferrer">Otwórz MailerLite ↗</a></p>

      {!mailerliteConfigured() && (
        <section className="card">
          <h2>Połącz MailerLite</h2>
          <ol>
            <li>W MailerLite: <b>Integracje → API → Generuj nowy token</b> (nazwa np. „bilety”).</li>
            <li>W Vercel (projekt bilety → Settings → Environment Variables) dodaj zmienną <code>MAILERLITE_API_KEY</code> z tym tokenem i zrób ponowne wdrożenie.</li>
            <li>W MailerLite: <b>Account settings → Subscribe settings</b> – wyłącz „Double opt-in for API and integrations” (potwierdzenie po polsku wysyła nasz system).</li>
          </ol>
          <p className="note">Do tego czasu formularz na stronie pokazuje błąd, a zgody z zakupów są tylko zapisane w zamówieniach ({consents ?? 0} opłaconych zamówień ze zgodą).</p>
        </section>
      )}
      {err && <p className="msg err">MailerLite: {err}</p>}

      {data && (
        <>
          <div className="stats">
            <div className="stat"><b>{total.toLocaleString("pl-PL")}</b><span>aktywni subskrybenci (suma grup)</span></div>
            <div className="stat"><b>{(consents ?? 0).toLocaleString("pl-PL")}</b><span>opłacone zamówienia ze zgodą marketingową</span></div>
          </div>
          {isAdmin && <SyncConsents />}
          <section className="card">
            <h2>Grupy</h2>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>Grupa</th><th className="r">Aktywni</th><th className="r">Czekają na potwierdzenie</th><th className="r">Wypisani</th>{isAdmin && <th />}</tr></thead>
              <tbody>{data.groups.map((g) => (
                <tr key={g.id}><td>{g.name}</td><td className="r">{g.active_count ?? 0}</td><td className="r">{g.unconfirmed_count ?? 0}</td><td className="r">{g.unsubscribed_count ?? 0}</td>
                  {isAdmin && <td className="r">{(g.unconfirmed_count ?? 0) > 0 && <CleanupGroup groupId={g.id} name={g.name} count={g.unconfirmed_count ?? 0} />}</td>}</tr>
              ))}</tbody>
            </table></div>
          </section>
          <section className="card">
            <h2>Ostatnie zapisy</h2>
            {data.recent.length === 0 ? <p className="note">Jeszcze nikt się nie zapisał.</p> : (
              <div className="tbl-wrap"><table className="tbl">
                <thead><tr><th>E-mail</th><th>Imię</th><th>Status</th><th>Kiedy</th></tr></thead>
                <tbody>{data.recent.map((s) => (
                  <tr key={s.id}><td>{s.email}</td><td>{s.fields?.name ?? "–"}</td><td>{STATUS[s.status] ?? s.status}</td><td>{when(s.created_at)}</td></tr>
                ))}</tbody>
              </table></div>
            )}
          </section>
        </>
      )}
    </>
  );
}
