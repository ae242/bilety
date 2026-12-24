import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import Nav from "@/components/admin/Nav";
import MobileMenuToggle from "@/components/admin/MobileMenuToggle";
import ThemeToggle from "@/components/ThemeToggle";
import { LogoutButton } from "@/components/admin/AuthForms";
import { draftStates } from "@/lib/articles";
import { db } from "@/lib/db";

/** Liczniki w menu: artykuły czekające na decyzję i rezerwacje 24 h czekające na płatność. */
async function badges() {
  try {
    const [d, { count }, { count: t }, { count: s }] = await Promise.all([
      draftStates(),
      db().from("orders").select("id", { count: "exact", head: true }).eq("reservation", true).eq("status", "pending").gt("expires_at", new Date().toISOString()),
      db().from("orders").select("id", { count: "exact", head: true }).eq("status", "paid").neq("delivery", "email").is("shipped_at", null),
      db().from("shop_orders").select("id", { count: "exact", head: true }).eq("status", "paid").is("shipped_at", null),
    ]);
    return { articles: d.filter((x) => x.state === "pending").length, reservations: count ?? 0, shipping: (t ?? 0) + (s ?? 0) };
  } catch { return {}; }
}

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const [u, b] = await Promise.all([requireAdminPage(), badges()]);
  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-bar">
          <Link href="/admin" className="adm-brand">Panel biletów<small>Bilety El Fandango</small></Link>
          <MobileMenuToggle />
        </div>
        <div id="adm-drawer" className="adm-drawer">
          <Nav isAdmin={u.role === "admin"} badges={b} />
          <div className="adm-user">
            <span><b>{u.name}</b><br />{u.email} · {u.role === "admin" ? "administrator" : "obsługa"}</span>
            <div className="row"><ThemeToggle /><LogoutButton /></div>
            <Link href="/" target="_blank">Strona sprzedaży ↗</Link>
          </div>
        </div>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  );
}
