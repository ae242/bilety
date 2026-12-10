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
  /** Firmino (paragony/faktury). Bez loginu i hasła dokumenty nie są wystawiane – sprzedaż działa dalej. */
  firmino: () => {
    const clean = (v?: string) => v?.trim().replace(/^["']|["']$/g, "").trim() || undefined;
    const login = clean(process.env.FIRMINO_LOGIN), password = clean(process.env.FIRMINO_PASSWORD);
    return login && password ? {
      login, password,
      vatRate: clean(process.env.FIRMINO_VAT_RATE) ?? "8",
      retailCustomerId: clean(process.env.FIRMINO_RETAIL_CUSTOMER_ID),
      paymentMethod: clean(process.env.FIRMINO_PAYMENT_METHOD) ?? "electro",
    } : null;
  },
  organizer: () => ({
    // pełna nazwa: „Fandango Polska” (bez słowa „Stowarzyszenie”)
    name: (process.env.ORGANIZER_NAME ?? "[NAZWA ORGANIZATORA]").replace(/^stowarzyszenie\s+/i, "").replace(/^FANDANGO POLSKA$/, "Fandango Polska"),
    details: process.env.ORGANIZER_DETAILS ?? "[ADRES ORGANIZATORA] · NIP [NIP]",
    supportEmail: process.env.SUPPORT_EMAIL ?? "bilety@elfandango.pl",
  }),
};
