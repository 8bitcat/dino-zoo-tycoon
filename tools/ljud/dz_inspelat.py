"""DINO ZOO TYCOON — små ljud från dinosaurierna och gästerna, klippta ur riktiga inspelningar (freesound.org, bara CC0).

Carl 16 dec: «Ljudeffekter: små ljud från dinosaurierna och gästerna.» AI:n (Stable Audio) är svag på djur- och
människoläten, så de klipps ur fältinspelningar i stället (samma väg som Rödmark och miljoljud/inspelat).
Dinosaurierna låter som deras närmaste levande släktingar: strutsfåglar (kasuar, emu, struts) och krokodiler, plus en
kamel och hästar för de stora växtätarna. Tonhöjden sänks för stora arter och höjs lite för små (uppspelningshastighet,
som en bandspelare, inga effekter som låter konstgjorda).

  python -I fs_hamta.py <id> ...     hämtar källorna (licensen kontrolleras på ljudsidan) till ut/kalla/
  python dz_inspelat.py               klipper allt i KLIPP till audio/sfx/<namn>.m4a och skriver KALLOR-inspelat.md
  python dz_inspelat.py --lista       bara mått, inget skrivs

Varje klipp: avsnitt a–b s, tonhöjd r (1 = orörd), högpass, 15 ms in- och 120 ms uttoning, topp -1,5 dBFS
(samma som dz_valj.py) men lika stark: RMS -18 dB på den hörbara delen, AAC 72 kbit/s mono 44,1 kHz.
"""
import json
import os
import shutil
import subprocess
import sys

import numpy as np

ROT = os.path.dirname(os.path.abspath(__file__))
KALLA = os.path.join(ROT, "ut", "kalla")
UT = os.path.join(ROT, "ut", "insp")
SPEL = os.path.join(os.path.dirname(os.path.dirname(ROT)), "audio", "sfx")
SR = 44100
TOPP = 10 ** (-1.5 / 20)
RMS = 10 ** (-18 / 20)
FFMPEG = shutil.which("ffmpeg") or "ffmpeg"

# namn: (källa, från s, till s, tonhöjd, högpass Hz, vad det är)
KLIPP = {
    # små arter (storlek 1–2): kasuarens grymtning lite ljusare, kalkontuppens klick och kurr, strutsens korta bröl
    "dino_liten_1": ("867853", 1.50, 1.95, 1.30, 120, "kasuar, kort grymtning, ljusare"),
    "dino_liten_2": ("878979", 1.48, 1.86, 1.00, 120, "kalkontupp, kurr"),
    "dino_liten_3": ("846529", 0.12, 0.40, 1.25, 120, "struts, kort bröl, ljusare"),
    # mellanstora (storlek 3): kasuaren som den är
    "dino_mellan_1": ("867853", 0.04, 0.80, 1.00, 70, "kasuar, grymtning"),
    "dino_mellan_2": ("867853", 2.62, 3.16, 0.92, 70, "kasuar, grymtning, lite mörkare"),
    "dino_mellan_3": ("843486", 0.40, 1.30, 0.85, 70, "kasuar, stön, mörkare"),
    # stora (storlek 4–5): krokodilmorr, kamel och emuns mullrande, sänkta
    "dino_stor_1": ("825609", 1.00, 2.30, 0.80, 60, "krokodilmorr, sänkt"),
    "dino_stor_2": ("437937", 1.40, 2.60, 0.78, 60, "kamel, grymtning, sänkt"),
    "dino_stor_3": ("843486", 0.40, 1.30, 0.70, 60, "kasuar, stön, mycket sänkt"),
    # fnysning när en dinosaurie nosar på fel mat (alla storlekar)
    "fnys_1": ("867550", 0.06, 0.42, 0.90, 80, "struts, fnysning"),
    "fnys_2": ("475480", 0.00, 0.50, 0.85, 80, "häst, fnysning"),
    "fnys_3": ("475479", 0.02, 0.45, 0.85, 80, "häst, fnysning"),
    # gästerna: skratt (glad), «åh!» och «wow» (en stor eller sällsynt dinosaurie), suck (missnöjd: tomt, skräp, dyrt)
    "gast_skratt_1": ("439666", 0.04, 1.36, 1.00, 120, "barn som skrattar"),
    "gast_skratt_2": ("439667", 0.02, 1.76, 1.00, 120, "barn som skrattar"),
    "gast_skratt_3": ("720133", 0.50, 1.70, 1.00, 100, "man som skrattar"),
    "gast_oh_1": ("324890", 0.85, 2.60, 1.00, 100, "publik, «åååh»"),
    "gast_oh_2": ("264499", 6.00, 7.60, 1.00, 100, "publik, «åh» och «ah»"),
    "gast_oh_3": ("475063", 3.80, 4.30, 1.00, 100, "«wow», en röst"),
    "gast_suck_1": ("865162", 0.22, 1.72, 1.00, 100, "trött suck"),
    "gast_suck_2": ("799579", 0.42, 1.20, 1.00, 100, "man som suckar"),
    "gast_suck_3": ("411022", 0.96, 1.76, 1.00, 100, "suck"),
}


