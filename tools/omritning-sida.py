# Tornsidan med före och efter (omritningen 23 dec 2026): python tools/omritning-sida.py
# Läser tools/out/omritning/<scen>-{fore,efter}.png och skriver index.html + b/*.jpg i tornets rapportmapp.
import os
from PIL import Image
ROT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
B = os.path.join(ROT, 'tools', 'out', 'omritning')
UT = 'D:/GamesProjects/kontrolltorn/app/rapporter/jag-skulle-vilja-gora-ett-dino-zoo-tycoo-omritning'
os.makedirs(UT + '/b', exist_ok=True)
G = [
 ('ikon', 'Appikonen och loggan', [('ikon', 'Appikonen'), ('loggan', 'Loggan'), ('start', 'Startskärmen')]),
 ('dinosaurier', 'Dinosaurierna', [('dino-a', 'Dinosaurierna 1'), ('dino-b', 'Dinosaurierna 2'), ('dino-c', 'Dinosaurierna 3'), ('dino-d', 'Dinosaurierna 4'), ('dino-e', 'Dinosaurierna 5'), ('mutationer', 'Mutationerna'), ('agg', 'Äggen')]),
 ('parken', 'Parken', [('park-mitten', 'Mitten av parken'), ('park-rex', 'Tyrannosaurusen'), ('park-raptor', 'Raptorerna'), ('park-trike', 'Triceratopsen'), ('park-stego', 'Stegosaurusen'), ('park-kiosker', 'Kioskerna'), ('park-entre', 'Entrén'), ('vinter', 'Vinterparken'), ('kvall', 'Kväll')]),
 ('byggnader', 'Natur, byggnader och folk', [('natur', 'Natur'), ('butiker', 'Butiker'), ('service', 'Bänkar, lampor och annat'), ('byggnader', 'Byggnader'), ('folk', 'Gäster och personal')]),
 ('ikoner', 'Ikonerna', [('ikoner', 'Alla ikoner')]),
 ('bygga', 'Bygga', [('bygg-path', 'Vägar'), ('bygg-enc', 'Inhägnader'), ('bygg-shop', 'Butiker'), ('bygg-need', 'För gästerna')]),
 ('menyer', 'Menyer och rutor', [('klackning', 'Kläckningen'), ('klackeri', 'Kläckeriet'), ('aggbutik', 'Äggbutiken'), ('dinoboken', 'Dinoboken'), ('dinoboken-rex', 'Dinoboken, en art'), ('forskning', 'Forskningslabbet'), ('dinosaurien', 'En dinosaurie'), ('inhagnad', 'En inhägnad'), ('kiosken', 'En kiosk'), ('personal', 'Personalen'), ('parken', 'Din park'), ('niva', 'Ny parknivå'), ('butiken', 'Butiken'), ('gava', 'Dagens belöning'), ('uppdrag', 'Dagens uppdrag'), ('vinterruta', 'Vinterrutan'), ('paus', 'Paus'), ('vanner', 'Spela ihop'), ('installningar', 'Inställningar')]),
]
def fall(n, titel):
    r = f'<div class="par"><h3>{titel}</h3>'
    for v, t in (('fore', 'Före'), ('efter', 'Efter')):
        im = Image.open(f'{B}/{n}-{v}.png').convert('RGB'); im.save(f'{UT}/b/{n}-{v}.jpg', quality=88, optimize=True)
        r += f'<figure><img loading="lazy" width="{im.width}" height="{im.height}" src="b/{n}-{v}.jpg" alt="{titel} {t.lower()}"><figcaption{" class=e" if v == "efter" else ""}>{t}</figcaption></figure>'
    return r + '</div>'
n = sum(len(x[2]) for x in G)
css = 'body{margin:0;background:#2a2018;color:#fff4dc;font:16px/1.5 system-ui,sans-serif}header{background:#4c8a36;padding:18px 20px;border-bottom:4px solid #c48a50}h1{margin:0 0 4px;font-size:22px}header p{margin:0;max-width:75ch}nav{position:sticky;top:0;background:#2a2018f2;padding:6px 12px;overflow-x:auto;white-space:nowrap;z-index:2;border-bottom:1px solid #56412e}nav a{display:inline-block;color:#f6d050;text-decoration:none;margin-right:14px;padding:10px 0}main{max-width:1500px;margin:0 auto;padding:12px}section{margin:0 0 28px;scroll-margin-top:56px}h2{font-size:20px;border-bottom:2px solid #56412e;padding-bottom:4px}h2 span{font-size:14px;color:#c8b494;font-weight:normal}h3{grid-column:1/-1;margin:0;font-size:16px}.rut{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,440px),1fr));gap:14px}.par{display:grid;grid-template-columns:1fr 1fr;gap:8px;background:#3a2c20;padding:10px;border-radius:8px}figure{margin:0}img{width:100%;height:auto;border-radius:4px;display:block}figcaption{font-size:14px;color:#c8b494}figcaption.e{color:#a8d65a;font-weight:600}'
h = f'<!doctype html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dino Zoo Tycoon – omritningen, före och efter</title><style>{css}</style></head><body>'
h += f'<header><h1>Dino Zoo Tycoon – all grafik är omritad</h1><p>{n} vyer, före till vänster och efter till höger. Dinosaurierna, äggen, marken, husen, folket, ikonerna, menyerna, loggan och appikonen är ritade på nytt i kod. Ute som självuppdatering 1.3.11. Den nya appikonen och de nya App Store-bilderna är klara, men de väntar tills A/B-testet av bilderna i App Store är slut. En ny appversion skulle avbryta testet.</p></header><nav>'
h += ''.join(f'<a href="#{i}">{t}</a> ' for i, t, _ in G) + '</nav><main>'
for i, t, L in G: h += f'<section id="{i}"><h2>{t} <span>{len(L)} {"vy" if len(L) == 1 else "vyer"}</span></h2><div class="rut">' + ''.join(fall(*x) for x in L) + '</div></section>'
open(UT + '/index.html', 'w', encoding='utf8').write(h + '</main></body></html>')
print(n, 'vyer')
