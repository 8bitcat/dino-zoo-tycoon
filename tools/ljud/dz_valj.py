"""DINO ZOO TYCOON — efterbehandling, val och kodning till spelet. Ingen GPU. Bygger på ai-ljud/jl_valj.py.

  venv-ace/Scripts/python dz_valj.py auto       trimma + mät alla varianter, välj bästa, koda sfx och musik, README, kontroll
  venv-ace/Scripts/python dz_valj.py koda vral=2 klick=1 ...   tvinga ett val (sedan readme + kontroll)
  venv-ace/Scripts/python dz_valj.py musik dag=1 meny=2 klack=3
  venv-ace/Scripts/python dz_valj.py kontroll   längd, nivå och klipp för de kodade filerna
  venv-ace/Scripts/python dz_valj.py readme     skriv om audio/README.md ur val.json och promptloggarna
Ingen lyssnar: valet görs på mått (tystnad, längd, klipp, sömmen i musiken).
"""
import os
import sys
import re
import json
import glob
import shutil
import subprocess

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfiltfilt, stft

ROT = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(ROT, "ut", "sfx", "raw")
PROC = os.path.join(ROT, "ut", "sfx", "proc")
MUS = os.path.join(ROT, "ut", "musik")
SPEL = os.environ.get("DZ_SPEL", r"D:\GamesProjects\jag-skulle-vilja-gora-ett-dino-zoo-tycoo\audio")
FFMPEG = shutil.which("ffmpeg") or (r"C:\Users\palss\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft"
                                     r".Winget.Source_8wekyb3d8bbwe\ffmpeg-9.0.1-full_build\bin\ffmpeg.exe")

# musik: (slinga?, min s, max s)
LATAR = {"meny": (True, 60.0, 90.0), "dag": (True, 90.0, 120.0), "kvall": (True, 90.0, 120.0),
         "klack": (False, 4.0, 6.0)}
# bakgrundsmusiken (Carl 16 dec: «för stressiga … låtar i bakgrunden»): slingorna läggs på -20 LUFS, jingeln -18
MAL_LUFS = {"meny": -20.0, "dag": -20.0, "kvall": -20.0, "klack": -18.0}
# sfx: (minsta önskade längd, längsta längd) i s
LANGD = {"vral": (0.9, 1.5), "kvitter": (0.2, 0.6), "tugg": (0.35, 0.7), "agg_knack": (0.08, 0.35),
         "klack": (1.4, 2.0), "mutant": (1.2, 1.6), "plask": (0.2, 0.6), "staket": (0.3, 0.7),
         "jubel": (1.2, 1.6), "sop": (0.15, 0.5),
         "klick": (0.03, 0.15), "oppna": (0.15, 0.5), "fel": (0.08, 0.35), "mynt": (0.15, 0.6),
         "kassa": (0.5, 1.2), "gava": (0.5, 1.2), "niva": (1.5, 2.6), "forskning": (0.5, 1.2),
         "bygg": (0.3, 0.8), "stall": (0.08, 0.45), "riv": (0.4, 1.0),
         "tick": (0.02, 0.12), "pip": (0.2, 0.6), "klar": (0.4, 1.0), "dorr": (0.4, 1.0), "anstall": (0.5, 1.2),
         "betyg": (1.0, 2.0), "stjarna": (0.6, 1.4)}
NYA = ["vral", "kvitter", "tugg", "agg_knack", "klack", "mutant", "plask", "staket", "jubel", "sop"]
TOPP = 10 ** (-1.5 / 20)   # -1,5 dBFS: marginal för AAC, så att inget klipper efter kodningen
FLERA = {"tyst": 60, "live": 50}
OPT = {"tugg": FLERA, "staket": FLERA, "bygg": FLERA, "kassa": FLERA, "riv": FLERA, "jubel": {"tyst": 48, "live": 50},
       "kvitter": FLERA, "klack": {"tyst": 55, "live": 50}, "mutant": {"tyst": 48, "live": 50},
       "gava": {"tyst": 48, "live": 50}, "forskning": {"tyst": 48, "live": 50}, "niva": {"tyst": 45, "live": 50},
       "vral": {"tyst": 45}, "mynt": {"tyst": 45}, "oppna": {"tyst": 42}, "plask": {"tyst": 42},
       "klar": {"tyst": 48, "live": 50}, "pip": {"tyst": 48, "live": 50}, "anstall": {"tyst": 48, "live": 50},
       "betyg": {"tyst": 45, "live": 50}, "stjarna": {"tyst": 48, "live": 50}, "dorr": FLERA}


