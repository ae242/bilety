import { NextResponse, type NextRequest } from "next/server";

/**
 * Jedna aplikacja, dwie domeny:
 * - bilety.elfandango.pl – sprzedaż biletów (całe drzewo aplikacji),
 * - elfandango.pl – wizytówka Fandango Polska, serwowana z /fandango.
 * Na domenie biletów /fandango* przekierowuje na elfandango.pl (strona jest już opublikowana pod własną domeną).
 */
const MAIN_HOSTS = new Set(["elfandango.pl", "www.elfandango.pl"]);

/** Po połączeniu domen: elfandango.pl obsługuje wszystko, a bilety.elfandango.pl tylko przekierowuje (301). /api zostaje (matcher). */
function merged(req: NextRequest, host: string) {
  const { pathname, search } = req.nextUrl;
  const clean = pathname === "/fandango" || pathname.startsWith("/fandango/") ? pathname.replace(/^\/fandango/, "") || "/" : null;

  if (host === "bilety.elfandango.pl") {
    const path = clean ?? (pathname === "/" ? "/bilety" : pathname);
    const target = new URL(path.startsWith("/wersja-b") ? "/" : path, "https://elfandango.pl");
    target.search = search;
    return NextResponse.redirect(target, 301);
  }
  const go = (path: string, status: 301 | 308) => { const u = req.nextUrl.clone(); u.pathname = path; return NextResponse.redirect(u, status); };
  if (host === "www.elfandango.pl") { const u = req.nextUrl.clone(); u.host = "elfandango.pl"; u.port = ""; return NextResponse.redirect(u, 308); }
  if (clean) return go(clean, 308);
  if (pathname === "/wersja-b" || pathname.startsWith("/wersja-b/")) return go("/", 301);
  // stare adresy WordPressa
  if (/^\/wp-content\/uploads\/.*polityka/i.test(pathname)) return go("/polityka-prywatnosci", 301);
  if (/^\/wp-content\/uploads\/.*regulamin/i.test(pathname)) return go("/regulamin", 301);
  if (/^\/(wp-|feed|comments|category|tag|author\/|\d{4}\/|xmlrpc|index\.php)/.test(pathname) || (pathname === "/" && (req.nextUrl.searchParams.has("p") || req.nextUrl.searchParams.has("page_id")))) {
    const u = req.nextUrl.clone(); u.pathname = "/"; u.search = ""; return NextResponse.redirect(u, 301);
  }
  const rewrite = (path: string) => { const u = req.nextUrl.clone(); u.pathname = path; return NextResponse.rewrite(u); };
  if (pathname === "/bilety") return rewrite("/");
  if (pathname === "/") return rewrite("/fandango");
  if (/^\/(festiwal|newsletter|aktualnosci|wesprzyj)(\/|$)/.test(pathname)) return rewrite(`/fandango${pathname}`);
  return NextResponse.next();
}

export function middleware(req: NextRequest) {
  const host = (req.headers.get("host") ?? "").split(":")[0].toLowerCase();
  if (process.env.NEXT_PUBLIC_SINGLE_DOMAIN === "1") return merged(req, host);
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
  matcher: ["/((?!_next/|api/|img/|fonts/|favicon\\.ico|icon[-0-9]*\\.png|apple-icon\\.png|audio/|manifest\\.webmanifest|regulamin\\.pdf|statut-fandango-polska\\.pdf).*)"],
};
