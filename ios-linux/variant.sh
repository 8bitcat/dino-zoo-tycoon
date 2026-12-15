# Varianten för bygget i WSL (kopierat från mobilfabriken/ios-linux, 2026-12-13). Dino Zoo Tycoon har bara en variant.
#   . ios-linux/variant.sh [dinotycoon]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-dinotycoon}
case "$VARIANT" in
  dinotycoon) APPNAMN=DinoTycoon; BUNDLE=io.eightbitcat.dinotycoon; APPID=6846571814; NAMN="Dino Zoo"; SCHEMA=dinotycoon ;;
  *) echo "okänd variant «$VARIANT» (dinotycoon)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
