import Link from "next/link";
import { db } from "@/lib/db";
import { SetupForm } from "@/components/admin/AuthForms";

export const metadata = { title: "Pierwsze uruchomienie" };

export default async function SetupPage() {
  const { count } = await db().from("admin_users").select("id", { count: "exact", head: true });
  const enabled = !!process.env.ADMIN_SETUP_TOKEN?.trim();
  return (
    <div className="card">
      <h1 style={{ fontSize: 30 }}>Pierwsze konto</h1>
      {(count ?? 0) > 0 ? (
        <p>Konto administratora już istnieje. <Link href="/admin/login">Przejdź do logowania</Link>. Kolejne konta dodaje administrator w zakładce Użytkownicy.</p>
      ) : !enabled ? (
        <p>Aby utworzyć pierwsze konto, dodaj w Vercelu zmienną <code>ADMIN_SETUP_TOKEN</code> (dowolny długi, tajny ciąg) i zrób Redeploy. Po utworzeniu konta zmienną można usunąć.</p>
      ) : (
        <>
          <p className="muted" style={{ margin: "4px 0 12px" }}>Utwórz konto administratora. Ten formularz działa tylko raz, gdy nie ma jeszcze żadnego konta.</p>
          <SetupForm />
        </>
      )}
    </div>
  );
}
