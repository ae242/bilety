import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

let client: SupabaseClient | null = null;

/** Klient z kluczem service_role. Używać wyłącznie na serwerze. */
export function db(): SupabaseClient {
  if (!client) {
    client = createClient(env.supabaseUrl(), env.supabaseServiceKey(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return client;
}

/** Błędy z funkcji SQL (raise exception 'KOD') zamienione na kod. */
export function dbErrorCode(e: { message?: string } | null): string | null {
  if (!e?.message) return null;
  const m = e.message.match(/[A-Z_]{5,}/);
  return m ? m[0] : "DB_ERROR";
}
