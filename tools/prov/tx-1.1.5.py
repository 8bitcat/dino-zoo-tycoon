# Nya texter i 1.1.5 (safarijeepen): de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs
import json
L = ['de','fr','es','it','pt','nl','nb','da','fi','pl','tr','id','cs']
T = {
"Safari jeep": ["Safari-Jeep","Jeep safari","Jeep safari","Jeep safari","Jipe safári","Safarijeep","Safarijeep","Safarijeep","Safarijeeppi","Jeep safari","Safari cipi","Jip safari","Safari džíp"],
"The safari jeep is off! Guests ride past the enclosures – and pay for the ticket.": ["Der Safari-Jeep fährt los! Gäste fahren an den Gehegen vorbei – und zahlen für das Ticket.","Le jeep safari démarre ! Les visiteurs passent devant les enclos – et paient le billet.","¡El jeep safari arranca! Los visitantes pasan junto a los recintos y pagan el billete.","Il jeep safari parte! I visitatori passano accanto ai recinti e pagano il biglietto.","A jipe safári partiu! Os visitantes passam pelos cercados – e pagam o bilhete.","De safarijeep vertrekt! Bezoekers rijden langs de verblijven – en betalen voor het kaartje.","Safarijeepen kjører! Gjestene kjører forbi innhegningene – og betaler billetten.","Safarijeepen kører! Gæsterne kører forbi indhegningerne – og betaler billetten.","Safarijeeppi lähtee! Vieraat ajavat aitausten ohi – ja maksavat lipun.","Jeep safari rusza! Goście jadą obok wybiegów – i płacą za bilet.","Safari cipi yola çıktı! Ziyaretçiler alanların yanından geçer ve bileti öder.","Jip safari berangkat! Pengunjung melewati kandang – dan membayar tiketnya.","Safari džíp vyráží! Návštěvníci projíždějí kolem výběhů – a platí za lístek."],
}
for i, lang in enumerate(L):
    p = f'js/i18n/{lang}.js'; s = open(p, encoding='utf8').read()
    add = ''.join(f'\n  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v[i], ensure_ascii=False)},' for k, v in T.items() if json.dumps(k, ensure_ascii=False) + ':' not in s)
    s = s.rstrip(); assert s.endswith('};'), p
    s = s[:-2].rstrip() + add + '\n};\n'
    open(p, 'w', encoding='utf8').write(s)
print('ok', len(T))
