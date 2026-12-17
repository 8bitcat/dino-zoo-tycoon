# Nya texter i 1.1.7 (köpen i rätt ögonblick): de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs
import json
L = ['de','fr','es','it','pt','nl','nb','da','fi','pl','tr','id','cs']
T = {
"+1 incubator": ["+1 Brutkasten","+1 incubateur","+1 incubadora","+1 incubatrice","+1 incubadora","+1 broedmachine","+1 rugemaskin","+1 rugemaskine","+1 hautomo","+1 inkubator","+1 kuluçka","+1 inkubator","+1 inkubátor"],
"Mystery egg": ["Rätsel-Ei","Œuf mystère","Huevo misterioso","Uovo misterioso","Ovo misterioso","Mysterie-ei","Mysterieegg","Mysterieæg","Mysteerimuna","Tajemnicze jajo","Gizemli yumurta","Telur misteri","Tajemné vejce"],
"Not found yet – mystery eggs hatch random species.": ["Noch nicht gefunden – Rätsel-Eier brüten zufällige Arten aus.","Pas encore trouvé – les œufs mystère donnent des espèces au hasard.","Aún no encontrado: los huevos misteriosos dan especies al azar.","Non ancora trovato: le uova misteriose schiudono specie a caso.","Ainda não encontrado – ovos misteriosos chocam espécies aleatórias.","Nog niet gevonden – mysterie-eieren geven willekeurige soorten.","Ikke funnet ennå – mysterieegg klekker tilfeldige arter.","Ikke fundet endnu – mysterieæg udklækker tilfældige arter.","Ei vielä löydetty – mysteerimunista kuoriutuu satunnaisia lajeja.","Jeszcze nie znaleziony – z tajemniczych jaj wykluwają się losowe gatunki.","Henüz bulunmadı – gizemli yumurtalardan rastgele türler çıkar.","Belum ditemukan – telur misteri menetaskan spesies acak.","Zatím nenalezen – z tajemných vajec se líhnou náhodné druhy."],
}
for i, lang in enumerate(L):
    p = f'js/i18n/{lang}.js'; s = open(p, encoding='utf8').read()
    add = ''.join(f'\n  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v[i], ensure_ascii=False)},' for k, v in T.items() if json.dumps(k, ensure_ascii=False) + ':' not in s)
    s = s.rstrip(); assert s.endswith('};'), p
    s = s[:-2].rstrip() + add + '\n};\n'
    open(p, 'w', encoding='utf8').write(s)
print('ok', len(T))
