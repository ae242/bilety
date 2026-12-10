"use client";
import { useState } from "react";

/** Zapis na newsletter Fandango Polska (MailerLite, z potwierdzeniem e-mailem). */
export default function NewsletterForm({ policy }: { policy: string }) {
  const [st, setSt] = useState<"idle" | "busy" | "ok" | "err">("idle");
  const [msg, setMsg] = useState("");
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setSt("busy"); setMsg("");
    const r = await fetch("/api/newsletter", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: f.get("email"), name: f.get("name") || undefined, consent: f.get("consent") === "on", website: f.get("website") || "" }),
    }).catch(() => null);
    if (r?.ok) { setSt("ok"); return; }
    setSt("err");
    setMsg(r?.status === 400 ? "Sprawdź adres e-mail i zaznacz zgodę." : "Nie udało się zapisać. Spróbuj za chwilę albo napisz do nas.");
  }
  if (st === "ok") return <p className="fd-nl-ok" role="status">Prawie gotowe! Wysłaliśmy Ci e-mail „Potwierdź zapis do newslettera Fandango Polska” – kliknij w nim przycisk, żeby dołączyć do listy. Nie widzisz go? Zajrzyj do spamu lub ofert.</p>;
  return (
    <form className="fd-nl" onSubmit={send}>
      <div className="fd-nl-row">
        <label className="sr" htmlFor="nl-name">Imię (opcjonalnie)</label>
        <input id="nl-name" name="name" type="text" placeholder="Imię (opcjonalnie)" autoComplete="given-name" maxLength={120} />
        <label className="sr" htmlFor="nl-email">E-mail</label>
        <input id="nl-email" name="email" type="email" placeholder="Twój e-mail" required autoComplete="email" maxLength={200} />
        <input name="website" type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="fd-hp" />
        <button className="fd-btn" disabled={st === "busy"}>{st === "busy" ? "Zapisuję…" : "Zapisz się"}</button>
      </div>
      <label className="fd-nl-consent">
        <input type="checkbox" name="consent" required />
        <span>Chcę otrzymywać od Fandango Polska e-mailem newsletter oraz informacje o koncertach, festiwalach i przedsprzedażach. Zgodę mogę wycofać w każdej chwili (link w każdej wiadomości). Szczegóły: <a href={policy}>Polityka prywatności</a>.</span>
      </label>
      {st === "err" && <p className="fd-nl-err" role="alert">{msg}</p>}
    </form>
  );
}
