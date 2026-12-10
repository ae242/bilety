import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { Resend } from "resend";
import { env } from "./env";

/**
 * Własne potwierdzenie zapisu na newsletter (double opt-in): mail po polsku przez Resend,
 * a dopiero kliknięcie linku dopisuje adres do MailerLite. Token jest podpisany (HMAC), ważny 7 dni,
 * niczego nie zapisujemy w bazie przed potwierdzeniem.
 */
const TTL = 7 * 24 * 3600 * 1000;
const secret = () => {
  const s = process.env.NEWSLETTER_SECRET || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("Brak sekretu do podpisu tokenów newslettera");
  return createHmac("sha256", "newsletter-v1").update(s).digest();
};
const b64 = (b: Buffer | string) => Buffer.from(b).toString("base64url");

export type NlClaim = { e: string; n?: string; ip?: string; t: number };

export function signNl(c: Omit<NlClaim, "t">): string {
  const body = b64(JSON.stringify({ ...c, t: Date.now() }));
  const sig = b64(createHmac("sha256", secret()).update(body).digest());
  return `${body}.${sig}`;
}

export function verifyNl(token: string): NlClaim | "invalid" | "expired" {
  const [body, sig] = token.split(".");
  if (!body || !sig) return "invalid";
  const want = createHmac("sha256", secret()).update(body).digest();
  const got = Buffer.from(sig, "base64url");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return "invalid";
  try {
    const c = JSON.parse(Buffer.from(body, "base64url").toString()) as NlClaim;
    if (!c.e || typeof c.t !== "number") return "invalid";
    if (Date.now() - c.t > TTL) return "expired";
    return c;
  } catch { return "invalid"; }
}

const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
const SITE = "https://elfandango.pl";
const ASSETS = "https://bilety.elfandango.pl";

/** Nadawca z nazwą „Fandango Polska” (adres ten sam co przy biletach – domena zweryfikowana w Resend). */
function from(): string {
  const f = env.emailFrom();
  const addr = f.match(/<([^>]+)>/)?.[1] ?? f;
  return `Fandango Polska <${addr}>`;
}

/** Mail „Potwierdź zapis” w stylu elfandango.pl (ciemny nagłówek, złoty akcent, logo Fandango). */
export async function sendNlConfirm(email: string, name: string | null, link: string): Promise<void> {
  const key = env.resendKey();
  if (!key) throw new Error("RESEND_NOT_CONFIGURED");
  const hi = name ? `Cześć ${esc(name.split(" ")[0])}!` : "Cześć!";
  const html = `<!doctype html><html lang="pl"><head><meta name="color-scheme" content="light only"></head>
<body style="margin:0;background:#f6f1e8;font-family:Arial,Helvetica,sans-serif;color:#17140f">
<div style="display:none;max-height:0;overflow:hidden">Kliknij, aby potwierdzić zapis na newsletter Fandango Polska.</div>
<div style="max-width:600px;margin:0 auto;padding:24px">
<div style="background:#0b0a09;border-radius:18px 18px 0 0;padding:22px 28px">
<table role="presentation" style="border-collapse:collapse"><tr>
<td style="padding:0 12px 0 0"><img src="${ASSETS}/img/fandango-logo-kolor.png" width="44" height="44" alt="Fandango" style="display:block;border-radius:8px;background:#fff"></td>
<td style="color:#f4eee4;font:bold 20px Arial,sans-serif;letter-spacing:.06em;text-transform:uppercase">Fandango<br><span style="font:12px Arial,sans-serif;letter-spacing:.3em;color:#b2a898">POLSKA</span></td>
</tr></table></div>
<div style="background:#fffdf8;border-radius:0 0 18px 18px;padding:32px 28px;border:1px solid #ddd3c3;border-top:0">
<p style="margin:0 0 8px;font-size:12px;letter-spacing:.18em;text-transform:uppercase;color:#9a5a12;font-weight:bold">Newsletter</p>
<h1 style="margin:0 0 14px;font:bold 30px/1.1 Arial,sans-serif;text-transform:uppercase">Potwierdź zapis</h1>
<p style="margin:0 0 14px;font-size:16px;line-height:1.55">${hi} Dziękujemy za zapis na newsletter Fandango Polska. Będziemy pisać o przedsprzedażach, programie Festiwalu Flamenco Miasto Krasnali i nowych koncertach – rzadko, tylko gdy jest o czym.</p>
<p style="margin:0 0 22px;font-size:16px;line-height:1.55">Kliknij przycisk, żeby potwierdzić, że to Twój adres:</p>
<p style="margin:0 0 24px"><a href="${link}" style="display:inline-block;background:#e8a24a;color:#1a1206;text-decoration:none;font-weight:bold;font-size:16px;padding:15px 26px;border-radius:999px">Potwierdzam zapis</a></p>
<p style="margin:0 0 6px;font-size:13px;color:#5f574c;line-height:1.5">Link działa 7 dni. Jeśli przycisk nie działa, skopiuj ten adres do przeglądarki:<br><span style="word-break:break-all;color:#9a5a12">${link}</span></p>
<p style="margin:18px 0 0;font-size:13px;color:#5f574c;line-height:1.5">Nie zapisywałeś(-aś) się? Zignoruj tę wiadomość – bez kliknięcia nie dodamy Twojego adresu do listy.</p>
</div>
<p style="font-size:12px;color:#5f574c;padding:16px 6px;line-height:1.5">Fandango Polska · ul. Białoskórnicza 26/27 lok. U1A, 50-134 Wrocław · <a href="${SITE}" style="color:#5f574c">elfandango.pl</a><br>Zgodę możesz wycofać w każdej chwili – link do wypisania jest w każdym newsletterze. <a href="${ASSETS}/polityka-prywatnosci" style="color:#5f574c">Polityka prywatności</a></p>
</div></body></html>`;
  const text = `${name ? `Cześć ${name.split(" ")[0]}!` : "Cześć!"}\n\nDziękujemy za zapis na newsletter Fandango Polska. Potwierdź, że to Twój adres (link ważny 7 dni):\n${link}\n\nNie zapisywałeś(-aś) się? Zignoruj tę wiadomość.\n\nFandango Polska · elfandango.pl`;
  const { error } = await new Resend(key).emails.send({ from: from(), to: email, subject: "Potwierdź zapis do newslettera Fandango Polska", html, text });
  if (error) throw new Error(error.message);
}
