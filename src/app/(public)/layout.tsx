import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const org = process.env.ORGANIZER_NAME ?? "[NAZWA ORGANIZATORA]";
  return (
    <>
      <header className="top"><Link href="/">Jesse Cook · bilety</Link><ThemeToggle /></header>
      {children}
      <footer>
        <span>Organizator: {org}</span>
        <Link href="/regulamin">Regulamin sprzedaży</Link>
        <Link href="/polityka-prywatnosci">Polityka prywatności</Link>
      </footer>
    </>
  );
}
