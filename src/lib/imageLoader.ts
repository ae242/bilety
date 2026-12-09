/**
 * Własny loader dla next/image – zdjęcia z public/img idą z CDN jsDelivr (z repozytorium GitHub),
 * a nie przez optymalizację obrazów i transfer Vercela (tak jak na meskismak.pl, gdzie zdjęcia są z Unsplash).
 *
 * Warianty <nazwa>.w<szer>.webp tworzy scripts/img-variants.sh. Adres jest przypięty do commitu wdrożenia,
 * więc nowe lub podmienione zdjęcie jest widoczne od razu po wdrożeniu (bez starej kopii w cache CDN).
 * Lokalnie (bez VERCEL_GIT_COMMIT_SHA) pliki idą z dysku.
 */
const WIDTHS = [384, 640, 828, 1200, 1920];
const REF = process.env.NEXT_PUBLIC_IMG_REF;
const REPO = "ae242/bilety";

export const cdnImg = (path: string) => (REF ? `https://cdn.jsdelivr.net/gh/${REPO}@${REF}/public${path}` : path);

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  if (!src.startsWith("/img/") || !/\.(jpe?g|png)$/i.test(src)) return src;
  const w = WIDTHS.find((x) => x >= width) ?? WIDTHS[WIDTHS.length - 1];
  return cdnImg(src.replace(/\.(jpe?g|png)$/i, `.w${w}.webp`));
}