def hp(x, sr, f=40):
    return sosfiltfilt(butter(2, f, "highpass", fs=sr, output="sos"), x, axis=0)


def env_db(x, sr, w=0.01):
    n = int(w * sr)
    m = len(x) // n
    e = np.sqrt(np.mean(x[: m * n].reshape(m, n) ** 2, axis=1) + 1e-12)
    return 20 * np.log10(e + 1e-12), n


def behandla(x, sr, maxs, opt=None):
    opt = opt or {}
    x = x.astype(np.float64)
    x = x.mean(axis=1) if x.ndim == 2 else x
    x = hp(x - x.mean(), sr)
    thr = 0.10 * np.max(np.abs(x))          # anslaget direkt: ingen tystnad före ljudet
    i = int(np.argmax(np.abs(x) > thr))
    x = x[max(0, i - int(0.004 * sr)):]
    e, n = env_db(x, sr)
    live = np.where(e > e.max() - opt.get("live", 42))[0]
    end = min(len(x), (live[-1] + 1) * n if len(live) else len(x), int(maxs * sr))
    pk = int(np.argmax(e))
    tyst = e < e.max() - opt.get("tyst", 35)
    run = 0
    for j in range(pk, len(e)):
        run = run + 1 if tyst[j] else 0
        if run * n >= 0.12 * sr:
            end = min(end, (j - run + 1) * n + int(0.03 * sr))
            break
    y = x[:end].copy()
    f = int(min(0.15, 0.3 * end / sr) * sr)
    if f > 1:
        y[-f:] *= np.cos(np.linspace(0, np.pi / 2, f)) ** 2
    fi = int(0.002 * sr)
    y[:fi] *= np.linspace(0, 1, fi)
    m = np.max(np.abs(y)) or 1.0
    return (y / m * TOPP).astype(np.float32)


def matt(raw, y, sr):
    r = raw.mean(axis=1) if raw.ndim == 2 else raw
    e2, _ = env_db(y, sr, 0.01)
    f, t, Z = stft(y, sr, nperseg=1024)
    P = np.abs(Z) ** 2 + 1e-12
    cent = float(np.median(np.sum(f[:, None] * P, axis=0) / np.sum(P, axis=0)))
    return {"sek": round(len(y) / sr, 3), "raw_topp": round(float(np.max(np.abs(r))), 3),
            "raw_rms_db": round(float(20 * np.log10(np.sqrt(np.mean(r ** 2)) + 1e-9)), 1),
            "centroid_hz": int(cent), "anslag": int(np.sum((np.diff(e2) > 8) & (e2[1:] > e2.max() - 25))),
            "tyst_andel": round(float(np.mean(e2 < e2.max() - 40)), 2)}


def poang(nm, d):
    mins, maxs = LANGD[nm]
    p = -2.0 * d["tyst_andel"]
    p -= 3.0 * max(0.0, mins - d["sek"])          # för kort: troligen bara en knäpp
    p += 0.5 * min(1.0, d["sek"] / maxs)
    if d["raw_rms_db"] < -45:                       # nästan tyst rådata
        p -= 10
    return round(p, 2)


def analys():
    os.makedirs(PROC, exist_ok=True)
    alla = {}
    for p in sorted(glob.glob(os.path.join(RAW, "*.wav"))):
        b = os.path.basename(p)[:-4]
        nm, k = b.rsplit("_", 1)
        if nm not in LANGD:
            continue
        raw, sr = sf.read(p)
        y = behandla(raw, sr, LANGD[nm][1], OPT.get(nm))
        sf.write(os.path.join(PROC, b + ".wav"), y, sr, subtype="PCM_16")
        d = matt(raw, y, sr)
        d["poang"] = poang(nm, d)
        alla[b] = d
        print(b, d)
    json.dump(alla, open(os.path.join(ROT, "ut", "sfx", "matt.json"), "w"), indent=1)
    best = {}
    for b, d in alla.items():
        nm, k = b.rsplit("_", 1)
        if nm not in best or d["poang"] > best[nm][1]:
            best[nm] = (k, d["poang"])
    print("FÖRSLAG:", " ".join(f"{n}={k}" for n, (k, _) in best.items()))
    return {n: k for n, (k, _) in best.items()}


def ff(args):
    subprocess.run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error"] + args, check=True)


