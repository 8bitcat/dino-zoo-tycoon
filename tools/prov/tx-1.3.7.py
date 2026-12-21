# Nya texter i självuppdatering 1.3.7 (rapport 2, r2p3 startpaketet med stenmurar): de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs
import json
L = ['de','fr','es','it','pt','nl','nb','da','fi','pl','tr','id','cs']
T = {
"20,000 coins, a Triceratops egg, stone walls and 50 amber": [
 "20.000 Münzen, ein Triceratops-Ei, Steinmauern und 50 Bernstein",
 "20 000 pièces, un œuf de Triceratops, les murs de pierre et 50 ambre",
 "20.000 monedas, un huevo de Triceratops, muros de piedra y 50 ámbar",
 "20.000 monete, un uovo di Triceratops, muri di pietra e 50 ambra",
 "20.000 moedas, um ovo de Triceratops, muros de pedra e 50 âmbar",
 "20.000 munten, een Triceratops-ei, stenen muren en 50 barnsteen",
 "20 000 mynter, et Triceratops-egg, steinmurer og 50 rav",
 "20.000 mønter, et Triceratops-æg, stenmure og 50 rav",
 "20 000 kolikkoa, Triceratops-muna, kivimuurit ja 50 meripihkaa",
 "20 000 monet, jajo Triceratops, kamienne mury i 50 bursztynu",
 "20.000 altın, bir Triceratops yumurtası, taş duvarlar ve 50 kehribar",
 "20.000 koin, telur Triceratops, tembok batu, dan 50 amber",
 "20 000 mincí, vejce Triceratops, kamenné zdi a 50 jantaru"],
}
for i, lang in enumerate(L):
    p = f'js/i18n/{lang}.js'; s = open(p, encoding='utf8').read()
    add = ''.join(f'\n  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v[i], ensure_ascii=False)},' for k, v in T.items() if json.dumps(k, ensure_ascii=False) + ':' not in s)
    s = s.rstrip(); assert s.endswith('};'), p
    s = s[:-2].rstrip() + add + '\n};\n'
    open(p, 'w', encoding='utf8').write(s)
print('ok', len(T))
