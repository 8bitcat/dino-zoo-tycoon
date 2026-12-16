"""Sök CC0-ljud på freesound.org (sökfiltret license:"Creative Commons 0"), utan API-nyckel.
  python -I fs_sok.py "emu boom" ["ostrich hiss" ...] [--max 2.5]  (max längd i minuter, för att slippa timslånga filer)
Skriver: id | upphov | längd s | licens | titel | hq-förhandslyssning. Licensen kontrolleras igen på ljudsidan vid hämtning
(fs_hamta.py), sökfiltret räcker inte som bevis."""
import html, re, sys, time, urllib.error, urllib.parse, urllib.request

UA = {"User-Agent": "Mozilla/5.0"}


def sok(q, maxmin):
    u = "https://freesound.org/search/?" + urllib.parse.urlencode({"q": q, "f": 'license:"Creative Commons 0"', "g": "0"})
    for forsok in range(5):   # 429: freesound begränsar takten, vänta och försök igen
        try:
            t = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=30).read().decode("utf-8", "replace")
            break
        except urllib.error.HTTPError as e:
            if e.code != 429 or forsok == 4:
                raise
            time.sleep(20 * (forsok + 1))
    for blk in t.split('data-mp3="')[1:]:
        mp3 = blk.split('"', 1)[0]
        m = re.search(r"previews/\d+/(\d+)_\d+-lq\.mp3", mp3)
        if not m:
            continue
        sid = m.group(1)
        tit = re.search(r'title="([^"]+)"', blk)
        dur = re.search(r'data-duration="([\d.]+)"', blk)
        lic = re.search(r'title="License: ([^"]+)"', blk)
        usr = re.search(r'/people/([^/]+)/sounds/' + sid, blk)
        d = float(dur.group(1)) if dur else 0
        if d > maxmin * 60:
            continue
        print(f"{sid} | {usr.group(1) if usr else '?'} | {d:6.1f} | {lic.group(1) if lic else '?'} | "
              f"{html.unescape(tit.group(1)) if tit else '?'} | {mp3.replace('-lq.mp3', '-hq.mp3')}")


if __name__ == "__main__":
    a = sys.argv[1:]
    mx = float(a[a.index("--max") + 1]) if "--max" in a else 3.0
    qs = [x for i, x in enumerate(a) if x != "--max" and (i == 0 or a[i - 1] != "--max")]
    for q in qs:
        print(f"== {q}")
        try:
            sok(q, mx)
            time.sleep(8)
        except Exception as e:
            print("FEL", e)