def las(p, a, b, r):
    # tonhöjd r: spela snabbare/långsammare (asetrate), tillbaka till 44,1 kHz
    af = f"atrim={a}:{b},asetpts=PTS-STARTPTS,asetrate={int(SR * r)},aresample={SR}"
    out = subprocess.run([FFMPEG, "-loglevel", "error", "-i", p, "-ac", "1", "-ar", str(SR), "-af", af, "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(out, "<f4").astype(np.float64)


def hogpass(x, hz):
    from scipy.signal import butter, sosfiltfilt
    return sosfiltfilt(butter(4, hz / (SR / 2), "high", output="sos"), x)


def tona(x, a=0.015, b=0.12):
    n = len(x); ia = min(n // 4, int(a * SR)); ib = min(n // 2, int(b * SR))
    y = x.copy()
    y[:ia] *= np.linspace(0, 1, ia) ** 2
    y[n - ib:] *= np.cos(np.linspace(0, np.pi / 2, ib)) ** 2
    return y


def matt(x):
    w = int(0.01 * SR); n = len(x) // w
    e = 10 * np.log10(np.mean(x[: n * w].reshape(n, w) ** 2, axis=1) + 1e-12)
    from scipy.signal import stft
    f, _, Z = stft(x, SR, nperseg=1024)
    P = np.abs(Z) ** 2 + 1e-12
    cent = float(np.median(np.sum(f[:, None] * P, axis=0) / np.sum(P, axis=0)))
    return {"sek": round(len(x) / SR, 2), "rms_db": round(float(10 * np.log10(np.mean(x ** 2) + 1e-12)), 1),
            "tyst_andel": round(float(np.mean(e < e.max() - 40)), 2), "centroid_hz": int(cent)}


def koda(src, dst):
    subprocess.run([FFMPEG, "-y", "-hide_banner", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", "44100",
                    "-c:a", "aac", "-b:a", "72k", "-movflags", "+faststart", dst], check=True)


def main():
    import soundfile as sf
    lista = "--lista" in sys.argv
    kallor = json.load(open(os.path.join(KALLA, "kallor.json"), encoding="utf-8"))
    os.makedirs(UT, exist_ok=True)
    rader = []
    for nm, (sid, a, b, r, hp, vad) in KLIPP.items():
        x = las(os.path.join(KALLA, kallor[sid]["fil"]), a, b, r)
        x = tona(hogpass(x, hp))
        # lika starka: RMS -18 dB (aktiva delen), men aldrig över toppen -1,5 dBFS
        w = int(0.02 * SR); n = len(x) // w
        ram = np.sqrt(np.mean(x[: n * w].reshape(n, w) ** 2, axis=1))
        akt = ram[ram > ram.max() * 0.1]
        x = x * min(RMS / (np.sqrt(np.mean(akt ** 2)) + 1e-9), TOPP / (np.max(np.abs(x)) + 1e-9))
        m = matt(x)
        print(f"{nm:15s} {sid} {a:5.2f}-{b:5.2f} r{r:.2f} {m}")
        rader.append((nm, sid, a, b, r, vad, m))
        if lista:
            continue
        wav = os.path.join(UT, nm + ".wav")
        sf.write(wav, x.astype(np.float32), SR, subtype="PCM_16")
        koda(wav, os.path.join(SPEL, nm + ".m4a"))
    if lista:
        return
    # källförteckningen
    md = ["# Inspelade ljud i Dino Zoo Tycoon (freesound.org, CC0)", "",
          "Klippta med `tools/ljud/dz_inspelat.py` ur de offentliga HQ-förhandslyssningarna. Licensen (CC0 1.0, "
          "public domain) är kontrollerad på varje ljudsida av `fs_hamta.py`. Inget erkännande krävs, men upphovet "
          "står här ändå.", "",
          "| Fil i audio/sfx | Vad | Källa | Upphov | Licens | Avsnitt | Tonhöjd | Längd |", "|---|---|---|---|---|---|---|---|"]
    for nm, sid, a, b, r, vad, m in rader:
        k = kallor[sid]
        tit = k["titel"].rsplit(" by ", 1)[0]
        md.append(f"| {nm}.m4a | {vad} | [{tit}]({k['lank']}) | {k['upphov']} | {k['licens']} | {a:.2f}–{b:.2f} s | "
                  f"{r:.2f} | {m['sek']} s |")
    open(os.path.join(ROT, "KALLOR-inspelat.md"), "w", encoding="utf-8").write("\n".join(md) + "\n")
    print("KLAR", len(rader), "klipp")


if __name__ == "__main__":
    main()
