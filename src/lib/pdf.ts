import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import QRCode from "qrcode";
import type { OrderView } from "./data";
import { dateLong, isGa, time, zl } from "./format";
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

/** Bilety zamówienia w jednym PDF: jedna strona A4 na miejsce. */
export async function ticketsPdf(order: OrderView): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  pdf.setTitle(`Bilety – ${order.event.title}`);
  const [reg, bold, cond] = await Promise.all(
    ["DejaVuSans.ttf", "DejaVuSans-Bold.ttf", "DejaVuSansCondensed-Bold.ttf"].map(async (f) => pdf.embedFont(await readFile(join(fontDir, f)), { subset: true })),
  );
  const org = env.organizer();
  const ev = order.event;
  const v = ev.venue;
  const valid = order.tickets.filter((t) => t.status !== "void");

  for (const [i, t] of valid.entries()) {
    const item = order.items.find((it) => it.seat_id === t.seat_id)!;
    const page = pdf.addPage([595.28, 841.89]);
    const M = 42, W = 595.28 - 2 * M;
    let y = 841.89 - M;

    page.drawText(org.name, { x: M, y: y - 10, size: 9, font: bold, color: INK });
    const tag = `Bilet elektroniczny ${i + 1}/${valid.length}`;
    page.drawText(tag, { x: M + W - reg.widthOfTextAtSize(tag, 9), y: y - 10, size: 9, font: reg, color: MUTED });
    y -= 30;

    // karta biletu
    const cardH = 250, qrW = 175;
    page.drawRectangle({ x: M, y: y - cardH, width: W, height: cardH, borderColor: INK, borderWidth: 1.5 });
    page.drawRectangle({ x: M, y: y - 104, width: W - qrW, height: 104, color: INK });
    page.drawText(`${v.name} · ${v.hall}`, { x: M + 20, y: y - 26, size: 9, font: bold, color: rgb(1, 0.54, 0.5) });
    page.drawText(ev.title.replace(/ – .*/, ""), { x: M + 20, y: y - 58, size: 30, font: cond, color: rgb(1, 1, 1) });
    const when = `${dateLong(ev.starts_at)} · godz. ${time(ev.starts_at)}`;
    page.drawText(when.charAt(0).toUpperCase() + when.slice(1), { x: M + 20, y: y - 78, size: 11, font: reg, color: rgb(1, 1, 1) });
    const addr = [ev.doors_at ? `Otwarcie drzwi ${time(ev.doors_at)}` : null, [v.street, v.postal_code, v.city].filter(Boolean).join(", ")].filter(Boolean).join(" · ");
    page.drawText(addr, { x: M + 20, y: y - 94, size: 8.5, font: reg, color: rgb(0.8, 0.8, 0.82) });

    const ga = isGa(item.seat.section);
    const cells: [string, string][] = ga
      ? [["Bilet", "Nienumerowany"], ["Miejsce", "Wolny wybór"]]
      : [["Sektor", item.seat.section], ["Rząd", item.seat.row_label], ["Miejsce", String(item.seat.number)]];
    const cw = (W - qrW) / cells.length;
    cells.forEach(([k, val], c) => {
      const cx = M + c * cw;
      if (c) page.drawLine({ start: { x: cx, y: y - 104 }, end: { x: cx, y: y - 170 }, thickness: 1, color: LINE });
      page.drawText(k, { x: cx + 18, y: y - 122, size: 8.5, font: reg, color: MUTED });
      let size = 22;
      while (cond.widthOfTextAtSize(val, size) > cw - 30 && size > 11) size -= 1;
      page.drawText(val, { x: cx + 18, y: y - 150, size, font: cond, color: c === cells.length - 1 ? ACCENT : INK });
    });
    page.drawLine({ start: { x: M, y: y - 170 }, end: { x: M + W - qrW, y: y - 170 }, thickness: 1, color: LINE });
    page.drawText("Kategoria i cena", { x: M + 18, y: y - 190, size: 8.5, font: reg, color: MUTED });
    page.drawText(`${item.category_name} · ${item.price_grosze === 0 ? "Zaproszenie" : zl(item.price_grosze)}`, { x: M + 18, y: y - 208, size: 12, font: bold, color: INK });
    page.drawText("Kupujący", { x: M + 18 + ((W - qrW) / 3) * 1.6, y: y - 190, size: 8.5, font: reg, color: MUTED });
    page.drawText(order.full_name.slice(0, 32), { x: M + 18 + ((W - qrW) / 3) * 1.6, y: y - 208, size: 11, font: bold, color: INK });

    // QR
    const qx = M + W - qrW;
    page.drawLine({ start: { x: qx, y }, end: { x: qx, y: y - cardH }, thickness: 1.5, color: INK, dashArray: [5, 4] });
    const png = await QRCode.toBuffer(t.code, { errorCorrectionLevel: "M", margin: 1, width: 420 });
    const img = await pdf.embedPng(png);
    page.drawImage(img, { x: qx + 17, y: y - 30 - 140, width: 140, height: 140 });
    const short = t.code.slice(0, 12).toUpperCase();
    page.drawText(short, { x: qx + (qrW - cond.widthOfTextAtSize(short, 12)) / 2, y: y - 192, size: 12, font: cond, color: INK });
    for (const [k, l] of ["Pokaż kod przy wejściu.", "Kod działa jeden raz."].entries())
      page.drawText(l, { x: qx + (qrW - reg.widthOfTextAtSize(l, 8.5)) / 2, y: y - 212 - k * 12, size: 8.5, font: reg, color: MUTED });

    y -= cardH + 22;
    page.drawText(`Zamówienie ${order.id.slice(0, 8).toUpperCase()} · zakup ${new Date(order.paid_at ?? order.created_at).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })}`, { x: M, y, size: 9, font: reg, color: MUTED });
    y -= 28;
    page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: 1, color: LINE, dashArray: [3, 3] });
    y -= 26;

    const colW = (W - 30) / 2;
    const blocks: [string, string][] = [
      ["Przed wejściem", "Drzwi otwieramy przed koncertem; po rozpoczęciu wejście na salę tylko w przerwie. Kod QR wpuszcza jedną osobę i działa raz – nie publikuj zdjęcia biletu. Bilet możesz pokazać na telefonie albo wydrukowany."],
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
