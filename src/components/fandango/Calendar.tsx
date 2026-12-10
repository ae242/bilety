"use client";
import { useMemo, useState } from "react";
import type { FdCalItem } from "@/lib/fandango-view";

const KINDS: { id: FdCalItem["kind"] | "all"; label: string }[] = [
  { id: "all", label: "Wszystko" },
  { id: "koncert", label: "Koncerty" },
  { id: "festiwal", label: "Festiwal" },
  { id: "warsztaty", label: "Warsztaty" },
  { id: "edukacja", label: "Edukacja" },
];
const ONE: Record<FdCalItem["kind"], string> = { koncert: "Koncert", festiwal: "Festiwal", warsztaty: "Warsztaty", edukacja: "Edukacja" };
const TZ = "Europe/Warsaw";
const fm = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("pl-PL", { timeZone: TZ, ...o }).format(new Date(iso));
const monthKey = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit" }).format(new Date(iso)).slice(0, 7);

/** Kalendarz wydarzeń z filtrami: rodzaj, nadchodzące/archiwum, miesiąc. */
export default function Calendar({ items, now }: { items: FdCalItem[]; now: string }) {
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("all");
  const [when, setWhen] = useState<"next" | "past">("next");
  const [month, setMonth] = useState("all");
  const t = new Date(now).getTime();

  const base = useMemo(() => items.filter((x) => {
    const end = new Date(x.end ? `${x.end}T23:59:00+01:00` : x.date).getTime();
    return when === "next" ? end >= t : end < t;
  }), [items, when, t]);
  const months = useMemo(() => [...new Set(base.map((x) => monthKey(x.date)))].sort(when === "past" ? (a, b) => b.localeCompare(a) : undefined), [base, when]);
  const list = base
    .filter((x) => kind === "all" || x.kind === kind)
    .filter((x) => month === "all" || monthKey(x.date) === month)
    .sort((a, b) => (when === "past" ? b.date.localeCompare(a.date) : a.date.localeCompare(b.date)));
  const groups = new Map<string, FdCalItem[]>();
  for (const x of list) { const k = monthKey(x.date); groups.set(k, [...(groups.get(k) ?? []), x]); }
  const label = (k: string) => { const [y, m] = k.split("-"); return fm(`${y}-${m}-15T12:00:00Z`, { month: "long", year: "numeric" }); };

  return (
    <div className="fd-cal">
      <div className="fd-cal-bar">
        <div className="fd-seg" role="group" aria-label="Czas">
          <button type="button" aria-pressed={when === "next"} onClick={() => { setWhen("next"); setMonth("all"); }}>Nadchodzące</button>
          <button type="button" aria-pressed={when === "past"} onClick={() => { setWhen("past"); setMonth("all"); }}>Archiwum</button>
        </div>
        <div className="fd-filters" role="group" aria-label="Rodzaj wydarzeń">
          {KINDS.map((k) => (
            <button key={k.id} type="button" className={`fd-chip k-${k.id}`} aria-pressed={kind === k.id} onClick={() => setKind(k.id)}>{k.label}</button>
          ))}
        </div>
        <label className="fd-month">
          <span className="sr">Miesiąc</span>
          <select value={month} onChange={(e) => setMonth(e.target.value)}>
            <option value="all">Wszystkie miesiące</option>
            {months.map((m) => <option key={m} value={m}>{label(m)}</option>)}
          </select>
        </label>
      </div>
      {list.length === 0 ? (
        <p className="fd-empty">{when === "next" ? "Nie ma jeszcze nadchodzących wydarzeń tego rodzaju – zajrzyj do archiwum albo obserwuj nas na Facebooku." : "Brak wydarzeń dla tych filtrów."}</p>
      ) : (
        [...groups.entries()].map(([k, xs]) => (
          <section key={k} className="fd-cal-month" aria-label={label(k)}>
            <h3>{label(k)}</h3>
            <ul>
              {xs.map((x) => (
                <li key={x.id} className={`fd-ev k-${x.kind}`}>
                  <time dateTime={x.date}><b>{fm(x.date, { day: "2-digit" })}</b><span>{fm(x.date, { weekday: "short" })}</span></time>
                  <div className="fd-ev-body">
                    <span className="fd-ev-kind">{ONE[x.kind]}</span>
                    <b>{x.title}</b>
                    <span>{x.sub}</span>
                  </div>
                  {x.href && (when === "next" || !x.cta) && <a className={x.cta ? "fd-btn sm" : "fd-link"} href={x.href}>{x.cta ?? "Więcej"}</a>}
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
