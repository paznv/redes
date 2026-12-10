#!/usr/bin/env bash
# Descarga fuentes OFL sin «Reserved Font Name» de google/fonts, las vuelve estáticas (400) y hace un subconjunto latino.
set -euo pipefail
cd "$(dirname "$0")/.."
RAW=https://raw.githubusercontent.com/google/fonts/main/ofl
TMP=$(mktemp -d); OUT=vendor/fonts; mkdir -p "$OUT"
UNI="U+0020-007E,U+00A0-024F,U+0370-03FF,U+2200-22FF,U+2300-23FF,U+25A0-25FF,U+02B0-02FF,U+1D00-1DBF,U+2010-2027,U+2030-205E,U+2070-209F,U+2190-21FF,U+2212,U+00B7"
get() { curl -gfsSL "$RAW/$1" -o "$TMP/$2"; }
# id dir regular italic
while read -r id dir reg ita; do
  get "$dir/$reg" "$id-r.ttf"; get "$dir/$ita" "$id-i.ttf"; get "$dir/OFL.txt" "OFL-$id.txt"
  for v in r i; do
    f="$TMP/$id-$v.ttf"
    if python3 -c "from fontTools.ttLib import TTFont;import sys;sys.exit(0 if 'fvar' in TTFont('$f') else 1)"; then
      python3 - "$f" <<'PY'
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
f=TTFont(sys.argv[1]); axes={a.axisTag:a.defaultValue for a in f['fvar'].axes}
if 'wght' in axes: axes['wght']=400
if 'opsz' in axes: axes['opsz']=max(min(12,max(a.maxValue for a in f['fvar'].axes if a.axisTag=='opsz')),min(a.minValue for a in f['fvar'].axes if a.axisTag=='opsz'))
instancer.instantiateVariableFont(f,axes,inplace=True,updateFontNames=True); f.save(sys.argv[1])
PY
    fi
    name=$([ $v = r ] && echo Regular || echo Italic)
    pyftsubset "$f" --unicodes="$UNI" --layout-features='kern,liga,smcp,c2sc' --output-file="$OUT/$id-$name.ttf" 2>/dev/null
  done
  cp "$TMP/OFL-$id.txt" "$OUT/OFL-$id.txt"
done <<'LIST'
crimson crimsontext CrimsonText-Regular.ttf CrimsonText-Italic.ttf
literata literata Literata[opsz,wght].ttf Literata-Italic[opsz,wght].ttf
garamond ebgaramond EBGaramond[wght].ttf EBGaramond-Italic[wght].ttf
notoserif notoserif NotoSerif[wdth,wght].ttf NotoSerif-Italic[wdth,wght].ttf
opensans opensans OpenSans[wdth,wght].ttf OpenSans-Italic[wdth,wght].ttf
inter inter Inter[opsz,wght].ttf Inter-Italic[opsz,wght].ttf
LIST
rm -rf "$TMP"; ls -la "$OUT"

# Liberation Serif 2.1.5 (OFL, misma métrica que Times New Roman). Tiene «Reserved Font Name»,
# así que se copia SIN modificar (ni subconjunto ni instancia) desde el paquete Debian/Ubuntu
# fonts-liberation (2.1.5); la licencia es el archivo LICENSE de github.com/liberationfonts/liberation-fonts.
L=${LIBERATION_DIR:-/usr/share/fonts/truetype/liberation}
cp "$L/LiberationSerif-Regular.ttf" vendor/fonts/liberation-Regular.ttf
cp "$L/LiberationSerif-Italic.ttf" vendor/fonts/liberation-Italic.ttf
