#!/bin/sh
# tools/art.sh RAWDIR   rebuilds art/*.webp from the full-size generated sheets (PNG, transparent), which are not in this repo.
# A sheet that holds two drawings is split by finding its two biggest solid shapes, so nothing depends on where the model
# put them. Every layer is trimmed to its pixels and scaled to about two and a half times the size it is drawn at.
# Needs ImageMagick 7. Run from the repo folder, then run `node tools/build.mjs` to stamp the layers into the components.
set -e
RAW=${1:?usage: tools/art.sh RAWDIR}; OUT=$(pwd)/art; mkdir -p "$OUT"
Q="-quality 84 -define webp:alpha-quality=90 -define webp:method=6"
one() { magick "$RAW/${3:-$1}.png" -channel A -level 8%,100% +channel -trim +repage -resize $2 $Q "$OUT/$1.webp"; }   # name size [source]
# pair NAME SIZE x|y: the two biggest shapes, in reading order along that axis, as NAME-0 and NAME-1
pair() {
  magick "$RAW/$1.png" -alpha extract -threshold 8% -define connected-components:verbose=true \
    -define connected-components:area-threshold=20000 -connected-components 8 null: 2>/dev/null |
    awk 'NR > 1 && $5 !~ /gray\(0\)|black/ { split($2, a, /[x+]/); print $4, a[1], a[2], a[3], a[4] }' | sort -rn | head -2 |
    sort -n -k$([ "$3" = y ] && echo 5 || echo 4) | {
      i=0; while read area w h x y; do
        magick "$RAW/$1.png" -crop "${w}x${h}+${x}+${y}" +repage -resize $2 $Q "$OUT/$1-$i.webp"; i=$((i + 1))
      done; }
}
pair bop 400x x; one bop-2 400x bop-dazed; pair bulb x270 x; pair track 560x y; one trombone 380x; pair box 250x x
pair radio 160x x; one pen x250; pair tab 250x x; pair thermo 600x y; pair star 150x x; pair toaster 420x x
pair bird 160x x; one toast 220x; one balloon 400x; one check 220x
one palm 128x; one glove 128x; one fist 160x; one knuckle 128x; one shoe 104x; one puff 96x; one spark 64x; one note 64x; one drop x44
for w in bop click toot splat pop ding phew tweet; do one sfx-$w 280x; done
ls "$OUT" | wc -l; du -sh "$OUT"
