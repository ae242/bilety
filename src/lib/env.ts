import "server-only";

function req(name: string): string {
  // Usuwa spacje, nowe linie i cudzysłowy, które łatwo wkleić razem z kluczem.
  const v = process.env[name]?.trim().replace(/^["']|["']$/g, "").trim();
  if (!v) throw new Error(`Brak zmiennej środowiskowej ${name} (zob. .env.example)`);
  return v;
}

export const env = {
  siteUrl: () => (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  supabaseUrl: () => req("SUPABASE_URL"),
  supabaseServiceKey: () => req("SUPABASE_SERVICE_ROLE_KEY"),
  paymentProvider: () => (process.env.PAYMENT_PROVIDER ?? "mollie") as "mollie" | "stripe",
  mollieKey: () => req("MOLLIE_API_KEY"),
  stripeKey: () => req("STRIPE_SECRET_KEY"),
  stripeWebhookSecret: () => req("STRIPE_WEBHOOK_SECRET"),
  resendKey: () => process.env.RESEND_API_KEY,
  emailFrom: () => process.env.EMAIL_FROM ?? "Bilety El Fandango <bilety@elfandango.pl>",
  scannerPin: () => req("SCANNER_PIN"),
  scannerSecret: () => req("SCANNER_SECRET"),
  organizer: () => ({
    name: process.env.ORGANIZER_NAME ?? "[NAZWA ORGANIZATORA]",
    details: process.env.ORGANIZER_DETAILS ?? "[ADRES ORGANIZATORA] · NIP [NIP]",
    supportEmail: process.env.SUPPORT_EMAIL ?? "[E-MAIL OBSŁUGI KLIENTA]",
  }),
};