def aac(src, dst, kanaler, br, extra=()):
    """Koda till AAC; blir toppen efter kodningen över -0,3 dBFS sänks nivån och filen kodas om (inget klipp)."""
    gain = 0.0
    for _ in range(4):
        af = ["-af", f"volume={gain:.2f}dB"] if gain else []
        ff(["-i", src] + af + ["-ac", str(kanaler)] + list(extra) + ["-c:a", "aac", "-b:a", br, "-movflags", "+faststart", dst])
        mx = mat_fil(dst)[2]
        if mx <= -0.3:
            return gain
        gain -= mx + 0.6
    return gain


def koda(par):
    ut = os.path.join(SPEL, "sfx")
    os.makedirs(ut, exist_ok=True)
    for s in par:
        nm, k = s.split("=")
        src = os.path.join(PROC, f"{nm}_{k}.wav")
        br = "96k" if nm in ("klack", "mutant", "gava", "niva", "forskning", "jubel") else "72k"
        dst = os.path.join(ut, f"{nm}.m4a")
        g = aac(src, dst, 1, br, ("-ar", "44100"))
        print("kodad", nm, k, os.path.getsize(dst), "byte", f"(nivå {g:+.1f} dB)" if g else "")


# ---------------- musik ----------------
def kroma(m, sr, hop):
    f, t, Z = stft(m, sr, nperseg=4096, noverlap=4096 - hop, boundary=None, padded=False)
    P = np.abs(Z) ** 2
    ok = (f > 60) & (f < 4000)
    pc = (np.round(12 * np.log2(f[ok] / 440.0)) % 12).astype(int)
    C = np.zeros((12, P.shape[1]))
    for k in range(12):
        C[k] = P[ok][pc == k].sum(axis=0)
    C = np.log1p(C / (C.mean() + 1e-12))
    return C / (np.linalg.norm(C, axis=0, keepdims=True) + 1e-9)


def forsta_ton(x, sr):
    m = x.mean(axis=1) if x.ndim == 2 else x
    e, n = env_db(m, sr, 0.01)
    return max(0, int(np.argmax(e > e.max() - 35)) * n - int(0.01 * sr))


def slinga(x, sr, min_s, max_s, fonster_s=4.0, cf_s=0.8):
    """Slinga som börjar vid första tonen och slutar där de följande fonster_s s liknar början mest
    (ackord + anslag), med längden mellan min_s och max_s. Korsövertoning cf_s."""
    m = x.mean(axis=1)
    hop = int(0.02 * sr)
    C = kroma(m, sr, hop)
    f, _ = env_db(m, sr, 0.02)
    on = np.maximum(np.diff(f, prepend=f[0]), 0)
    n = min(C.shape[1], len(on))
    C, on = C[:, :n], on[:n]
    st = forsta_ton(x, sr)
    a = st // hop
    W = int(fonster_s / 0.02)
    refC = C[:, a: a + W]
    refO = on[a: a + W]
    refO = (refO - refO.mean()) / (refO.std() + 1e-9)
    lo = a + int(min_s / 0.02)
    hi = min(a + int(max_s / 0.02), n - W - int(cf_s / 0.02) - 1)
    if hi <= lo:
        raise ValueError(f"för kort för en slinga på {min_s}-{max_s} s ({len(m) / sr:.1f} s)")
    best, bi = -9, lo
    for i in range(lo, hi):
        cc = float(np.mean(np.sum(refC * C[:, i: i + W], axis=0)))
        o = on[i: i + W]
        o = (o - o.mean()) / (o.std() + 1e-9)
        sc = cc + 0.5 * float(np.mean(refO * o))
        if sc > best:
            best, bi = sc, i
    en = st + (bi - a) * hop
    cf = int(cf_s * sr)
    y = x[st:en].copy()
    t = np.linspace(0, np.pi / 2, cf)[:, None]
    y[:cf] = y[:cf] * np.sin(t) + x[en: en + cf] * np.cos(t)
    return y, st / sr, en / sr, best


def jingel(x, sr, min_s, max_s):
    """Engångslåt: börja vid första tonen, sluta när det klingat ut (högst max_s), mjuk uttoning."""
    m = x.mean(axis=1)
    e, n = env_db(m, sr, 0.01)
    a = forsta_ton(x, sr)
    live = np.where(e > e.max() - 45)[0]
    b = min(len(x), (live[-1] + 1) * n if len(live) else len(x), a + int(max_s * sr))
    y = x[a:b].copy()
    f = int(min(0.9, 0.2 * len(y) / sr) * sr)
    y[-f:] *= (np.cos(np.linspace(0, np.pi / 2, f)) ** 2)[:, None]
    return y, a / sr, b / sr, 0.0


