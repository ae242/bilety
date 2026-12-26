"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote, CalendarDays, TrendingUp, ChartLine, Disc3, DoorOpen, Truck, CircleUser, Hourglass, History, LayoutDashboard, Lock, Mail, Newspaper, Palette, Receipt, Store, Target, UserCog, Users,
  type LucideIcon,
} from "lucide-react";

type Item = { href: string; label: string; icon: LucideIcon; tone: string; badge?: "articles" | "reservations" | "shipping"; admin?: boolean };
type Group = { title?: string; items: Item[] };

/** Menu panelu w kolejności pracy: najpierw sprzedaż, potem analityka, treści i ustawienia. Kolor ikony = grupa. */
const GROUPS: Group[] = [
  { items: [{ href: "/admin", label: "Pulpit", icon: LayoutDashboard, tone: "violet" }] },
  { title: "Sprzedaż biletów", items: [
    { href: "/admin/wydarzenia", label: "Wydarzenia", icon: CalendarDays, tone: "coral" },
    { href: "/admin/zamowienia", label: "Zamówienia online", icon: Receipt, tone: "coral" },
    { href: "/admin/rezerwacje", label: "Rezerwacje 24 h", icon: Hourglass, tone: "coral", badge: "reservations" },
    { href: "/admin/grupy", label: "Grupy", icon: Users, tone: "coral" },
    { href: "/admin/pule", label: "Bileterie", icon: Store, tone: "coral" },
    { href: "/admin/blokady", label: "Blokady miejsc", icon: Lock, tone: "coral" },
    { href: "/admin/wejscia", label: "Wejścia", icon: DoorOpen, tone: "coral" },
  ] },
  { title: "Sklep i wysyłki", items: [
    { href: "/admin/wysylki", label: "Wysyłki", icon: Truck, tone: "violet", badge: "shipping" },
    { href: "/admin/sklep", label: "Płyty i dostawa", icon: Disc3, tone: "violet", admin: true },
  ] },
  { title: "Analityka", items: [
    { href: "/admin/plan", label: "Plan sprzedaży", icon: Target, tone: "teal" },
    { href: "/admin/przychod", label: "Przychód", icon: Banknote, tone: "teal" },
    { href: "/admin/rentownosc", label: "Rentowność", icon: TrendingUp, tone: "teal", admin: true },
    { href: "/admin/analityka", label: "Ruch na stronie", icon: ChartLine, tone: "teal" },
    { href: "/admin/test-wygladu", label: "Test wyglądu", icon: Palette, tone: "teal" },
  ] },
  { title: "Treści i marketing", items: [
    { href: "/admin/artykuly", label: "Artykuły", icon: Newspaper, tone: "pink", badge: "articles" },
    { href: "/admin/newsletter", label: "Newsletter", icon: Mail, tone: "pink" },
  ] },
  { title: "Ustawienia", items: [
    { href: "/admin/uzytkownicy", label: "Użytkownicy", icon: UserCog, tone: "gray", admin: true },
    { href: "/admin/dziennik", label: "Dziennik zmian", icon: History, tone: "gray", admin: true },
    { href: "/admin/konto", label: "Moje konto", icon: CircleUser, tone: "gray" },
  ] },
];

export default function Nav({ isAdmin, badges = {} }: { isAdmin: boolean; badges?: Partial<Record<"articles" | "reservations" | "shipping", number>> }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path === href || path.startsWith(href + "/") || (href === "/admin/wydarzenia" && path.startsWith("/admin/sala/")) || (href === "/admin/grupy" && path.startsWith("/admin/przydzial/")));
  return (
    <nav className="adm-nav" aria-label="Panel">
      {GROUPS.map((g, gi) => {
        const items = g.items.filter((i) => !i.admin || isAdmin);
        if (!items.length) return null;
        return (
          <div key={gi} className="adm-grp" role="group" aria-label={g.title}>
            {g.title && <div className="adm-grp-h">{g.title}</div>}
            {items.map((i) => {
              const n = i.badge ? badges[i.badge] ?? 0 : 0;
              return (
                <Link key={i.href} href={i.href} aria-current={active(i.href) ? "page" : undefined}>
                  <span className={`adm-ic t-${i.tone}`} aria-hidden="true"><i.icon size={17} strokeWidth={2} /></span>
                  <span className="adm-lbl">{i.label}</span>
                  {n > 0 && <span className={`adm-badge t-${i.tone}`} aria-label={`${n} do sprawdzenia`}>{n}</span>}
                </Link>
              );
            })}
          </div>
        );
      })}
    </nav>
  );
}
