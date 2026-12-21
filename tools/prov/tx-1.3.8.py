# Nya texter i självuppdatering 1.3.8 (rapport 2, r2p4 dubbla det parken tjänade): de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs
import json
L = ['de','fr','es','it','pt','nl','nb','da','fi','pl','tr','id','cs']
T = {
"Double": ["Verdoppeln","Doubler","Duplicar","Raddoppia","Dobrar","Verdubbelen","Doble","Fordobl","Tuplaa","Podwój","İkiye katla","Gandakan","Zdvojnásobit"],
"Doubled!": ["Verdoppelt!","Doublé !","¡Duplicado!","Raddoppiato!","Dobrado!","Verdubbeld!","Doblet!","Fordoblet!","Tuplattu!","Podwojone!","İkiye katlandı!","Digandakan!","Zdvojnásobeno!"],
}
for i, lang in enumerate(L):
    p = f'js/i18n/{lang}.js'; s = open(p, encoding='utf8').read()
    add = ''.join(f'\n  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v[i], ensure_ascii=False)},' for k, v in T.items() if json.dumps(k, ensure_ascii=False) + ':' not in s)
    s = s.rstrip(); assert s.endswith('};'), p
    s = s[:-2].rstrip() + add + '\n};\n'
    open(p, 'w', encoding='utf8').write(s)
print('ok', len(T))
