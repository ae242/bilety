import Link from "next/link";
import { requireAdminPage } from "@/lib/admin/auth";
import Nav from "@/components/admin/Nav";
import ThemeToggle from "@/components/ThemeToggle";
import { LogoutButton } from "@/components/admin/AuthForms";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const u = await requireAdminPage();
  return (
    <div className="adm">
      <aside className="adm-side">
        <Link href="/admin" className="adm-brand">Panel biletów<small>Jesse Cook 2027</small></Link>
        <Nav isAdmin={u.role === "admin"} />
        <div className="adm-user">
          <span><b>{u.name}</b><br />{u.email} · {u.role === "admin" ? "administrator" : "obsługa"}</span>
          <div className="row"><ThemeToggle /><LogoutButton /></div>
          <Link href="/" target="_blank">Strona sprzedaży ↗</Link>
        </div>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  );
}
