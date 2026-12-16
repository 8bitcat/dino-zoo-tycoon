"""DINO ZOO TYCOON — musik med ACE-Step v1 3.5B (lokalt, Apache 2.0), instrumentalt, egna melodier.
Kopia av ai-ljud/gen_jl_musik.py. Filerna hamnar i audio/music/: meny (titeln, slinga 60–90 s), dag och kvall (parken,
slinga 90–120 s, kväll = 18–06 på telefonens klocka) och klack (jingel 4–6 s när ett ägg kläcks).

  set SANTA_LAS_I_SKRIPTET=1 & python santa_kor.py venv-ace/Scripts/python.exe <denna fil> <dag|meny|klack> [--fro 3]
  --torr     skriv bara ut vad som skulle genereras
En process per låt (KO.md tips 6). Låset tas per låt (santa_las.las_med_vram) och modellen laddas först när låset är vårt.
Inga kända melodier: prompten ber om en egen melodi i en allmän stil, inga titlar eller artister.
"""
import os
import sys
import gc
import time

AI = r"D:\GamesProjects\ai-ljud"
sys.path.insert(0, AI)

ROT = os.path.dirname(os.path.abspath(__file__))
UT = os.path.join(ROT, "ut", "musik")
BAS = ("instrumental, original melody, no vocals, no singing, calm relaxing background music for a cozy pixel art "
       "dinosaur park game, soft and warm, gentle dynamics with no loud peaks, smooth and even, lo-fi, high quality")
# Carl 16 dec: «de är för stressiga låtar, och de ska vara låtar i bakgrunden» -> 70–90 bpm, inga eller mycket lätta
# trummor, mjuka instrument, inga höga toppar, ingen sång, går att loopa.
LATAR = {
    # titelmusiken: lugn och välkomnande
    "meny": (f"{BAS}, peaceful warm title theme, soft fingerpicked acoustic guitar, mellow rhodes electric piano chords, "
             "warm ambient synth pad, gentle and dreamy, no drums, seamless loop, F major, 76 bpm", 100.0, (1, 2)),
    # parkens dagsmusik: spelas hela tiden medan man bygger, ska ligga i bakgrunden
    "dag": (f"{BAS}, easygoing sunny afternoon in a green prehistoric valley, soft wooden marimba melody, "
            "fingerpicked acoustic guitar, warm rhodes chords, very light soft shaker, relaxed and content, "
            "seamless loop, C major, 84 bpm", 140.0, (1, 2)),
    # kvällen (18–06 på telefonens klocka): ännu lugnare
    "kvall": (f"{BAS}, quiet warm evening by a calm lake at sunset, slow soft rhodes electric piano, gentle kalimba, "
              "warm analog synth pad, soft felt piano, sleepy and peaceful, no drums, seamless loop, A minor, 72 bpm",
              140.0, (1, 2)),
    # kläckningen: kort, varm och glad, inga trumpeter eller pukor
    "klack": (f"{BAS}, very short gentle happy jingle, soft marimba and celesta rising arpeggio ending on a warm held "
              "major chord, cute and warm, no drums", 9.0, (1, 2, 3)),
}