def lat(nm, p):
    x, sr = sf.read(p)
    x = x if x.ndim == 2 else np.stack([x, x], axis=1)
    x = hp(x, sr)
    loop, mn, mx = LATAR[nm]
    y, a, b, r = slinga(x, sr, mn, mx) if loop else jingel(x, sr, mn, mx)
    return y, sr, a, b, r, x


def musik_poang(nm, p):
    try:
        y, sr, a, b, r, x = lat(nm, p)
    except Exception as ex:
        print(f"  {os.path.basename(p)}: gick inte ({ex})")
        return -99
    m = y.mean(axis=1)
    e, _ = env_db(m, sr, 0.5)
    tyst = int(np.sum(e < e.max() - 30))
    sprid = float(np.std(e[2:-2])) if len(e) > 6 else 0.0
    klipp = int(np.sum(np.abs(x) > 0.99))
    rms = float(20 * np.log10(np.sqrt(np.mean(m ** 2)) + 1e-9))
    loop, mn, mx = LATAR[nm]
    sek = len(y) / sr
    e3, _ = env_db(m, sr, 3.0)
    topp = float(e3.max() - np.median(e3)) if len(e3) > 2 else 0.0      # höga toppar mot resten av låten
    w = int(1.0 * sr)
    hopp = abs(20 * np.log10((np.sqrt(np.mean(m[-w:] ** 2)) + 1e-9) / (np.sqrt(np.mean(m[:w] ** 2)) + 1e-9)))
    bpm = tempo(m, sr)
    if loop:
        p_ = r - 0.05 * tyst - 0.05 * max(0.0, sprid - 3) - 0.1 * max(0.0, topp - 4) - 0.1 * max(0.0, hopp - 2)
    else:
        p_ = -abs(min(0.0, sek - mn)) - 0.1 * tyst
    p_ -= 0.2 if klipp > 100 else 0
    p_ -= 10 if rms < -40 else 0
    print(f"  {os.path.basename(p)}: {sek:.1f} s, söm {r:.3f}, tysta halvsek {tyst}, spridning {sprid:.2f} dB, "
          f"klipp {klipp}, rms {rms:.1f} dB, topp {topp:.1f} dB över median, nivåhopp i skarven {hopp:.1f} dB, "
          f"takt ~{bpm} bpm -> {p_:.3f}")
    return p_


def musik(par):
    ut = os.path.join(SPEL, "music")
    os.makedirs(ut, exist_ok=True)
    info = {}
    for s in par:
        nm, k = s.split("=")
        y, sr, a, b, r, _ = lat(nm, os.path.join(MUS, f"{nm}_{k}.wav"))
        y = (y / (np.max(np.abs(y)) or 1) * TOPP).astype(np.float32)
        tmp = os.path.join(MUS, f"{nm}_{k}_klar.wav")
        sf.write(tmp, y, sr, subtype="PCM_16")
        lufs = ebur(tmp)[0]
        g = min(MAL_LUFS[nm] - lufs, 0.0)          # bara sänka: toppen ligger redan på -1,5 dBFS
        y = (y * 10 ** (g / 20)).astype(np.float32)
        sf.write(tmp, y, sr, subtype="PCM_16")
        dst = os.path.join(ut, f"{nm}.m4a")
        aac(tmp, dst, 2, "112k")
        info[nm] = {"variant": k, "fran_s": round(a, 2), "till_s": round(b, 2), "som": round(r, 3),
                    "sek": round(len(y) / sr, 2), "byte": os.path.getsize(dst),
                    "lufs_fore": round(lufs, 1), "sankt_db": round(g, 1)}
        print("musik", nm, info[nm])
    return info


