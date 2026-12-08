"use client";
import { ADMIN_ERRORS } from "@/lib/admin/messages";

export type ApiResult<T = Record<string, unknown>> = { ok: true; data: T } | { ok: false; error: string; message: string };

/** Wywołanie API panelu z komunikatem błędu po polsku. */
export async function api<T = Record<string, unknown>>(url: string, method = "POST", payload?: unknown): Promise<ApiResult<T>> {
  try {
    const r = await fetch(url, { method, headers: payload !== undefined ? { "Content-Type": "application/json" } : undefined, body: payload !== undefined ? JSON.stringify(payload) : undefined });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401 && j.error === "UNAUTHORIZED") { window.location.href = "/admin/login"; }
    if (!r.ok) return { ok: false, error: j.error ?? "HTTP_" + r.status, message: ADMIN_ERRORS[j.error] ?? j.error ?? `Błąd ${r.status}` };
    return { ok: true, data: j as T };
  } catch {
    return { ok: false, error: "NETWORK", message: "Brak połączenia. Spróbuj ponownie." };
  }
}
