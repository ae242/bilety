import { requireAdminPage } from "@/lib/admin/auth";
import { listUsers } from "@/lib/admin/data";
import UsersAdmin from "@/components/admin/UsersAdmin";
import ScannerPinForm from "@/components/admin/ScannerPinForm";

export const metadata = { title: "Użytkownicy" };

export default async function Users() {
  const me = await requireAdminPage("admin");
  const users = await listUsers();
  return (
    <>
      <div className="adm-head"><div><h1>Użytkownicy panelu</h1><p>Administrator: wszystko, w tym anulowanie zamówień i konta. Obsługa: zamówienia, grupy, pule i blokady (bez anulowania i kont).</p></div></div>
      <UsersAdmin users={users} meId={me.id} />
      <ScannerPinForm />
    </>
  );
}
