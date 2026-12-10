"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const LINKS: ([string, string] | null)[] = [
  ["/admin", "Pulpit"], ["/admin/plan", "Plan sprzedaży"], ["/admin/analityka", "Analityka"], ["/admin/test-wygladu", "Test wyglądu"], ["/admin/zamowienia", "Zamówienia"], null,
  ["/admin/grupy", "Rezerwacje grupowe"], ["/admin/pule", "Pule bileterii"], ["/admin/blokady", "Blokady"], null,
  ["/admin/newsletter", "Newsletter"], ["/admin/artykuly", "Artykuły"], null,
];

export default function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const links = [...LINKS, ...(isAdmin ? [["/admin/uzytkownicy", "Użytkownicy"], ["/admin/dziennik", "Dziennik zmian"]] as [string, string][] : []), ["/admin/konto", "Moje konto"] as [string, string]];
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  const ref = useRef<HTMLElement>(null);
  // Na telefonie menu przewija się poziomo – pokaż aktywną zakładkę.
  useEffect(() => {
    const nav = ref.current, a = nav?.querySelector<HTMLElement>("a[aria-current=page]");
    if (nav && a && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: nav.scrollLeft + a.getBoundingClientRect().left - nav.getBoundingClientRect().left - nav.clientWidth / 2 + a.offsetWidth / 2 });
  }, [path]);
  return (
    <nav ref={ref} className="adm-nav" aria-label="Panel">
      {links.map((l, i) => l ? <Link key={l[0]} href={l[0]} aria-current={active(l[0]) ? "page" : undefined}>{l[1]}</Link> : <div key={i} className="sep" />)}
    </nav>
  );
}
