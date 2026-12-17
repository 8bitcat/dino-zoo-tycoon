# Nya texter i 1.1.8 (Dubbel intäkt): de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs
import json
L = ['de','fr','es','it','pt','nl','nb','da','fi','pl','tr','id','cs']
T = {
"Double Income": ["Doppeltes Einkommen","Revenus doublés","Ingresos dobles","Entrate doppie","Renda dupla","Dubbel inkomen","Dobbel inntekt","Dobbelt indtjening","Tuplatulot","Podwójny dochód","Çift gelir","Pendapatan ganda","Dvojitý příjem"],
"Kiosks and the entrance earn twice as much – forever": ["Kioske und Eingang verdienen doppelt – für immer","Kiosques et entrée rapportent le double – pour toujours","Quioscos y entrada ganan el doble, para siempre","Chioschi e ingresso guadagnano il doppio, per sempre","Quiosques e entrada rendem o dobro – para sempre","Kiosken en ingang verdienen dubbel – voor altijd","Kiosker og inngang tjener dobbelt – for alltid","Kiosker og indgang tjener dobbelt – for altid","Kioskit ja sisäänkäynti tuottavat tuplasti – ikuisesti","Kioski i wejście zarabiają podwójnie – na zawsze","Büfeler ve giriş iki kat kazanır – sonsuza dek","Kios dan pintu masuk dapat dua kali lipat – selamanya","Stánky a vstup vydělávají dvojnásob – navždy"],
}
for i, lang in enumerate(L):
    p = f'js/i18n/{lang}.js'; s = open(p, encoding='utf8').read()
    add = ''.join(f'\n  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v[i], ensure_ascii=False)},' for k, v in T.items() if json.dumps(k, ensure_ascii=False) + ':' not in s)
    s = s.rstrip(); assert s.endswith('};'), p
    s = s[:-2].rstrip() + add + '\n};\n'
    open(p, 'w', encoding='utf8').write(s)
print('ok', len(T))
