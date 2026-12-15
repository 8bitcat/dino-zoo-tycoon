# Startskärmen (Splash) till iPhone-appen: spelets egen ikon mitt på en varm mörk botten (#2a1c1e, paletten).
# Förlagans startskärm (Toy Tycoons nalle) låg kvar i app/ios efter kopieringen – det här skriver över den.
#   python tools/splash.py
from PIL import Image, ImageDraw
import json, os
ROT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BG = (0x2a, 0x1c, 0x1e)
ikon = Image.open(os.path.join(ROT, 'assets', 'appicon.png')).convert('RGB')
S, I = 2732, 512                                   # ikonen 512 px = 1024/2, heltalsskala, ingen utjämning
ik = ikon.resize((I, I), Image.NEAREST)
mask = Image.new('L', (I, I), 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, I - 1, I - 1), radius=112, fill=255)
bild = Image.new('RGB', (S, S), BG); bild.paste(ik, ((S - I) // 2, (S - I) // 2), mask)
mapp = os.path.join(ROT, 'app', 'ios', 'App', 'App', 'Assets.xcassets', 'Splash.imageset')
for n in ('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png'): bild.save(os.path.join(mapp, n), optimize=True)
fs = os.path.join(ROT, 'ios-linux', 'mall', 'LaunchBackground.colorset', 'Contents.json')
j = json.load(open(fs)); j['colors'][0]['color']['components'].update({'red': '0x2A', 'green': '0x1C', 'blue': '0x1E'})
json.dump(j, open(fs, 'w'), indent=2)
print('splash klar')
