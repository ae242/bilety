"use client";
import { isTheme, type Theme } from "@/lib/theme";

/** Anonimowy licznik do testu wyglądu (bez ciasteczek i danych osobowych). */
export function track(metric: "visitor" | "hold" | "switch", variant?: Theme) {
  try {
    if (navigator.webdriver || location.pathname.startsWith("/admin")) return;
    const v = variant ?? abVariant();
    if (!v) return;
    const body = JSON.stringify({ metric, variant: v });
    if (navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
  } catch {}
}

export function abVariant(): Theme | null {
  const a = document.documentElement.dataset.ab;
  return isTheme(a) ? a : null;
}
export function activeTheme(): Theme | null {
  const t = document.documentElement.dataset.theme;
  if (isTheme(t)) return t;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}
