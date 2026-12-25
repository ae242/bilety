import { verifyPassword } from "./admin/password";

export const SCANNER_PIN_KEY = "scanner_pin";
/** Nowy PIN: same cyfry, 6–12 (klawiatura numeryczna na telefonie). */
export const validPin = (pin: string) => /^\d{6,12}$/.test(pin);

/** PIN z panelu (skrót) ma pierwszeństwo; dopóki go nie ustawiono, działa PIN ze zmiennej SCANNER_PIN. */
export async function matchPin(pin: string, storedHash: string | null, envPin: () => string): Promise<boolean> {
  if (storedHash) return verifyPassword(pin, storedHash);
  return pin === envPin();
}
