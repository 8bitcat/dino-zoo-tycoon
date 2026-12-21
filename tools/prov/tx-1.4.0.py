# Nya texter i bygge 1.1 / självuppdatering 1.4.0 (rapport 2, r2s6 Game Center): de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs
import json
L = ['de','fr','es','it','pt','nl','nb','da','fi','pl','tr','id','cs']
T = {
"Leaderboards": ["Bestenlisten","Classements","Clasificaciones","Classifiche","Classificações","Ranglijsten","Topplister","Toplister","Tulostaulukot","Rankingi","Liderlik tabloları","Papan peringkat","Žebříčky"],
}
for i, lang in enumerate(L):
    p = f'js/i18n/{lang}.js'; s = open(p, encoding='utf8').read()
    add = ''.join(f'\n  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v[i], ensure_ascii=False)},' for k, v in T.items() if json.dumps(k, ensure_ascii=False) + ':' not in s)
    s = s.rstrip(); assert s.endswith('};'), p
    s = s[:-2].rstrip() + add + '\n};\n'
    open(p, 'w', encoding='utf8').write(s)
print('ok', len(T))
