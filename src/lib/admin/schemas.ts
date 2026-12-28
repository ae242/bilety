import { z } from "zod";

const opt = (max: number) => z.string().trim().max(max).nullish().transform((v) => (v ? v : null));

/** Pola przydziału edytowalne w panelu (grupa / pula / blokada). */
export const AllocationFields = z.object({
  name: z.string().trim().min(1).max(120),
  organization: opt(160),
  nip: opt(20),
  contact_name: opt(120),
  contact_email: z.string().trim().toLowerCase().max(200).nullish().transform((v) => (v ? v : null)).refine((v) => !v || z.string().email().safeParse(v).success, "email"),
  contact_phone: opt(40),
  option_until: z.string().trim().max(40).nullish().transform((v) => (v ? new Date(v).toISOString() : null)),
  discount_pct: z.coerce.number().min(0).max(100).default(0),
  payment_method: opt(40),
  delivery: z.enum(["email", "paczkomat", "kurier", "odbior"]).default("email"),
  ship_street: opt(200),
  ship_postcode: opt(12),
  ship_city: opt(100),
  ship_locker: opt(12),
  paid: z.boolean().default(false),
  reported_revenue_grosze: z.coerce.number().int().min(0).max(1e10).default(0),
  notes: opt(4000),
});

/** Zmiana wybranych pól: brak pola = bez zmian (bez wartości domyślnych, które nadpisałyby rabat czy „opłacone”). */
export const AllocationPatch = z.object({
  name: AllocationFields.shape.name.optional(),
  organization: AllocationFields.shape.organization,
  nip: AllocationFields.shape.nip,
  contact_name: AllocationFields.shape.contact_name,
  contact_email: AllocationFields.shape.contact_email,
  contact_phone: AllocationFields.shape.contact_phone,
  option_until: AllocationFields.shape.option_until,
  discount_pct: z.coerce.number().min(0).max(100).optional(),
  payment_method: AllocationFields.shape.payment_method,
  delivery: z.enum(["email", "paczkomat", "kurier", "odbior"]).optional(),
  ship_street: AllocationFields.shape.ship_street,
  ship_postcode: AllocationFields.shape.ship_postcode,
  ship_city: AllocationFields.shape.ship_city,
  ship_locker: AllocationFields.shape.ship_locker,
  paid: z.boolean().optional(),
  reported_revenue_grosze: z.coerce.number().int().min(0).max(1e10).optional(),
  notes: AllocationFields.shape.notes,
});
