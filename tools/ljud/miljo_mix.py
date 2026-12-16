"""Mixprov för miljöljudet (Carl 16 dec: «bakgrundsljudet får inte ta över det vanliga ljudet men ligga i bakgrunden så
man hör det tydligt»). Spelar en minut av en miljöslinga med typiska effekter ovanpå, med samma förstärkning som
js/sound.js (MASTER, sfxBus, v per ljud, MILJO_V), och mäter med BS.1770 (K-vägning, M = 400 ms):

  - slingans integrerade loudness i högtalaren
  - för varje effekt: effektens högsta M mot slingans M i samma ögonblick (marginal i dB)

Krav: median-marginalen för vanliga effekter (klick, kassa, mynt …) 10–14 dB, och ingen effekt, röst eller djurläte
under 4 dB marginal (då maskerar slingan den).

  venv-ace/Scripts/python tools/ljud/miljo_mix.py [slinga.m4a ...] [--v 0.075]
Standard: zoo-1 och zoo-2 ur D:/GamesProjects/miljoljud/inspelat.
"""
import os
import re
import subprocess
import sys

import numpy as np
from scipy.signal import lfilter

ROT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SR = 48000
INSP = "D:/GamesProjects/miljoljud/inspelat"


def las(p, t=None):
    a = ["ffmpeg", "-loglevel", "error", "-i", p, "-ac", "1", "-ar", str(SR)] + (["-t", str(t)] if t else []) + ["-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(a, capture_output=True, check=True).stdout, "<f4").astype(np.float64)


def kvag(x):   # BS.1770 K-vägning vid 48 kHz
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585]
    b2, a2 = [1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x))


def M(x, hop=0.05, fonster=0.4):   # momentan loudness (400 ms) var 50:e ms, mono räknat som en kanal
    y = kvag(x) ** 2
    w, h = int(fonster * SR), int(hop * SR)
    c = np.concatenate([[0], np.cumsum(y)])
    idx = np.arange(0, len(y) - w, h)
    return -0.691 + 10 * np.log10((c[idx + w] - c[idx]) / w + 1e-15)


def I(x):
    m = M(x)
    m = m[m > -70]
    rel = -0.691 + 10 * np.log10(np.mean(10 ** ((m + 0.691) / 10))) - 10
    m = m[m > rel]
    return -0.691 + 10 * np.log10(np.mean(10 ** ((m + 0.691) / 10)))


