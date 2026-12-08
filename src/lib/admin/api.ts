import "server-only";
import { NextResponse } from "next/server";
import { dbErrorCode } from "../db";

export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });
export const ok = (data: Record<string, unknown> = {}) => NextResponse.json({ ok: true, ...data });
export const body = (req: Request) => req.json().catch(() => null);
export const rpcFail = (e: { message?: string } | null) => fail(dbErrorCode(e) ?? "DB_ERROR", 409);
export const isId = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s);

/** Pole CSV z ochroną przed formułami w Excelu. */
export function csvCell(v: unknown): string {
  let s = v == null ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export function csv(rows: unknown[][], filename: string): Response {
  const text = "﻿" + rows.map((r) => r.map(csvCell).join(";")).join("\r\n") + "\r\n";
  return new Response(text, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "private, no-store" },
  });
}
