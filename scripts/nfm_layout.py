"""Nowy układ współrzędnych Sali Głównej NFM (Wrocław) – wygląd jak na zdjęciach sali.

Zachowuje wszystkie miejsca (poziom, sekcja, rząd, numer), kolejność numerów w rzędzie i przejścia
(przerwy między blokami), a zmienia tylko x, y i rysunek sali (obrys, estrada, podpisy).
Wspólna rama dla wszystkich poziomów: estrada u góry, środek sali x = 500.

Uruchom:  python3 scripts/nfm_layout.py   (nadpisuje data/halls.json i tworzy SQL w /tmp/nfm_layout.sql)
"""
import json, math
from collections import defaultdict
from pathlib import Path

root = Path(__file__).resolve().parent.parent
H = json.load(open(root / "data" / "halls.json"))
V = next(v for v in H["venues"] if v["slug"] == "nfm-wroclaw")
P = 13.0          # odstęp miejsc w rzędzie
CX = 500.0

rows = defaultdict(list)
for s in V["seats"]:
    rows[(s[0], s[1], s[2])].append(s)


def steps(ss):
    """Odstępy między kolejnymi miejscami (w jednostkach P), z zachowaniem przejść z dotychczasowego planu."""
    ss.sort(key=lambda s: s[3])
    d = [math.dist((ss[i][4], ss[i][5]), (ss[i + 1][4], ss[i + 1][5])) for i in range(len(ss) - 1)]
    if not d:
        return ss, []
    med = sorted(d)[len(d) // 2]
    out = []
    for x in d:
        r = x / med
        out.append(1.0 if r < 1.6 else min(r, 15.0))
    return ss, out


def place(ss, path_len, point, reverse=False):
    """Rozkłada miejsca symetrycznie wokół środka ścieżki (parametr długości 0..path_len)."""
    ss, st = steps(ss)
    total = sum(st) * P
    t0 = (path_len - total) / 2
    ts = [t0]
    for g in st:
        ts.append(ts[-1] + g * P)
    if reverse:
        ts = [path_len - t for t in ts]
    for s, t in zip(ss, ts):
        x, y = point(t)
        s[4], s[5] = round(x, 1), round(y, 1)


def left_to_right(ss):
    ss.sort(key=lambda s: s[3])
    return ss[0][4] <= ss[-1][4]


def straight(ss, y0, curve=0.00022):
    """Rząd parteru: prawie prosty, lekko wygięty ku estradzie."""
    L = 2000.0
    def pt(t):
        x = CX - L / 2 + t
        return x, y0 + curve * (x - CX) ** 2
    place(ss, L, pt, reverse=not left_to_right(ss))


def u_up(ss, yc, w):
    """Rząd w kształcie U otwartego do estrady (amfiteatr, balkony): lewy bok w dół, łuk z tyłu sali, prawy bok w górę."""
    side = 600.0
    arc = math.pi * w
    L = side * 2 + arc
    def pt(t):
        if t < side:
            return CX - w, yc - side + t
        if t < side + arc:
            a = math.pi - (t - side) / w          # od lewej (π) przez dół (π/2) do prawej (0)
            return CX + w * math.cos(a), yc + w * math.sin(a)
        return CX + w, yc - (t - side - arc)
    place(ss, L, pt, reverse=not left_to_right(ss))


def u_down(ss, yc, w):
    """Rząd chóru: łuk za estradą, boki schodzą wzdłuż estrady."""
    side = 600.0
    arc = math.pi * w
    L = side * 2 + arc
    def pt(t):
        if t < side:
            return CX - w, yc + side - t
        if t < side + arc:
            a = math.pi + (t - side) / w          # od lewej (π) przez górę (3π/2) do prawej (2π)
            return CX + w * math.cos(a), yc + w * math.sin(a)
        return CX + w, yc + (t - side - arc)
    place(ss, L, pt, reverse=not left_to_right(ss))


def vertical(ss, x, y_top):
    ss.sort(key=lambda s: s[3])
    down = ss[0][5] <= ss[-1][5]
    L = 2000.0
    place(ss, L, lambda t: (x, y_top - 1000 + t), reverse=not down)
    # wyrównanie do y_top (początek rzędu przy estradzie)
    m = min(s[5] for s in ss)
    for s in ss:
        s[5] = round(s[5] - m + y_top, 1)


ROM = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII"]

# Parter: rzędy przed estradą (Ia–Ie) i rzędy I–XVII.
for i, r in enumerate(["Ia", "Ib", "Ic", "Id", "Ie"]):
    straight(rows[("P", "Parter", r)], 272 + i * 19)
for j, r in enumerate(ROM):
    straight(rows[("P", "Parter", r)], 384 + j * 21)
# Amfiteatr: podkowa wokół tyłu parteru.
for k, r in enumerate(ROM[:6]):
    u_up(rows[("P", "Amfiteatr", r)], 430, 338 + k * 21)
# Balkon 1 i chór (ten sam poziom).
for k, r in enumerate(ROM[:4]):
    u_up(rows[("B1", "Balkon 1", r)], 410, 380 + k * 22)
for k, r in enumerate(["Ia", "Ib", "I", "II", "III"]):
    u_down(rows[("B1", "Chór", r)], 250, 172 + k * 21)
# Balkony 2 i 3: tył sali + pojedyncze rzędy wzdłuż ścian.
for k, r in enumerate(ROM[:4]):
    u_up(rows[("B2", "Balkon 2", r)], 420, 400 + k * 22)
vertical(rows[("B2", "Balkon 2 · strona lewa", "L")], CX - 455, 250)
vertical(rows[("B2", "Balkon 2 · strona prawa", "P")], CX + 455, 250)
for k, r in enumerate(ROM[:5]):
    u_up(rows[("B3", "Balkon 3", r)], 420, 400 + k * 22)
vertical(rows[("B3", "Balkon 3 · strona lewa", "L")], CX - 455, 470)
vertical(rows[("B3", "Balkon 3 · strona prawa", "P")], CX + 455, 470)

# Rysunek sali: obrys, estrada (półkole za linią frontu), podpisy.
OUT = "M 140 -40 L 860 -40 Q 985 -40 985 90 L 985 640 Q 985 930 640 930 L 360 930 Q 15 930 15 640 L 15 90 Q 15 -40 140 -40 Z"
STAGE = "M 340 252 L 660 252 L 660 232 A 160 160 0 0 0 340 232 Z"
lab = lambda x, y, t, size=15: {"x": x, "y": y, "t": t, "s": size}
common = {"outline": OUT, "stagePath": STAGE, "view": [0, -55, 1000, 1000]}
V["layout"] = {
    "seatRadius": 5.6,
    "levels": [
        {"id": "P", "name": "Parter i Amfiteatr", "stage": [340, 92, 320, 160], "stageLabel": "Scena", **common,
         "labels": [lab(500, 262, "rzędy Ia–Ie (przed sceną)", 11), lab(500, 750, "Parter", 18), lab(500, 900, "Amfiteatr", 18)]},
        {"id": "B1", "name": "Balkon 1 i Chór", "stage": [340, 92, 320, 160], "stageLabel": "Scena", **common,
         "labels": [lab(500, -20, "Chór", 18), lab(500, 900, "Balkon 1", 18)]},
        {"id": "B2", "name": "Balkon 2", "stage": [340, 92, 320, 160], "stageLabel": "Scena", **common,
         "labels": [lab(500, 905, "Balkon 2", 18), lab(70, 230, "lewa strona", 12), lab(930, 230, "prawa strona", 12)]},
        {"id": "B3", "name": "Balkon 3", "stage": [340, 92, 320, 160], "stageLabel": "Scena", **common,
         "labels": [lab(500, 925, "Balkon 3", 18), lab(70, 450, "lewa strona", 12), lab(930, 450, "prawa strona", 12)]},
    ],
}
json.dump(H, open(root / "data" / "halls.json", "w"), ensure_ascii=False)

# SQL do bazy na żywo: współrzędne miejsc i rysunek sali.
vals = ",\n".join(f"('{s[1].replace(chr(39), chr(39) * 2)}','{s[2]}',{s[3]},{s[4]},{s[5]})" for s in V["seats"])
sql = f"""-- NFM: nowy rysunek Sali Głównej (współrzędne miejsc i obrys). Miejsca i ich kategorie bez zmian.
update venues set layout = '{json.dumps(V["layout"], ensure_ascii=False).replace("'", "''")}'::jsonb where slug = 'nfm-wroclaw';
update seats s set x = v.x, y = v.y
  from (values
{vals}
  ) as v(section, row_label, number, x, y), venues vn
 where vn.slug = 'nfm-wroclaw' and s.venue_id = vn.id and s.section = v.section and s.row_label = v.row_label and s.number = v.number;
"""
Path("/tmp/nfm_layout.sql").write_text(sql)
print("ok", len(V["seats"]))
