"""Felljudet som två fallande toner («oj-då», «nej, det går inte»), byggt av vår egen Stable Audio-tagning fel_5.

Carl på ljudsidan 16 dec om fel: «betona vad ljudet faktiskt ska förmedla för känsla, det här säger inte fel».
Prompten bad om två fallande marimbatoner, men båda tagningarna (fel_4, fel_5) blev ett enda knack. Därför: fel_5:s
träknack (1 kHz, hörs i en telefonhögtalare) först, sedan samma knack en kvart lägre (hastighet 0,75) och lite
starkare 0,13 s senare. Två fallande toner är det vanliga «nej» i spel och kräver inga ord.

  venv-ace/Scripts/python dz_fel_tva.py     -> ut/sfx/proc/fel_6.wav, sedan  dz_valj.py koda fel=6
"""
import os

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

ROT = os.path.dirname(os.path.abspath(__file__))
x, sr = sf.read(os.path.join(ROT, "ut", "sfx", "raw", "fel_5.wav"))
x = x.mean(axis=1) if x.ndim > 1 else x
ton = x[: int(0.32 * sr)].copy()
ton[-int(0.08 * sr):] *= np.cos(np.linspace(0, np.pi / 2, int(0.08 * sr))) ** 2
lag = resample_poly(ton, 4, 3)                 # 4/3 längre = hastighet 0,75 = en kvart ner
d = int(0.13 * sr)
y = np.zeros(d + len(lag))
y[: len(ton)] += 0.8 * ton
y[d:] += 1.0 * lag
y -= np.mean(y)
y = y / np.max(np.abs(y)) * 10 ** (-1.5 / 20)
sf.write(os.path.join(ROT, "ut", "sfx", "proc", "fel_6.wav"), y, sr, subtype="PCM_16")
print("fel_6.wav", round(len(y) / sr, 2), "s")
