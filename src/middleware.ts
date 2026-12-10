import { NextResponse, type NextRequest } from "next/server";

/**
 * Jedna aplikacja, dwie domeny:
 * - bilety.elfandango.pl – sprzedaż biletów (całe drzewo aplikacji),
 * - elfandango.pl – wizytówka Fandango Polska, serwowana z /fandango.
 * Na domenie biletów /fandango to podgląd (noindex) do czasu przełączenia DNS.
 */
const MAIN_HOSTS = new Set(["elfandango.pl", "www.elfandango.pl"]);

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  const { pathname } = req.nextUrl;

  if (MAIN_HOSTS.has(host)) {
    if (host.startsWith("www.")) {
      const u = req.nextUrl.clone(); u.host = "elfandango.pl"; u.port = "";
      return NextResponse.redirect(u, 308);
    }
    if (pathname.startsWith("/fandango")) {
      const u = req.nextUrl.clone(); u.pathname = pathname.replace(/^\/fandango/, "") || "/";
      return NextResponse.redirect(u, 308);
    }
    if (pathname === "/regulamin" || pathname === "/polityka-prywatnosci") return NextResponse.redirect(`https://bilety.elfandango.pl${pathname}`, 308);
    // stare adresy WordPressa: dokumenty do bileterii, reszta na stronę główną
    if (/^\/wp-content\/uploads\/.*polityka/i.test(pathname)) return NextResponse.redirect("https://bilety.elfandango.pl/polityka-prywatnosci", 301);
    if (/^\/wp-content\/uploads\/.*regulamin/i.test(pathname)) return NextResponse.redirect("https://bilety.elfandango.pl/regulamin", 301);
    if (/^\/(wp-|feed|comments|category|tag|author|\d{4}\/|xmlrpc|index\.php)/.test(pathname) || req.nextUrl.searchParams.has("p") || req.nextUrl.searchParams.has("page_id")) {
      const home = req.nextUrl.clone(); home.pathname = "/"; home.search = "";
      return NextResponse.redirect(home, 301);
    }
    const u = req.nextUrl.clone();
    u.pathname = pathname === "/" ? "/fandango" : `/fandango${pathname}`;
    return NextResponse.rewrite(u);
  }

  if (pathname === "/fandango" || pathname.startsWith("/fandango/")) {
    const res = NextResponse.next();
    res.headers.set("X-Robots-Tag", "noindex, nofollow");
    return res;
  }
  return NextResponse.next();
}

export const config = {
  // pliki statyczne, obrazy i API zostają wspólne dla obu domen
  matcher: ["/((?!_next/|api/|img/|fonts/|favicon\\.ico|icon\\.png|apple-icon\\.png|manifest\\.webmanifest|regulamin\\.pdf).*)"],
};
