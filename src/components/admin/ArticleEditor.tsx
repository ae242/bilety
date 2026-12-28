"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "./api";
import type { ArticleEdit } from "@/lib/article-edit";
import type { Block } from "@/lib/news";

type Row = { id: number; b: Block };
type Data = Omit<ArticleEdit, "body"> & { body: Block[] };

const NAMES = { h: "Śródtytuł", p: "Akapit", list: "Lista (jeden punkt w linii)", img: "Zdjęcie", video: "Film YouTube", promo: "Ramka z przyciskiem" };
const kind = (b: Block) => Object.keys(b)[0] as keyof typeof NAMES;

/** Edytor treści artykułu: tytuł, lead i bloki. Zdjęcia można opisać, przesunąć albo usunąć (bez wgrywania nowych). */
export default function ArticleEditor({ slug, initial, live, edited }: { slug: string; initial: Data; live: boolean; edited: string | null }) {
  const router = useRouter();
  const [d, setD] = useState(initial);
  const [keywords, setKeywords] = useState(initial.keywords.join(", "));
  const [rows, setRows] = useState<Row[]>(() => initial.body.map((b, id) => ({ id, b })));
  const [next, setNext] = useState(initial.body.length);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: string; ok?: boolean } | null>(null);

  const set = (i: number, b: Block) => setRows((r) => r.map((x, j) => (j === i ? { ...x, b } : x)));
  const move = (i: number, by: number) => setRows((r) => { const c = [...r]; [c[i], c[i + by]] = [c[i + by], c[i]]; return c; });
  const add = (b: Block) => { setRows((r) => [...r, { id: next, b }]); setNext(next + 1); };

  async function send(action: "save" | "restore") {
    if (action === "restore" && !window.confirm("Usunąć poprawki i wrócić do oryginalnego tekstu?")) return;
    setBusy(true); setMsg(null);
    // puste linie list i puste bloki tekstowe nie są zapisywane
    const body = rows.map(({ b }) => ("list" in b ? { list: b.list.map((x) => x.trim()).filter(Boolean) } : b))
      .filter((b) => !("p" in b && !b.p.trim()) && !("h" in b && !b.h.trim()) && !("list" in b && !b.list.length));
    const data = { ...d, keywords: keywords.split(",").map((x) => x.trim()).filter(Boolean), body };
    const r = await api("/api/admin/articles", "POST", action === "save" ? { action, slug, data } : { action, slug });
    setBusy(false);
    if (!r.ok) return setMsg({ t: r.error === "INVALID_INPUT" ? "Nie zapisano: sprawdź, czy tytuł, lead i pola w blokach nie są puste, a linki zaczynają się od https:// albo /." : r.message });
    // po przywróceniu formularz musi wczytać oryginał od nowa
    if (action === "restore") return window.location.reload();
    setMsg({ t: "Zapisano.", ok: true });
    router.refresh();
  }

  const field = (label: string, value: string, onChange: (v: string) => void, lines = 0) => (
    <label>{label}
      {lines ? <textarea value={value} rows={lines} onChange={(e) => onChange(e.target.value)} /> : <input type="text" value={value} onChange={(e) => onChange(e.target.value)} />}
    </label>
  );

  return (
    <details id="edycja" className="card" style={{ marginBottom: 16 }}>
      <summary><b>Edytuj artykuł</b>{edited ? <span className="note"> · poprawiony: {edited}</span> : null}</summary>
      {live && <p className="msg">Ten artykuł jest już na stronie. Zapisane zmiany będą widoczne publicznie od razu.</p>}
      {field("Tytuł", d.title, (title) => setD({ ...d, title }))}
      {field("Tytuł w Google (opcjonalnie, ok. 60 znaków)", d.seoTitle ?? "", (seoTitle) => setD({ ...d, seoTitle }))}
      {field("Lead (wstęp)", d.lead, (lead) => setD({ ...d, lead }), 3)}
      {field("Słowa kluczowe (po przecinku)", keywords, setKeywords)}
      {d.image && field("Zdjęcie główne – opis dla czytników (alt)", d.image.alt, (alt) => setD({ ...d, image: { ...d.image!, alt } }))}
      {d.image && field("Zdjęcie główne – podpis", d.image.caption, (caption) => setD({ ...d, image: { ...d.image!, caption } }))}

      {rows.map(({ id, b }, i) => (
        <fieldset key={id} style={{ marginTop: 14, border: "1px solid var(--line)", borderRadius: 10, padding: "8px 12px" }}>
          <legend className="note">{i + 1}. {NAMES[kind(b)]}</legend>
          {"h" in b && field("Tekst", b.h, (h) => set(i, { h }))}
          {"p" in b && field("Tekst", b.p, (p) => set(i, { p }), 5)}
          {"list" in b && field("Punkty", b.list.join("\n"), (v) => set(i, { list: v.split("\n") }), Math.max(3, b.list.length + 1))}
          {"img" in b && <>
            <p className="note">{b.img.src}</p>
            {field("Opis (alt)", b.img.alt, (alt) => set(i, { img: { ...b.img, alt } }))}
            {field("Podpis", b.img.caption, (caption) => set(i, { img: { ...b.img, caption } }))}
          </>}
          {"video" in b && <>
            {field("Identyfikator filmu (z adresu po v=)", b.video.id, (v) => set(i, { video: { ...b.video, id: v } }))}
            {field("Tytuł filmu", b.video.title, (title) => set(i, { video: { ...b.video, title } }))}
          </>}
          {"promo" in b && <>
            {field("Tekst", b.promo.text, (t) => set(i, { promo: { ...b.promo, text: t } }), 2)}
            {field("Napis na przycisku", b.promo.label, (label) => set(i, { promo: { ...b.promo, label } }))}
            {field("Link", b.promo.href, (href) => set(i, { promo: { ...b.promo, href } }))}
          </>}
          <div className="row" style={{ gap: 6, marginTop: 8 }}>
            <button type="button" className="btn sm ghost" disabled={i === 0} onClick={() => move(i, -1)}>↑ Wyżej</button>
            <button type="button" className="btn sm ghost" disabled={i === rows.length - 1} onClick={() => move(i, 1)}>↓ Niżej</button>
            <button type="button" className="btn sm ghost" onClick={() => setRows((r) => r.filter((_, j) => j !== i))}>Usuń blok</button>
          </div>
        </fieldset>
      ))}

      <div className="row" style={{ gap: 6, marginTop: 14, flexWrap: "wrap" }}>
        <button type="button" className="btn sm ghost" onClick={() => add({ p: "" })}>+ Akapit</button>
        <button type="button" className="btn sm ghost" onClick={() => add({ h: "" })}>+ Śródtytuł</button>
        <button type="button" className="btn sm ghost" onClick={() => add({ list: [""] })}>+ Lista</button>
      </div>
      <div className="row" style={{ gap: 6, marginTop: 14, flexWrap: "wrap" }}>
        <button type="button" className="btn" disabled={busy} onClick={() => send("save")}>Zapisz zmiany</button>
        {edited && <button type="button" className="btn ghost" disabled={busy} onClick={() => send("restore")}>Przywróć oryginał</button>}
      </div>
      {msg && <p className={msg.ok ? "msg ok" : "msg"} role="status">{msg.t}</p>}
    </details>
  );
}