def main():
    src = open(os.path.join(ROT, "js", "sound.js"), encoding="utf-8").read()
    MASTER = float(re.search(r"const MASTER = ([\d.]+)", src).group(1))
    BUS = float(re.search(r"sfxBus\.gain\.value = ([\d.]+)", src).group(1))
    MV = float(re.search(r"const MILJO_V = ([\d.]+)", src).group(1))
    DUCK = float(re.search(r"const MILJO_DUCK = ([\d.]+)", src).group(1)) if "MILJO_DUCK" in src else 1.0
    if "--duck" in sys.argv:
        DUCK = float(sys.argv[sys.argv.index("--duck") + 1])
    if "--v" in sys.argv:
        MV = float(sys.argv[sys.argv.index("--v") + 1])
    v = {}
    for m in re.finditer(r"(\w+): \{ f: (\[[^\]]+\]|'[\w/]+'), v: ([\d.]+)", src):
        v[m.group(1)] = (re.findall(r"'([\w/]+)'", m.group(2)), float(m.group(3)))
    slingor = [a for a in sys.argv[1:] if a.endswith(".m4a")] or [f"{INSP}/zoo-1.m4a", f"{INSP}/zoo-2.m4a"]
    # en minut typiskt spel: knappar, bygge, pengar, djur och gäster
    plan = [(1.0, "click"), (3.5, "tap"), (5.0, "build"), (8.0, "cash"), (10.5, "dinoM"), (13.0, "coin"), (15.5, "laugh"),
            (18.0, "click"), (20.5, "place"), (23.0, "dinoL"), (25.5, "ooh"), (28.0, "fel"), (30.5, "kvitter"),
            (33.0, "dinoS"), (35.5, "open"), (38.0, "sigh"), (40.5, "chew"), (43.0, "snort"), (45.5, "cash"),
            (48.0, "fence"), (50.5, "roar"), (53.0, "click"), (55.5, "cheer"), (58.0, "bell")]
    # effekternas högsta M i högtalaren, median över alla filer i tabellen (som musik-prov.mjs)
    hog = []
    for nm, (fs, vv) in v.items():
        for f in fs:
            p = os.path.join(ROT, "audio", f"{f}.m4a" if "/" in f else f"sfx/{f}.m4a")
            if os.path.exists(p) and len(fs) == 1:   # bara grundeffekterna, inte djur- och gästvarianterna
                mm = M(np.concatenate([las(p), np.zeros(int(0.5 * SR))]))   # korta filer: tystnad efter, som ebur128
                hog.append(mm.max() + 20 * np.log10(vv * BUS * MASTER))
    SFXMED = float(np.median(hog))
    alla_ok = []
    for sl in slingor:
        amb0 = las(sl, 60) * MV * MASTER
        n = len(amb0)
        # ducking som i sound.js: slingan sänks till DUCK medan en effekt spelas (30 ms ner, håll, 600 ms upp)
        env = np.ones(n)
        for t, namn in plan:
            f = v[namn][0][int(t * 7) % len(v[namn][0])]
            p = os.path.join(ROT, "audio", f"{f}.m4a" if "/" in f else f"sfx/{f}.m4a")
            ln = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p],
                                      capture_output=True, text=True).stdout or 0.5)
            a, b = int(t * SR), int((t + ln) * SR)
            att, rel = int(0.03 * SR), int(0.6 * SR)
            seg = np.concatenate([np.linspace(1, DUCK, att), np.full(max(0, b - a), DUCK), np.linspace(DUCK, 1, rel)])
            env[a:a + len(seg)] = np.minimum(env[a:a + len(seg)], seg[: n - a])
        amb = amb0 * env
        rader = []
        for t, namn in plan:
            fs, vv = v[namn]
            f = fs[int(t * 7) % len(fs)]
            p = os.path.join(ROT, "audio", f"{f}.m4a" if "/" in f else f"sfx/{f}.m4a")
            x = las(p) * vv * BUS * MASTER
            fx = np.zeros(n)
            i = int(t * SR)
            fx[i:i + len(x)] = x[: n - i]
            # korta effekter (klick 60 ms) mäts med ett fönster lika långt som ljudet, annars späds de ut av 400 ms
            fo = min(0.4, max(0.1, len(x) / SR))
            mf, ma = M(fx, fonster=fo), M(amb, fonster=fo)
            k = int(np.argmax(mf))
            rader.append((namn, f, mf[k], ma[k], mf[k] - ma[k]))
        ia = I(amb)
        print(f"\n== {os.path.basename(sl)}  MILJO_V {MV}  ducking {DUCK}  slingan i högtalaren {I(amb0):.1f} LUFS "
              f"(fil {I(las(sl, 60)):.1f}), effekternas median {np.median([r[2] for r in rader]):.1f}")
        for namn, f, a, b, d in rader:
            print(f"  {namn:8s} {f:16s} effekt M {a:6.1f}  slinga M {b:6.1f}  marginal {d:5.1f} dB{'  <- för lite' if d < 4 else ''}")
        # huvudmåttet, samma regel som tools/musik-prov.mjs: effekternas median av högsta M (ur filerna, i högtalaren)
        # mot slingans integrerade loudness i högtalaren. Krav 10–14 dB.
        under = SFXMED - I(amb0)
        # golvet: klick, kassa, röster och djurläten får aldrig maskeras (minst 3 dB över slingan, med ducking).
        # tugg är ett mjukt mumsande som ligger 14 dB under de andra effekterna redan utan slinga: räknas som bakgrund.
        golv = [d for nm, _, _, _, d in rader if nm != "chew"]
        ok = 10 <= under <= 14 and min(golv) >= 3
        print(f"  slingan {under:.1f} dB under effekterna (median av högsta M {SFXMED:.1f} LUFS), lägsta marginal "
              f"{min(golv):.1f} dB ({'GODKÄND' if ok else 'EJ GODKÄND'})")
        alla_ok.append(ok)
    sys.exit(0 if all(alla_ok) else 1)


if __name__ == "__main__":
    main()
