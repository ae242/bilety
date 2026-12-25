#!/usr/bin/env bash
# Warianty zdjęć do serwowania z CDN jsDelivr (bez transferu z Vercela).
# Dla każdego JPG/PNG w public/img tworzy obok: <nazwa>.w<szer>.webp dla szerokości z listy (bez powiększania).
# Uruchom po dodaniu lub podmianie zdjęcia:  bash scripts/img-variants.sh
set -euo pipefail
WIDTHS="384 640 828 1200 1920"
find public/img -type f \( -name '*.jpg' -o -name '*.jpeg' -o -name '*.png' \) | while read -r f; do
  base="${f%.*}"
  for w in $WIDTHS; do
    out="$base.w$w.webp"
    [ -f "$out" ] && [ "$out" -nt "$f" ] && continue
    convert "$f" -strip -resize "${w}x>" -quality 74 -define webp:method=6 "$out"
  done
done

# Okładki płyt (sklep): mniejsze warianty do srcset; oryginalny JPG zostaje dla Google i mediów społecznościowych.
for f in public/covers/*.jpg; do
  for w in 400 640; do
    out="${f%.*}.w$w.webp"
    [ -f "$out" ] && [ "$out" -nt "$f" ] && continue
    convert "$f" -strip -resize "${w}x>" -quality 74 -define webp:method=6 "$out"
  done
done
