# Nya texter i 1.1.2 (matningsshow): de, fr, es, it, pt, nl, nb, da, fi, pl, tr, id, cs
import json
L = ['de','fr','es','it','pt','nl','nb','da','fi','pl','tr','id','cs']
T = {
"Feeding show!": ["Fütterungsshow!","Spectacle du repas !","¡Espectáculo de comida!","Spettacolo del pasto!","Show de alimentação!","Voedershow!","Fôringsshow!","Fodringsshow!","Ruokintanäytös!","Pokaz karmienia!","Besleme gösterisi!","Pertunjukan makan!","Krmení naživo!"],
"Feeding show! Guests gather when the keeper feeds – and give tips.": ["Fütterungsshow! Gäste versammeln sich, wenn der Pfleger füttert – und geben Trinkgeld.","Spectacle du repas ! Les visiteurs se rassemblent quand le soigneur nourrit les dinos – et laissent des pourboires.","¡Espectáculo de comida! Los visitantes se reúnen cuando el cuidador da de comer y dejan propinas.","Spettacolo del pasto! I visitatori si radunano quando il guardiano dà da mangiare e lasciano la mancia.","Show de alimentação! Os visitantes se reúnem quando o tratador alimenta e dão gorjetas.","Voedershow! Bezoekers verzamelen zich als de verzorger voert – en geven fooi.","Fôringsshow! Gjestene samles når dyrepasseren fôrer – og gir tips.","Fodringsshow! Gæsterne samles, når passeren fodrer – og giver drikkepenge.","Ruokintanäytös! Vieraat kokoontuvat, kun hoitaja ruokkii – ja antavat juomarahaa.","Pokaz karmienia! Goście zbierają się, gdy opiekun karmi – i dają napiwki.","Besleme gösterisi! Bakıcı yem verirken ziyaretçiler toplanır ve bahşiş verir.","Pertunjukan makan! Pengunjung berkumpul saat penjaga memberi makan – dan memberi tip.","Krmení naživo! Když ošetřovatel krmí, návštěvníci se seběhnou – a dávají spropitné."],
"{0} guests gave {1} coins in tips": ["{0} Gäste gaben {1} Münzen Trinkgeld","{0} visiteurs ont donné {1} pièces de pourboire","{0} visitantes dieron {1} monedas de propina","{0} visitatori hanno dato {1} monete di mancia","{0} visitantes deram {1} moedas de gorjeta","{0} bezoekers gaven {1} munten fooi","{0} gjester ga {1} mynter i tips","{0} gæster gav {1} mønter i drikkepenge","{0} vierasta antoi {1} kolikkoa juomarahaa","{0} gości dało {1} monet napiwku","{0} ziyaretçi {1} jeton bahşiş verdi","{0} pengunjung memberi tip {1} koin","{0} návštěvníků dalo {1} mincí spropitného"],
}
for i, lang in enumerate(L):
    p = f'js/i18n/{lang}.js'; s = open(p, encoding='utf8').read()
    add = ''.join(f'\n  {json.dumps(k, ensure_ascii=False)}: {json.dumps(v[i], ensure_ascii=False)},' for k, v in T.items() if json.dumps(k, ensure_ascii=False) + ':' not in s)
    s = s.rstrip(); assert s.endswith('};'), p
    s = s[:-2].rstrip() + add + '\n};\n'
    open(p, 'w', encoding='utf8').write(s)
print('ok', len(T))
