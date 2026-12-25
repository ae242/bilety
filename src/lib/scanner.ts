import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "./db";
import { env } from "./env";
import { matchPin, SCANNER_PIN_KEY } from "./scannerPin";

const COOKIE = "skaner";
const sign = (v: string) => createHmac("sha256", env.scannerSecret()).update(v).digest("hex");

export async function pinOk(pin: string): Promise<boolean> {
  const { data, error } = await db().from("app_settings").select("value").eq("key", SCANNER_PIN_KEY).maybeSingle();
  // bez odpowiedzi z bazy nie wpuszczamy – inaczej wróciłby stary PIN
  if (error) throw new Error(`PIN skanera: ${error.message}`);
  return matchPin(pin, data?.value ?? null, env.scannerPin);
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