# ---------------- kontroll och README ----------------
def ebur(p):
    """(integrerad LUFS, LRA, högsta korta loudness S, true peak dBFS) med ffmpegs ebur128."""
    r = subprocess.run([FFMPEG, "-hide_banner", "-nostats", "-i", p, "-af", "ebur128=framelog=info:peak=true",
                        "-f", "null", "-"], capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    S = [float(x) for x in re.findall(r" S:\s*(-?[\d.]+)", r) if float(x) > -70]
    tail = r[r.rfind("Summary:"):]
    g = lambda k: float(m.group(1)) if (m := re.search(k + r":\s*(-?[\d.]+)", tail)) else -99.0
    return g("I"), g("LRA"), (max(S[30:]) if len(S) > 30 else -99.0), g("Peak")


def tempo(m, sr):
    """Grov takt (bpm) ur anslagen, 60–180. Bara för rapporten."""
    e, n = env_db(m, sr, 0.01)
    on = np.maximum(np.diff(e), 0)
    on = on - on.mean()
    ac_ = np.correlate(on, on, "full")[len(on) - 1:]
    lo, hi = int(60 / 180 / 0.01), int(60 / 60 / 0.01)
    k = lo + int(np.argmax(ac_[lo:hi]))
    return round(60 / (k * 0.01))


def mat_fil(p):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", p, "-af", "volumedetect", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace").stderr
    dur = re.search(r"Duration: (\d+):(\d+):([\d.]+)", r)
    sek = int(dur.group(1)) * 3600 + int(dur.group(2)) * 60 + float(dur.group(3)) if dur else 0.0
    mean = re.search(r"mean_volume: (-?[\d.]+) dB", r)
    mx = re.search(r"max_volume: (-?[\d.]+) dB", r)
    return sek, float(mean.group(1)) if mean else -99.0, float(mx.group(1)) if mx else -99.0


def kontroll():
    fel = []
    for nm, (mins, maxs) in LANGD.items():
        p = os.path.join(SPEL, "sfx", nm + ".m4a")
        if not os.path.exists(p):
            fel.append(f"saknas sfx/{nm}")
            continue
        sek, mean, mx = mat_fil(p)
        v = []
        if mx < -20 or mean < -50:
            v.append("TYST")
        if mx >= -0.1:
            v.append("KLIPPER")
        if sek > maxs + 0.1:
            v.append("FÖR LÅNG")
        if sek < 0.5 * mins:
            v.append("FÖR KORT")
        print(f"sfx/{nm:10s} {sek:6.2f} s  medel {mean:6.1f} dB  topp {mx:5.1f} dB  {' '.join(v)}")
        fel += [f"sfx/{nm}: {x}" for x in v]
    for nm, (loop, mn, mx_) in LATAR.items():
        p = os.path.join(SPEL, "music", nm + ".m4a")
        if not os.path.exists(p):
            fel.append(f"saknas music/{nm}")
            continue
        sek, mean, mx = mat_fil(p)
        v = []
        if mx < -20 or mean < -45:
            v.append("TYST")
        if mx >= -0.1:
            v.append("KLIPPER")
        if not (mn - 0.5 <= sek <= mx_ + 1.0):
            v.append("FEL LÄNGD")
        I, lra, smax, tp = ebur(p)
        if loop and not (-23.0 <= I <= -17.0):
            v.append("FEL LOUDNESS")
        if loop and smax - I > 8.0:
            v.append("HÖGA TOPPAR")
        print(f"music/{nm:8s} {sek:6.2f} s  medel {mean:6.1f} dB  topp {mx:5.1f} dB  {I:6.1f} LUFS  LRA {lra:4.1f}  "
              f"högsta S {smax:6.1f}  {' '.join(v)}")
        fel += [f"music/{nm}: {x}" for x in v]
    print("FEL:", "; ".join(fel) if fel else "inga")
    return fel


LANADE = {"anstall": "mobilfabriken/klar", "betyg": "mobilfabriken/trumvirvel", "dorr": "pizzeria (samma namn)",
          "klar": "pizzeria (samma namn)", "pip": "mobilfabriken (samma namn)", "stjarna": "mobilfabriken/jubel",
          "tick": "pizzeria (samma namn)"}


