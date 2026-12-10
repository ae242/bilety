"use client";
import { useEffect, useState } from "react";

const KEY = "fd-theme";

/** Skrypt w <head>-podobnym miejscu: ustawia zapamiętany motyw, zanim strona się namaluje (bez mignięcia). */
export const fdThemeInit = `try{var t=localStorage.getItem("${KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.fd=t}catch(e){}`;

/** Przełącznik jasny / ciemny motyw strony elfandango.pl (zapamiętywany w przeglądarce). */
export default function ThemeSwitch({ initial }: { initial: "light" | "dark" }) {
  const [t, setT] = useState<"light" | "dark">(initial);
  useEffect(() => {
    const d = document.documentElement.dataset.fd;
    if (d === "light" || d === "dark") setT(d);
  }, []);
  const flip = () => {
    const n = t === "dark" ? "light" : "dark";
    document.documentElement.dataset.fd = n;
    try { localStorage.setItem(KEY, n); } catch {}
    setT(n);
  };
  const dark = t === "dark";
  return (
    <button type="button" className="fd-theme" onClick={flip} aria-label={dark ? "Włącz jasny motyw" : "Włącz ciemny motyw"} title={dark ? "Jasny motyw" : "Ciemny motyw"}>
      <span className="fd-theme-knob" data-on={dark ? "dark" : "light"} aria-hidden="true">
        {dark ? (
          <svg viewBox="0 0 24 24" width="16" height="16"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="currentColor" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" width="16" height="16"><circle cx="12" cy="12" r="4.5" fill="currentColor" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        )}
      </span>
    </button>
  );
}
