# Nya texter i självuppdatering 1.3.6 (rapport 2, r2p2 Frostpaketet): de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs
import json
L = ['de','fr','es','it','pt','nl','nb','da','fi','pl','tr','id','cs']
T = {
"Frost Pack": ["Frostpaket","Pack Givre","Pack Escarcha","Pacchetto Gelo","Pacote Geada","Vorstpakket","Frostpakken","Frostpakken","Pakkaspaketti","Pakiet Mrozu","Ayaz Paketi","Paket Beku","Mrazivý balíček"],
"3 Winter Eggs, a free Winter Market and 150 amber": [
 "3 Wintereier, ein Gratis-Wintermarkt und 150 Bernstein",
 "3 œufs d'hiver, un Marché d'hiver gratuit et 150 ambre",
 "3 huevos de invierno, un Mercado de invierno gratis y 150 ámbar",
 "3 uova d'inverno, un Mercatino d'inverno gratis e 150 ambra",
 "3 ovos de inverno, um Mercado de inverno grátis e 150 âmbar",
 "3 wintereieren, een gratis wintermarkt en 150 barnsteen",
 "3 vinteregg, et gratis julemarked og 150 rav",
 "3 vinteræg, et gratis julemarked og 150 rav",
 "3 talvimunaa, ilmainen joulutori ja 150 meripihkaa",
 "3 zimowe jaja, darmowy jarmark zimowy i 150 bursztynu",
 "3 kış yumurtası, ücretsiz Kış Pazarı ve 150 kehribar",
 "3 telur musim dingin, Pasar Musim Dingin gratis dan 150 amber",
 "3 zimní vejce, zimní trh zdarma a 150 jantaru"],
"3 Winter Eggs · Winter Market · 150 amber": [
 "3 Wintereier · Wintermarkt · 150 Bernstein",
 "3 œufs d'hiver · Marché d'hiver · 150 ambre",
 "3 huevos · Mercado de invierno · 150 ámbar",
 "3 uova · Mercatino · 150 ambra",
 "3 ovos · Mercado de inverno · 150 âmbar",
 "3 wintereieren · wintermarkt · 150 barnsteen",
 "3 vinteregg · julemarked · 150 rav",
 "3 vinteræg · julemarked · 150 rav",
 "3 talvimunaa · joulutori · 150 meripihkaa",
 "3 zimowe jaja · jarmark · 150 bursztynu",
 "3 kış yumurtası · Kış Pazarı · 150 kehribar",
 "3 telur · Pasar Musim Dingin · 150 amber",
 "3 zimní vejce · zimní trh · 150 jantaru"],
"{0} free": ["{0} gratis","{0} gratuit","{0} gratis","{0} gratis","{0} grátis","{0} gratis","{0} gratis","{0} gratis","{0} ilmaiseksi","{0} za darmo","{0} ücretsiz","{0} gratis","{0} zdarma"],
"Free": ["Gratis","Gratuit","Gratis","Gratis","Grátis","Gratis","Gratis","Gratis","Ilmainen","Za darmo","Ücretsiz","Gratis","Zdarma"],
}
for i, lang in enumerate(L):
    p = f'js/i18n/{lang}.js'; s = open(p, encoding='utf8').read()
    add = ''.join(f'\n  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v[i], ensure_ascii=False)},' for k, v in T.items() if json.dumps(k, ensure_ascii=False) + ':' not in s)
    s = s.rstrip(); assert s.endswith('};'), p
    s = s[:-2].rstrip() + add + '\n};\n'
    open(p, 'w', encoding='utf8').write(s)
print('ok', len(T))
