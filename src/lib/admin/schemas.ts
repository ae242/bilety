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
  paid: z.boolean().default(false),
  reported_revenue_grosze: z.coerce.number().int().min(0).max(1e10).default(0),
  notes: opt(4000),
});
