"use client";
import { useState } from "react";

/** „Kopiuj” obok numeru KRS, celu szczegółowego i konta – żeby nie przepisywać ręcznie. */
export default function CopyButton({ value, what }: { value: string; what: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="fd-copy" aria-label={`Kopiuj: ${what}`} onClick={async () => {
      try { await navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 2000); } catch { /* brak dostępu do schowka – tekst można zaznaczyć */ }
    }}>
      <span aria-live="polite">{done ? "Skopiowano ✓" : "Kopiuj"}</span>
    </button>
  );
}
