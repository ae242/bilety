"use client";
import { MERGED, NAV } from "@/lib/domain";
import { useEffect, useState } from "react";

const LINKS = [
  ["#aktualnosci", "Aktualności"], ["#kalendarz", "Kalendarz"], ["#festiwal", "Festiwal"], ["#przygoda", "Hiszpańska Przygoda"],
  ["#plyty", "Płyty"], ["#galeria", "Galeria"], ["#o-nas", "O nas"], ["#newsletter", "Newsletter"], ["#kontakt", "Kontakt"],
] as const;

/** Menu na telefonie: przycisk z trzema kreskami otwiera pełnoekranową nawigację. */
export default function MobileMenu({ tickets }: { tickets: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    document.documentElement.classList.toggle("fd-lock", open);
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", k);
    return () => { window.removeEventListener("keydown", k); document.documentElement.classList.remove("fd-lock"); };
  }, [open]);
  return (
    <>
      <button type="button" className={`fd-burger${open ? " on" : ""}`} aria-expanded={open} aria-controls="fd-mnav" aria-label={open ? "Zamknij menu" : "Otwórz menu"} onClick={() => setOpen(!open)}>
        <span /><span /><span />
      </button>
      <nav id="fd-mnav" className={`fd-mnav${open ? " open" : ""}`} aria-label="Menu" hidden={!open}>
        <ol>
          {(MERGED ? NAV : LINKS).map(([href, label], i) => (
            <li key={href} style={{ ["--i" as string]: i }}><a href={href} onClick={() => setOpen(false)}><small>0{i + 1}</small>{label}</a></li>
          ))}
        </ol>
        <a className="fd-btn" href={tickets} onClick={() => setOpen(false)}>Kup bilety <span aria-hidden="true">→</span></a>
      </nav>
    </>
  );
}