def readme(val):
    sys.path.insert(0, ROT)
    from dz_promptar import LJUD
    from gen_dz_musik import LATAR as MPROMPT
    rad = ["# Ljud i Dino Zoo Tycoon", "",
           "Effekterna och musiken är gjorda med vår lokala AI på grafikkortet: **Stable Audio Open 1.0** för effekterna "
           "och **ACE-Step v1 3.5B** för musiken. Inget är köpt, stock eller från molnet.", "",
           "Varje effekt genererades i tre varianter och musiken i två (jingeln tre). Den bästa valdes på mått "
           "(ingen tystnad, rätt längd, inga klipp, sömmen i slingan), tystnaden i början togs bort och allt "
           "normaliserades till -1,5 dBFS topp. Effekterna är mono AAC (44,1 kHz), musiken stereo AAC 112 kbit/s. "
           "Musiken är lugn bakgrundsmusik (70–90 bpm, inga eller mycket lätta trummor) och ligger på -20 LUFS. "
           "Slingorna (`meny`, `dag`, `kvall`) är klippta där ackorden och takten liknar början och korsövertonade, så de "
           "går att loopa.", "",
           "Filnamnen är desamma som i `SFX`- och `MUSIC`-tabellerna i `js/sound.js` (kläckjingeln `music/klack` "
           "spelas som effekten `jingel` efter `hatch`).", "",
           "## Musik (audio/music/)", "",
           "| Fil | Längd | Modell | Prompt |", "|---|---|---|---|"]
    for nm in LATAR:
        p = os.path.join(SPEL, "music", nm + ".m4a")
        sek = mat_fil(p)[0] if os.path.exists(p) else 0
        typ = "slinga" if LATAR[nm][0] else "jingel"
        rad.append(f"| music/{nm}.m4a | {sek:.1f} s ({typ}) | ACE-Step v1 3.5B | {MPROMPT[nm][0]} |")
    rad += ["", "## Effekter (audio/sfx/)", "", "| Fil | Längd | Modell | Prompt |", "|---|---|---|---|"]
    for nm in NYA + [n for n in LJUD if n not in NYA]:
        p = os.path.join(SPEL, "sfx", nm + ".m4a")
        if not os.path.exists(p):
            continue
        sek = mat_fil(p)[0]
        ny = " (ny)" if nm in NYA else ""
        rad.append(f"| sfx/{nm}.m4a{ny} | {sek:.2f} s | Stable Audio Open 1.0 | {LJUD[nm][0]} |")
    rest = [n for n in LANADE if n not in LJUD and os.path.exists(os.path.join(SPEL, "sfx", n + ".m4a"))]
    if rest:
        rad += ["", "## Kvar från våra andra spel (också lokal AI)", "",
                "De här är fortfarande lånade från Mobilfabriken och Pizzerian (Stable Audio Open), tills egna görs.", "",
                "| Fil | Källa |", "|---|---|"]
        rad += [f"| sfx/{n}.m4a | {LANADE[n]} |" for n in rest]
    rad += ["", "## Så gjordes de", "",
            "Skripten ligger i `tools/ljud/` (se `tools/ljud/README.md`): `dz_promptar.py` (effekternas promptar), "
            "`gen_dz_musik.py` (musiken), `gen_dz_sfx.py` (effekterna), `dz_kedja.sh` (allt på grafikkortet i tur och "
            "ordning), `dz_valj.py` (val, kodning, den här filen) och `dz_start.cmd` (jobbet i GPU-kön, "
            "`D:\\GamesProjects\\_lock\\KO.md`). De bygger på Jarlings verktyg i `D:\\GamesProjects\\ai-ljud`.", ""]
    open(os.path.join(SPEL, "README.md"), "w", encoding="utf-8").write("\n".join(rad))
    print("README skriven")


def auto():
    val = analys()
    saknas = [n for n in LANGD if n not in val]
    if saknas:
        print("SAKNAR RÅDATA:", " ".join(saknas))
    koda([f"{n}={k}" for n, k in val.items()])
    par = []
    for nm in LATAR:
        kand = sorted(glob.glob(os.path.join(MUS, f"{nm}_[0-9].wav")))
        if not kand:
            print("SAKNAS musik", nm)
            continue
        bast = max(kand, key=lambda p: musik_poang(nm, p))
        par.append(f"{nm}={os.path.basename(bast)[:-4].rsplit('_', 1)[1]}")
    print("MUSIKVAL:", " ".join(par))
    info = musik(par)
    json.dump({"sfx": val, "musik": info}, open(os.path.join(ROT, "ut", "val.json"), "w"), indent=1)
    readme(val)
    fel = kontroll()
    return 1 if fel else 0


if __name__ == "__main__":
    c = sys.argv[1] if len(sys.argv) > 1 else ""
    if c == "auto":
        sys.exit(auto())
    elif c == "analys":
        analys()
    elif c == "koda":
        koda(sys.argv[2:])
    elif c == "musik":
        musik(sys.argv[2:])
    elif c == "kontroll":
        sys.exit(1 if kontroll() else 0)
    elif c == "readme":
        readme({})
    else:
        print(__doc__)
