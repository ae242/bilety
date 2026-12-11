"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Telefon: przycisk z trzema kreskami rozwija menu panelu na cały ekran (jak na stronie). Zamyka się po przejściu na inną stronę i klawiszem Esc. */
export default function MobileMenuToggle() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    document.documentElement.classList.toggle("adm-open", open);
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("keydown", k); document.documentElement.classList.remove("adm-open"); };
  }, [open]);
  return (
    <button type="button" className={`adm-burger${open ? " on" : ""}`} aria-expanded={open} aria-controls="adm-drawer" aria-label={open ? "Zamknij menu" : "Otwórz menu"} onClick={() => setOpen(!open)}>
      <span /><span /><span />
    </button>
  );
}
