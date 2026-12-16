"""Dino Zoo Tycoon: promptarna till effekterna (Stable Audio Open). Används av gen_dz_sfx.py och dz_valj.py."""
NEG_SFX = "low quality, music, melody, speech, voice, talking, singing, distorted, muffled, noise hiss, reverb tail"
NEG_MUS = "low quality, speech, voice, talking, singing, vocals, choir, distorted, muffled, out of tune"
NEG_FOLEY = "low quality, music, melody, speech, voice, talking, singing, distorted, muffled"
# djurläten och jublet ÄR röster: inget speech/voice i negativlistan
NEG_DJUR = "low quality, music, melody, singing, words, distorted, muffled, noise hiss, scary, horror"
NEG_JUBEL = "low quality, music, melody, singing, distorted, muffled, noise hiss"
NEG_MAGI = "low quality, speech, voice, talking, singing, vocals, distorted, muffled, scary, horror, dark"

# namn: (prompt, sekunder att generera, negativ)
LJUD = {
    # ---- dinosaurieparken (nya) ----
    "vral": ("A big friendly cartoon dinosaur giving one short majestic roar, deep warm powerful rumble that rises and "
             "fades, playful and proud, not scary, video game creature, close up", 3, NEG_DJUR),
    "kvitter": ("A tiny cute baby dinosaur hatchling chirping, two quick high squeaky happy peeps, adorable little "
                "bird-like creature, close up", 2, NEG_DJUR),
    "tugg": ("A large gentle animal munching fresh leafy plants, a few soft crunchy chewing bites of leaves and "
             "stems, close up foley", 2, NEG_FOLEY),
    "agg_knack": ("A single crisp crack of an eggshell, one short sharp delicate crack, close up foley, isolated",
                  1, NEG_FOLEY),
    "klack": ("A large egg hatching: eggshell cracking and breaking apart with crunchy shell pieces, followed by a "
              "bright magical sparkling chime reveal with twinkling bells and a soft shimmer, video game, close up",
              3, NEG_MAGI),
    "mutant": ("Shimmering magical transformation sound, swirling glassy chimes and a rising mystical synth shimmer "
               "with sparkles, otherworldly but friendly and wondrous, video game", 3, NEG_MAGI),
    "plask": ("A small splash of water, something dropping into a pond, short wet splash and droplets, close up foley",
              1, NEG_FOLEY),
    "staket": ("A wooden mallet hammering a wooden fence post into the ground, two quick solid wooden knocks, "
               "close up foley", 2, NEG_FOLEY),
    "jubel": ("A small happy crowd of park visitors cheering and clapping briefly, cheerful hooray and applause, "
              "families having fun, short", 3, NEG_JUBEL),
    "sop": ("Trash dropped into a metal garbage bin, a short rattle of a can and crumpled paper landing, "
            "close up foley", 1, NEG_FOLEY),
    # ---- grundljuden (ersätter de lånade, samma filnamn) ----
    "klick": ("A single soft short wooden tap, a fingertip clicking a small bamboo button, crisp tiny click, "
              "close up, isolated", 1, NEG_SFX),
    "oppna": ("A small wooden lid flipped open with a soft hollow bamboo pop and a light leafy whoosh, short, "
              "close up foley", 1, NEG_FOLEY),
    # fel/pip/stall gjorda om 16 dec (Carl på ljudsidan): fel ska KÄNNAS som «nej, det går inte», pip får inte låta som
    # en fågel (det är en påminnelseklocka), stall «gör om». Gamla tagningar 1–3, nya från --fran 4.
    "fel": ("Friendly video game denial sound meaning not allowed: two quick descending low muted wooden marimba "
            "notes, uh-oh, a soft buzzy bonk on the second note, clear and short, isolated", 2, NEG_SFX),
    "mynt": ("A single gold coin dropped onto a small pile of coins, bright metallic clink and short jingle, "
             "close up foley", 1, NEG_FOLEY),
    "kassa": ("An old cash register ringing: a bright bell ding and the drawer sliding open with coins jingling, "
              "close up foley", 2, NEG_FOLEY),
    "gava": ("Short happy reward chime, bright marimba run going up with small bells and a soft sparkle, "
             "video game, isolated", 2, NEG_MUS),
    "niva": ("Short triumphant level up fanfare, bright brass and marimba playing a rising happy melody ending on a "
             "major chord with a timpani roll, jungle adventure video game", 4, NEG_MUS),
    "forskning": ("Discovery chime, a bright magical glockenspiel and marimba arpeggio going up with a soft shimmer, "
                  "eureka moment, video game, isolated", 2, NEG_MUS),
    "bygg": ("A hammer nailing wooden planks, two quick solid wooden hammer knocks, building construction, "
             "close up foley", 2, NEG_FOLEY),
    "stall": ("Placing a small wooden object down on a wooden table, one solid satisfying wooden thunk with a tiny "
              "rattle, clear placement sound, close up foley, isolated", 1, NEG_FOLEY),
    "riv": ("A small wooden fence structure being knocked down, wooden planks clattering and falling onto the "
            "ground, short, close up foley", 2, NEG_FOLEY),
    # ---- de sista lånade (från Mobilfabriken och Pizzerian), egna sedan 2026-12-15 ----
    "tick": ("A tiny soft wooden tick, a small pebble tapped on a bamboo stick, very short and light, close up, "
             "isolated", 1, NEG_SFX),
    "pip": ("A small brass hand bell rung twice, ding ding, clear warm metallic bell tone with a short ring out, "
            "a gentle reminder to look, close up, isolated", 2, NEG_MUS + ", bird, chirp, tweet, whistle"),
    "klar": ("Short cheerful completion chime, three quick rising marimba and kalimba notes with a soft sparkle, "
             "something is ready, video game, isolated", 2, NEG_MUS),
    "dorr": ("A wooden jungle gate swinging open, a short creak of rope and wood and a soft knock as it stops, "
             "close up foley", 2, NEG_FOLEY),
    "anstall": ("A friendly welcome jingle, a quick happy two note whistle and a light hand drum tap, a new park "
                "keeper joins the team, video game, isolated", 2, NEG_MUS),
    "betyg": ("A short snare and bongo drum roll building up and ending on one bright cymbal and marimba hit, "
              "announcement of results, jungle adventure video game", 3, NEG_MUS),
    "stjarna": ("A bright magical star twinkle, sparkling glockenspiel notes and shimmering chimes rising quickly, "
                "reward earned, video game, isolated", 2, NEG_MAGI),
}
