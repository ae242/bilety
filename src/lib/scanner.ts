import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { env } from "./env";

const COOKIE = "skaner";
const sign = (v: string) => createHmac("sha256", env.scannerSecret()).update(v).digest("hex");

export function pinOk(pin: string): boolean {
  const a = Buffer.from(pin), b = Buffer.from(env.scannerPin());
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function startSession(name: string) {
  const exp = Date.now() + 14 * 3600 * 1000;
  const v = `${encodeURIComponent(name.slice(0, 40))}.${exp}`;
  (await cookies()).set(COOKIE, `${v}.${sign(v)}`, { httpOnly: true, secure: true, sameSite: "strict", path: "/", maxAge: 14 * 3600 });
}

export async function scannerName(): Promise<string | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const i = raw.lastIndexOf(".");
  const v = raw.slice(0, i), sig = raw.slice(i + 1);
  const good = sign(v);
  if (sig.length !== good.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return null;
  const [name, exp] = v.split(".");
  if (Number(exp) < Date.now()) return null;
  return decodeURIComponent(name);
}
