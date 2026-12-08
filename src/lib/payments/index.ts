import "server-only";
import { env } from "../env";
import { mollie } from "./mollie";
import { stripe } from "./stripe";
import type { PaymentProvider } from "./types";

export function provider(name?: string | null): PaymentProvider {
  const n = name ?? env.paymentProvider();
  if (n === "stripe") return stripe;
  return mollie;
}
export type { PaymentOutcome } from "./types";