def ladda_pipe_klass():
    import soundfile as sf
    import torch
    import torchaudio

    def _spara(path, wav, sample_rate, **kw):
        x = wav.detach().float().cpu().numpy()
        sf.write(str(path), x.T if x.ndim == 2 else x, int(sample_rate), subtype="PCM_16")

    torchaudio.save = _spara
    from acestep import pipeline_ace_step as P
    from acestep.pipeline_ace_step import ACEStepPipeline

    class GpuPipe(ACEStepPipeline):
        """Som ACEStepPipeline.load_checkpoint men med vikterna inlästa direkt på grafikkortet."""

        def load_checkpoint(self, checkpoint_dir=None, export_quantized_weights=False):
            checkpoint_dir = self.get_checkpoint_path(checkpoint_dir, P.REPO_ID)
            dev = "cuda:0"
            self.ace_step_transformer = P.ACEStepTransformer2DModel.from_pretrained(
                os.path.join(checkpoint_dir, "ace_step_transformer"), torch_dtype=self.dtype, device_map=dev).eval()
            self.music_dcae = P.MusicDCAE(dcae_checkpoint_path=os.path.join(checkpoint_dir, "music_dcae_f8c8"),
                                          vocoder_checkpoint_path=os.path.join(checkpoint_dir, "music_vocoder"))
            self.music_dcae = self.music_dcae.to(self.device).eval().to(self.dtype)
            lang_segment = P.LangSegment()
            lang_segment.setfilters(P.language_filters.default)
            self.lang_segment = lang_segment
            self.lyric_tokenizer = P.VoiceBpeTokenizer()
            te = os.path.join(checkpoint_dir, "umt5-base")
            self.text_encoder_model = P.UMT5EncoderModel.from_pretrained(te, torch_dtype=self.dtype, device_map=dev).eval()
            self.text_encoder_model.requires_grad_(False)
            self.text_tokenizer = P.AutoTokenizer.from_pretrained(te)
            self.loaded = True

    return GpuPipe, torch


def seed_for(nm, f):
    return (sum(map(ord, nm)) * 37 + f * 1013 + 4242) % 100000


def main():
    torr = "--torr" in sys.argv
    fro = int(sys.argv[sys.argv.index("--fro") + 1]) if "--fro" in sys.argv else None
    args = [a for a in sys.argv[1:] if not a.startswith("--") and not a.isdigit()]
    okand = [a for a in args if a not in LATAR]
    if okand:
        print("okänt namn:", " ".join(okand), "| finns:", " ".join(LATAR))
        return 2
    namn = args or list(LATAR)
    plan = []
    for nm in namn:
        fron = [f for f in ([fro] if fro else LATAR[nm][2]) if not os.path.exists(os.path.join(UT, f"{nm}_{f}.wav"))]
        plan.append((nm, fron))
    if torr:
        for nm, fron in plan:
            prompt, sek, _ = LATAR[nm]
            for f in fron:
                print(f"TORR {nm}_{f}.wav  {sek:.0f} s  frö {seed_for(nm, f)}")
            print(f"       prompt: {prompt}")
        return 0
    os.makedirs(UT, exist_ok=True)
    GpuPipe, torch = ladda_pipe_klass()
    from santa_las import las_med_vram, unlock
    for nm, fron in plan:
        prompt, sek, _ = LATAR[nm]
        if not fron:
            print("finns", nm, flush=True)
            continue
        las_med_vram(f"dino zoo musik {nm} (ACE-Step)", float(os.environ.get("SANTA_MUSIK_VRAM", "7.0")))
        pipe = None
        t0 = time.time()
        try:
            pipe = GpuPipe(checkpoint_dir="", dtype="bfloat16", torch_compile=False, cpu_offload=False,
                           overlapped_decode=True)
            for f in fron:
                seed = seed_for(nm, f)
                pipe(audio_duration=sek, prompt=prompt, lyrics="[instrumental]", infer_step=60, guidance_scale=15,
                     scheduler_type="euler", cfg_type="apg", omega_scale=10, manual_seeds=[seed],
                     guidance_interval=0.5, guidance_interval_decay=0.0, min_guidance_scale=3,
                     use_erg_tag=True, use_erg_lyric=False, use_erg_diffusion=True, oss_steps=None,
                     save_path=os.path.join(UT, f"{nm}_{f}.wav"))
                print("ok", nm, f, "frö", seed, flush=True)
                torch.cuda.empty_cache()
        finally:
            del pipe
            gc.collect()
            torch.cuda.empty_cache()
            unlock()
        print(f"klar {nm} ({time.time() - t0:.0f} s)", flush=True)
        time.sleep(5)
    return 0


if __name__ == "__main__":
    sys.exit(main())
