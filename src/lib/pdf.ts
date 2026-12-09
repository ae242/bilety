import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import QRCode from "qrcode";
import type { OrderView } from "./data";
import { DEFAULT_ENTRY_NOTE, dateLong, isGa, time, zl } from "./format";
import { env } from "./env";

const INK = rgb(0.08, 0.08, 0.09);
const MUTED = rgb(0.33, 0.33, 0.36);
const LINE = rgb(0.84, 0.83, 0.81);
const ACCENT = rgb(0.78, 0.22, 0.18);
const fontDir = join(process.cwd(), "src/assets/fonts");

function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const w of para.split(" ")) {
      const t = line ? `${line} ${w}` : w;
      if (font.widthOfTextAtSize(t, size) > width && line) { out.push(line); line = w; } else line = t;
    }
    out.push(line);
  }
  return out;
}

function para(page: PDFPage, text: string, x: number, y: number, width: number, font: PDFFont, size = 9.5, color = MUTED): number {
  for (const l of wrap(text, font, size, width)) { page.drawText(l, { x, y, size, font, color }); y -= size * 1.45; }
  return y;
}

/** Tekst w jednej linii: zmniejsza rozmiar do `min`, a gdy dalej się nie mieści – skraca z wielokropkiem. */
function fit(text: string, font: PDFFont, size: number, width: number, min: number): { text: string; size: number } {
  let s = size;
  while (s > min && font.widthOfTextAtSize(text, s) > width) s -= 0.5;
  let t = text;
  while (t.length > 1 && font.widthOfTextAtSize(t, s) > width) t = t.slice(0, -2).trimEnd() + "…";
  return { text: t, size: s };
}

/** Kilka akapitów zawijanych w kolumnie, łącznie maks. `max` linii (ostatnia skracana). */
function lines(page: PDFPage, paras: string[], x: number, y: number, width: number, font: PDFFont, size: number, max: number): number {
  const all = paras.flatMap((p) => wrap(p, font, size, width));
  const out = all.slice(0, max);
  if (all.length > max) out[max - 1] = fit(`${out[max - 1]}…`, font, size, width, size).text;
  for (const l of out) { page.drawText(fit(l, font, size, width, size).text, { x, y, size, font, color: INK }); y -= size * 1.35; }
  return y;
}

/** „Artysta – Program” → [artysta, program]; bez myślnika – cały tytuł. */
function splitTitle(title: string): [string, string | null] {
  const i = title.indexOf(" – ");
  return i < 0 ? [title, null] : [title.slice(0, i), title.slice(i + 3)];
}

