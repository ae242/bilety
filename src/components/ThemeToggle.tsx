"use client";
import { useEffect, useState } from "react";
import { isTheme, THEME_LABEL, THEMES, type Theme } from "@/lib/theme";
import { track } from "./track";

function current(): Theme {
  const t = document.documentElement.dataset.theme;
  if (isTheme(t)) return t;
  // strona główna i aktualności bez zapisanego wyboru są ciemne
  if (document.querySelector(".fd-a")) return "dark";
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

const Icon = ({ t }: { t: Theme }) =>
  t === "light" ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
  ) : t === "dark" ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></svg>
  ) : (
    <span className="swatch" aria-hidden="true" />
  );

/** Przełącznik: jasny | Pantone 2027 (kolorowy, w środku) | ciemny. Wybór zapamiętywany w przeglądarce. */
export default function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);
  useEffect(() => setTheme(current()), []);

  function pick(t: Theme) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem("theme", t); } catch {}
    if (t !== theme) track("switch", t);
    setTheme(t);
  }

  return (
    <div className="tswitch" role="radiogroup" aria-label="Wygląd strony" style={{ visibility: theme ? "visible" : "hidden" }}>
      {THEMES.map((t) => (
        <button key={t} type="button" role="radio" aria-checked={theme === t} aria-label={THEME_LABEL[t]} title={THEME_LABEL[t]} className={`ts-${t}`} onClick={() => pick(t)}>
          <Icon t={t} />
        </button>
      ))}
    </div>
  );
}
