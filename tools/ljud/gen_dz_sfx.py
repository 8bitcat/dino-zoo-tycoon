"""DINO ZOO TYCOON — ljudeffekter med Stable Audio Open 1.0 (lokalt på grafikkortet, inga nycklar).
Kopia av ai-ljud/gen_jl_sfx.py (Jarling). Namnen = filerna i jag-skulle-vilja-gora-ett-dino-zoo-tycoo/audio/sfx/.
Konceptet: mysig dinosauriepark i pixelstil (trä, bambu, sten, djungel), lekfulla dinosaurier, kläckningen är höjdpunkten.

  python santa_kor.py venv/Scripts/python.exe <denna fil>              alla, 3 varianter → ut/sfx/raw/<namn>_<k>.wav
  ... <denna fil> vral klack      bara de namngivna;  --n 3  --steg 120  --fran 4 (nytt frö)  --om (gör om)

Licens: Stability AI Community License — fritt kommersiellt bruk under 1 MUSD i årsintäkter; ljuden är våra.
Låset heavy.lock tas PER LJUD (DELA-GRAFIKKORTET.md), 5 s paus mellan ljuden. dz_valj.py trimmar, väljer och kodar.
"""
import os
import sys
import json
import time
import gc

AI = r"D:\GamesProjects\ai-ljud"
sys.path.insert(0, AI)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import numpy as np
import soundfile as sf
import torch
from diffusers import StableAudioPipeline

ROT = os.path.dirname(os.path.abspath(__file__))
UT = os.path.join(ROT, "ut", "sfx", "raw")
from dz_promptar import LJUD  # noqa: E402


LOCK = r"D:\GamesProjects\_lock\heavy.lock"   # delat; tas PER LJUD enligt ai-ljud/DELA-GRAFIKKORTET.md


def _pid_alive(pid):
    import subprocess
    try:
        out = subprocess.run(["tasklist", "/FI", f"PID eq {pid}", "/NH"], capture_output=True, text=True).stdout
        return str(pid) in out
    except Exception:
        return True


def lock():
    os.makedirs(os.path.dirname(LOCK), exist_ok=True)
    w = 0
    while True:
        try:
            fd = os.open(LOCK, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            with os.fdopen(fd, "w") as f:
                json.dump({"pid": os.getpid(), "label": "dino zoo sfx (stable audio)", "t": time.time()}, f)
            return
        except (FileExistsError, PermissionError):
            info = {}
            if w % 100 == 0:
                try:
                    info = json.load(open(LOCK))
                    if time.time() - info.get("t", 0) > 3 * 3600 or not _pid_alive(int(info.get("pid", 0))):
                        os.remove(LOCK)
                        continue
                except Exception:
                    info = {}
            if w % 3000 == 0:
                print(f"väntar på låset ({info.get('label', '?')}) {w // 600} min", flush=True)
            time.sleep(0.1)
            w += 1


def unlock():
    try:
        if json.load(open(LOCK)).get("pid") == os.getpid():
            os.remove(LOCK)
    except Exception:
        pass


def vram_vanta(gb, max_s):
    import subprocess
    t = 0
    while True:
        try:
            u, tot = [float(v) for v in subprocess.run(
                ["nvidia-smi", "--query-gpu=memory.used,memory.total", "--format=csv,noheader,nounits"],
                capture_output=True, text=True).stdout.strip().splitlines()[0].split(",")]
            fri = (tot - u) / 1024
        except Exception:
            return True
        if fri >= gb:
            return True
        if t >= max_s:
            return False
        if t % 120 == 0:
            print(f"har låset, väntar på grafikminne ({fri:.1f} GB ledigt)", flush=True)
        time.sleep(5)
        t += 5


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    n = int(sys.argv[sys.argv.index("--n") + 1]) if "--n" in sys.argv else 3
    steg = int(sys.argv[sys.argv.index("--steg") + 1]) if "--steg" in sys.argv else 120
    fran = int(sys.argv[sys.argv.index("--fran") + 1]) if "--fran" in sys.argv else 1
    args = [a for a in args if not a.isdigit()]
    namn = args or list(LJUD)
    om = "--om" in sys.argv
    fil = lambda nm, k: os.path.join(UT, f"{nm}_{k}.wav")
    namn = [nm for nm in namn if om or not all(os.path.exists(fil(nm, fran + k)) for k in range(n))]
    print("att göra:", " ".join(namn), flush=True)
    if not namn:
        return
    os.makedirs(UT, exist_ok=True)
    pipe = StableAudioPipeline.from_pretrained("stabilityai/stable-audio-open-1.0", torch_dtype=torch.float16)
    import ljudkort
    plats = ljudkort.placera(pipe)
    pipe.set_progress_bar_config(disable=True)
    sr = pipe.vae.sampling_rate
    lp = os.path.join(UT, "ljud.json")
    ko = os.environ.get("DZ_KO_NR")
    for nm in namn:
        prompt, gen, neg = LJUD[nm]
        seed = 7300 + sum(map(ord, nm)) * 7 + (0 if fran == 1 else 7919 * fran)
        t0 = time.time()
        while True:
            lock()
            if vram_vanta(1.5 if plats == "kort" else 3.5, 600):
                break
            unlock()
            print("för lite grafikminne på 10 min, släpper låset en stund", flush=True)
            time.sleep(60)
        try:
            for k in range(n):   # en variant per omgång (minnesvakten, KO.md #13)
                if not om and os.path.exists(fil(nm, fran + k)):
                    continue
                g = torch.Generator("cpu").manual_seed(seed + k)
                with torch.inference_mode():
                    ut = pipe(prompt, negative_prompt=neg, num_inference_steps=steg, audio_end_in_s=float(gen),
                              num_waveforms_per_prompt=1, generator=g).audios
                x = ut[0].float().cpu().numpy()[:, : int(gen * sr)].T
                sf.write(fil(nm, fran + k), x, sr, subtype="FLOAT")
                del ut
                torch.cuda.empty_cache()
        finally:
            gc.collect()
            torch.cuda.empty_cache()
            unlock()
        print(f"ok {nm} ({time.time() - t0:.0f} s)", flush=True)
        try:
            sys.path.insert(0, r"D:\GamesProjects\_lock")
            from framsteg import framsteg
            klara = sum(all(os.path.exists(fil(x, fran + k)) for k in range(n)) for x in LJUD)
            if ko:
                framsteg("gpu", int(ko), klart=7 + klara, totalt=7 + len(LJUD), enhet="ljud",
                         steg=f"Stable Audio: Dino Zoo {nm}")
        except Exception:
            pass
        logg = json.load(open(lp, encoding="utf-8")) if os.path.exists(lp) else {}
        e = logg.get(nm, {})
        e.update({"modell": "stabilityai/stable-audio-open-1.0", "prompt": prompt, "negativ": neg, "sek": gen,
                  "steg": steg})
        e.setdefault("frön", {})[f"{fran}-{fran + n - 1}"] = seed
        logg[nm] = e
        with open(lp, "w", encoding="utf-8") as f:
            json.dump(logg, f, ensure_ascii=False, indent=1)
        time.sleep(5)


if __name__ == "__main__":
    main()