/** Bilety zamówienia w jednym PDF: jedna strona A4 na miejsce. */
export async function ticketsPdf(order: OrderView): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`Bilety – ${order.event.title}`);
  const [reg, bold, cond] = await Promise.all(
    ["DejaVuSans.ttf", "DejaVuSans-Bold.ttf", "DejaVuSansCondensed-Bold.ttf"].map(async (f) => pdf.embedFont(await readFile(join(fontDir, f)), { subset: true })),
  );
  const org = env.organizer();
  const logo = await pdf.embedPng(await readFile(join(process.cwd(), "src/assets/fandango-logo.png")));
  const ev = order.event;
  const v = ev.venue;
  const valid = order.tickets.filter((t) => t.status !== "void");

  for (const [i, t] of valid.entries()) {
    const item = order.items.find((it) => it.seat_id === t.seat_id)!;
    const page = pdf.addPage([595.28, 841.89]);
    const M = 42, W = 595.28 - 2 * M;
    let y = 841.89 - M;

    // logo organizatora (Fandango) w lewym górnym rogu
    const logoS = 52;
    page.drawImage(logo, { x: M, y: y - logoS, width: logoS, height: logoS });
    const tag = `Bilet elektroniczny ${i + 1}/${valid.length}`;
    page.drawText(tag, { x: M + W - reg.widthOfTextAtSize(tag, 9), y: y - 30, size: 9, font: reg, color: MUTED });
    y -= logoS + 14;

    // karta biletu
    const cardH = 262, qrW = 175, bandH = 116;
    const leftW = W - qrW, pad = 20, innerW = leftW - 2 * pad;
    page.drawRectangle({ x: M, y: y - cardH, width: W, height: cardH, borderColor: INK, borderWidth: 1.5 });
    page.drawRectangle({ x: M, y: y - bandH, width: leftW, height: bandH, color: INK });
    const kicker = fit(`${v.name} · ${v.hall}`, bold, 9, innerW, 7);
    page.drawText(kicker.text, { x: M + pad, y: y - 24, size: kicker.size, font: bold, color: rgb(1, 0.54, 0.5) });
    // tytuł: artysta dużym krojem (dopasowany do szerokości), program/trasa pod spodem
    const [headline, subtitle] = splitTitle(ev.title);
    const h = fit(headline, cond, 28, innerW, 15);
    page.drawText(h.text, { x: M + pad, y: y - 54, size: h.size, font: cond, color: rgb(1, 1, 1) });
    let ly = y - 54;
    if (subtitle) {
      const st = fit(subtitle, cond, 14, innerW, 9);
      ly -= 18;
      page.drawText(st.text, { x: M + pad, y: ly, size: st.size, font: cond, color: rgb(1, 0.54, 0.5) });
    }
    const when = `${dateLong(ev.starts_at)} · godz. ${time(ev.starts_at)}`;
    const w1 = fit(when.charAt(0).toUpperCase() + when.slice(1), reg, 11, innerW, 8);
    page.drawText(w1.text, { x: M + pad, y: y - (subtitle ? 92 : 82), size: w1.size, font: reg, color: rgb(1, 1, 1) });
    const addr = [ev.doors_at ? `Otwarcie drzwi ${time(ev.doors_at)}` : null, [v.street, v.postal_code, v.city].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
    const a1 = fit(addr, reg, 8.5, innerW, 7);
    page.drawText(a1.text, { x: M + pad, y: y - (subtitle ? 106 : 98), size: a1.size, font: reg, color: rgb(0.8, 0.8, 0.82) });

    const ga = isGa(item.seat.section);
    const reduced = item.ticket_type === "reduced";
    const cells: [string, string][] = ga
      ? [["Bilet", item.price_grosze === 0 ? "Zaproszenie" : reduced ? "Ulgowy" : "Normalny"], ["Miejsce", "Nienumerowane"]]
      : [["Sektor", item.seat.section], ["Rząd", item.seat.row_label], ["Miejsce", String(item.seat.number)]];
    const cw = leftW / cells.length, rowB = y - bandH - 66;
    cells.forEach(([k, val], c) => {
      const cx = M + c * cw;
      if (c) page.drawLine({ start: { x: cx, y: y - bandH }, end: { x: cx, y: rowB }, thickness: 1, color: LINE });
      page.drawText(k, { x: cx + 18, y: y - bandH - 18, size: 8.5, font: reg, color: MUTED });
      const color = c === cells.length - 1 ? ACCENT : INK;
      if (cond.widthOfTextAtSize(val, 13) <= cw - 32) {
        const f = fit(val, cond, 22, cw - 32, 13);
        page.drawText(f.text, { x: cx + 18, y: y - bandH - 46, size: f.size, font: cond, color });
      } else {
        // długa nazwa sektora – dwie linie mniejszym krojem
        const ls = wrap(val, cond, 11, cw - 32).slice(0, 2);
        ls.forEach((l, k) => page.drawText(fit(l, cond, 11, cw - 32, 11).text, { x: cx + 18, y: y - bandH - 38 - k * 14, size: 11, font: cond, color }));
      }
    });
    page.drawLine({ start: { x: M, y: rowB }, end: { x: M + leftW, y: rowB }, thickness: 1, color: LINE });

    // kategoria i cena | kupujący – osobne kolumny, tekst zawijany (maks. 2 linie), bez nachodzenia
    const catW = leftW * 0.58, buyX = M + catW;
    page.drawLine({ start: { x: buyX, y: rowB }, end: { x: buyX, y: y - cardH }, thickness: 1, color: LINE });
    page.drawText("Kategoria i cena", { x: M + 18, y: rowB - 18, size: 8.5, font: reg, color: MUTED });
    const price = item.price_grosze === 0 ? "Zaproszenie" : zl(item.price_grosze);
    const yc = lines(page, [reduced && !ga ? `${item.category_name} · bilet ulgowy` : item.category_name], M + 18, rowB - 34, catW - 30, bold, 10.5, 2);
    page.drawText(price, { x: M + 18, y: yc - 4, size: 13, font: cond, color: ACCENT });
    page.drawText("Kupujący", { x: buyX + 16, y: rowB - 18, size: 8.5, font: reg, color: MUTED });
    lines(page, [order.full_name], buyX + 16, rowB - 34, leftW - catW - 28, bold, 10.5, 3);

    // QR
    const qx = M + W - qrW;
    page.drawLine({ start: { x: qx, y }, end: { x: qx, y: y - cardH }, thickness: 1.5, color: INK, dashArray: [5, 4] });
    const png = await QRCode.toBuffer(t.code, { errorCorrectionLevel: "M", margin: 1, width: 420 });
    const img = await pdf.embedPng(png);
    page.drawImage(img, { x: qx + 17, y: y - 34 - 140, width: 140, height: 140 });
    const short = t.code.slice(0, 12).toUpperCase();
    page.drawText(short, { x: qx + (qrW - cond.widthOfTextAtSize(short, 12)) / 2, y: y - 198, size: 12, font: cond, color: INK });
    for (const [k, l] of ["Pokaż kod przy wejściu.", "Kod działa jeden raz."].entries())
      page.drawText(l, { x: qx + (qrW - reg.widthOfTextAtSize(l, 8.5)) / 2, y: y - 220 - k * 12, size: 8.5, font: reg, color: MUTED });

    y -= cardH + 22;
    page.drawText(`Zamówienie ${order.id.slice(0, 8).toUpperCase()} · zakup ${new Date(order.paid_at ?? order.created_at).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })}`, { x: M, y, size: 9, font: reg, color: MUTED });
    y -= 28;
    page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 1, color: LINE, dashArray: [3, 3] });
    y -= 26;

    const colW = (W - 30) / 2;
    const blocks: [string, string][] = [
      ["Przed wejściem", [ev.entry_note?.trim() || DEFAULT_ENTRY_NOTE,
        reduced ? `Bilet ulgowy – przy wejściu okaż dokument uprawniający do ulgi${ev.reduced_info ? ` (${ev.reduced_info.trim()})` : ""}.` : ""].filter(Boolean).join("\n")],
      ["Zwroty i regulamin", `Zasady zwrotów i wymiany opisuje regulamin sprzedaży: ${env.siteUrl()}/regulamin. Pytania o zamówienie: ${org.supportEmail}.`],
      ["Organizator", `${org.name}\n${org.details}`],
      ["Miejsce", `${v.name}, ${v.hall}\n${[v.street, v.postal_code, v.city].filter(Boolean).join(", ")}`],
    ];
    let yl = y, yr = y;
    blocks.forEach(([h, body], k) => {
      const left = k % 2 === 0;
      const x = left ? M : M + colW + 30;
      let yy = left ? yl : yr;
      page.drawText(h, { x, y: yy, size: 13, font: cond, color: INK });
      yy = para(page, body, x, yy - 18, colW, reg);
      if (left) yl = yy - 16; else yr = yy - 16;
    });

    page.drawLine({ start: { x: M, y: M + 14 }, end: { x: M + W, y: M + 14 }, thickness: 1, color: LINE });
    page.drawText("Bilet ważny wyłącznie z oryginalnym kodem QR.", { x: M, y: M, size: 8, font: reg, color: MUTED });
  }
  return pdf.save();
}
