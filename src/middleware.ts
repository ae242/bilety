import { NextResponse, type NextRequest } from "next/server";

/**
 * Jedna aplikacja, dwie domeny:
 * - bilety.elfandango.pl – sprzedaż biletów (całe drzewo aplikacji),
 * - elfandango.pl – wizytówka Fandango Polska, serwowana z /fandango.
 * Na domenie biletów /fandango* przekierowuje na elfandango.pl (strona jest już opublikowana pod własną domeną).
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
    // dawny podgląd wariantu B – wybrany wariant jest już na stronie głównej
    if (pathname === "/wersja-b" || pathname.startsWith("/wersja-b/")) { const home = req.nextUrl.clone(); home.pathname = "/"; return NextResponse.redirect(home, 301); }
    if (pathname === "/regulamin" || pathname === "/polityka-prywatnosci") return NextResponse.redirect(`https://bilety.elfandango.pl${pathname}`, 308);
    // strony, które istnieją tylko w bileterii (koncerty, płyty, kontakt) – inaczej 404
    if (/^\/((jesse-cook|piotr-restecki)-[a-z]+-\d{4}|plyty(\/[a-z0-9-]+)?|o-nas|kontakt|dla-mediow)\/?$/.test(pathname)) {
      return NextResponse.redirect(`https://bilety.elfandango.pl${pathname}${req.nextUrl.search}`, 301);
    }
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

  // stary podgląd na domenie biletów → ta sama strona na elfandango.pl (wariant B nie istnieje – na stronę główną)
  if (pathname === "/fandango" || pathname.startsWith("/fandango/")) {
    const rest = pathname.replace(/^\/fandango/, "") || "/";
    const target = new URL(rest.startsWith("/wersja-b") ? "/" : rest, "https://elfandango.pl");
    if (!rest.startsWith("/wersja-b")) target.search = req.nextUrl.search;
    return NextResponse.redirect(target, 301);
  }
  return NextResponse.next();
}

export const config = {
  // pliki statyczne, obrazy i API zostają wspólne dla obu domen
  matcher: ["/((?!_next/|api/|img/|fonts/|favicon\\.ico|icon[-0-9]*\\.png|apple-icon\\.png|audio/|manifest\\.webmanifest|regulamin\\.pdf).*)"],
};
