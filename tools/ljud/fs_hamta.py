"""Hämta CC0-ljud från freesound.org: kontrollerar licensen på ljudsidan (måste vara publicdomain/zero), tar titel,
upphov och längd därifrån och laddar ner den offentliga HQ-förhandslyssningen till ut/kalla/<id>.mp3.
  python -I fs_hamta.py 843486 840892 ...      metadata i ut/kalla/kallor.json (används av dz_inspelat.py och KALLOR)"""
import html, json, os, re, sys, time, urllib.error, urllib.request

UA = {"User-Agent": "Mozilla/5.0"}
UT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "ut", "kalla")


def get(u):
    for f in range(5):
        try:
            r = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60)
            return r.geturl(), r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or f == 4:
                raise
            time.sleep(20 * (f + 1))


def main(ids):
    os.makedirs(UT, exist_ok=True)
    kp = os.path.join(UT, "kallor.json")
    k = json.load(open(kp, encoding="utf-8")) if os.path.exists(kp) else {}
    for sid in ids:
        if sid in k and os.path.exists(os.path.join(UT, sid + ".mp3")):
            print("finns", sid, k[sid]["titel"]); continue
        url, b = get(f"https://freesound.org/s/{sid}/")
        t = b.decode("utf-8", "replace")
        if "creativecommons.org/publicdomain/zero" not in t:
            print("INTE CC0, hoppar över", sid, url); continue
        tit = html.unescape(re.search(r'<meta property="og:title" content="([^"]+)"', t).group(1))
        usr = re.search(r"/people/([^/]+)/sounds/" + sid, url + t).group(1)
        mp3 = re.search(r'https://cdn\.freesound\.org/previews/\d+/' + sid + r'_\d+-hq\.mp3', t)
        if not mp3:
            mp3 = re.search(r'https://cdn\.freesound\.org/previews/\d+/' + sid + r'_\d+-lq\.mp3', t)
        mp3 = mp3.group(0).replace("-lq.mp3", "-hq.mp3")
        dur = re.search(r'data-duration="([\d.]+)"', t)
        _, a = get(mp3)
        open(os.path.join(UT, sid + ".mp3"), "wb").write(a)
        k[sid] = {"titel": tit, "upphov": usr, "licens": "CC0 1.0", "lank": f"https://freesound.org/s/{sid}/",
                  "langd": round(float(dur.group(1)), 1) if dur else None, "fil": f"{sid}.mp3"}
        print("ok", sid, usr, "|", tit, len(a), "byte")
        json.dump(k, open(kp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        time.sleep(4)


if __name__ == "__main__":
    main(sys.argv[1:])
