"use client";
import { useEffect } from "react";
import { track } from "./track";

/** Raz dziennie na przeglądarkę liczy odwiedzającego w jego wariancie testu A/B. */
export default function AbTracker() {
  useEffect(() => {
    try {
      const day = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" });
      const k = `ab-seen-${day}`;
      if (localStorage.getItem(k)) return;
      localStorage.setItem(k, "1");
      for (const key of Object.keys(localStorage)) if (key.startsWith("ab-seen-") && key !== k) localStorage.removeItem(key);
      track("visitor");
    } catch {}
  }, []);
  return null;
}
