import { requireAdminPage } from "@/lib/admin/auth";
import { PasswordForm } from "@/components/admin/AuthForms";

export const metadata = { title: "Moje konto" };

export default async function Account() {
  const u = await requireAdminPage();
  return (
    <>
      <div className="adm-head"><div><h1>Moje konto</h1><p>{u.name} · {u.email} · {u.role === "admin" ? "administrator" : "obsługa"}</p></div></div>
      <section className="card"><h2>Zmiana hasła</h2><PasswordForm /></section>
    </>
  );
}
