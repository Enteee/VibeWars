#!/bin/sh
# Swatch study for #4813: a mire zone on snow as slush. Usage: 4813-slush-swatch.sh <out.png>
# Each tile: a zone blob over the snow body (#e3e9ec), 200 px, noise-driven.
set -e
out=${1:-4813-slush-swatch.png}
t=$(mktemp -d)
S=200
snow='#e3e9ec'
tile() { # name base1 base2 sheen fleck
  magick -size ${S}x${S} plasma:fractal -seed 7 -colorspace Gray -blur 0x2 -auto-level "$t/n1.png"
  magick -size ${S}x${S} xc: +noise Random -colorspace Gray -blur 0x0.8 -auto-level "$t/g.png"
  magick -size ${S}x${S} plasma:fractal -seed 21 -colorspace Gray -blur 0x3 -auto-level "$t/n2.png"
  magick "$t/n1.png" +level-colors "$2","$3" "$t/body.png"
  # sheen: broad soft pale streaks; grit: fine dark specks
  magick "$t/n2.png" -level 62%,85% -evaluate multiply 0.5 "$t/sa.png"
  magick "$t/g.png" -level 82%,92% -evaluate multiply 0.55 "$t/fa.png"
  magick "$t/body.png" \
    \( -size ${S}x${S} xc:"$4" "$t/sa.png" -compose CopyOpacity -composite \) -compose Over -composite \
    \( -size ${S}x${S} xc:"$5" "$t/fa.png" -compose CopyOpacity -composite \) -compose Over -composite "$t/tex.png"
  magick -size ${S}x${S} xc:black -fill white -draw "ellipse 100,100 84,76 0,360" -blur 0x5 "$t/m0.png"
  magick "$t/m0.png" \( "$t/n1.png" -level 30%,70% -evaluate multiply 0.5 -evaluate add 50% \) -compose Multiply -composite -level 30%,50% "$t/mask.png"
  magick "$t/tex.png" "$t/mask.png" -alpha off -compose CopyOpacity -composite "$t/tx.png"
  magick -size ${S}x${S} xc:"$snow" "$t/tx.png" -compose Over -composite "$t/$1.png"
}
tile a '#8a98a2' '#a3b0b8' '#f2f8fc' '#5d6468'
tile b '#7d8588' '#969a9b' '#e6eff5' '#5a4f42'
tile c '#6b777e' '#8a959b' '#f2f8fc' '#4a4238'
# today's bog for comparison
magick -size ${S}x${S} xc:"$snow" -fill '#383c20' -draw "ellipse 100,100 84,76 0,360" -blur 0x1 "$t/old.png"
for n in old a b c; do magick "$t/$n.png" -gravity south -background '#0e1116' -fill '#e6edf3' -splice 0x22 -font DejaVu-Sans -pointsize 14 -annotate +0+3 "$(case $n in old) echo today: green bog;; a) echo A cold grey-blue;; b) echo B dirty grey, grit;; c) echo C darker, wetter;; esac)" "$t/$n-l.png"; done
magick "$t/old-l.png" "$t/a-l.png" "$t/b-l.png" "$t/c-l.png" +append \( "$t/old-l.png" "$t/a-l.png" "$t/b-l.png" "$t/c-l.png" +append -resize 25% -filter point -resize 400% \) -append -colors 128 "$out"
rm -rf "$t"
