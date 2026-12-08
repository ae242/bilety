import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentAdmin } from "@/lib/admin/auth";
import { LoginForm } from "@/components/admin/AuthForms";

export const metadata = { title: "Logowanie" };

export default async function LoginPage() {
  if (await currentAdmin()) redirect("/admin");
  const { count } = await db().from("admin_users").select("id", { count: "exact", head: true });
  return (
    <div className="card">
      <h1 style={{ fontSize: 30 }}>Panel biletów</h1>
      <p className="muted" style={{ margin: "4px 0 16px" }}>Jesse Cook 2027 · Stowarzyszenie FANDANGO POLSKA</p>
      {count === 0 ? (
        <div className="msg">Nie ma jeszcze żadnego konta. <Link href="/admin/setup">Utwórz pierwsze konto administratora</Link>.</div>
      ) : <LoginForm />}
    </div>
  );
}
