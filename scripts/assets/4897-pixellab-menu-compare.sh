#!/usr/bin/env bash
# #4897: builds docs/art/4897-pixellab-menu-compare.png from the raw Pixellab
# outputs in docs/art/4897-pixellab-menu/ and today's menu shot (today-menu.png).
# The mock-up pastes today's DOM pieces (header, rail, cards) over the pixel
# backdrop, a scrim under them, the Pixellab logo and a 9-sliced Pixellab frame.
set -euo pipefail
cd "$(dirname "$0")/../../docs/art/4897-pixellab-menu"
BG=${1:-backdrop-hall.png}
# backdrop 4x, cropped to 1280x720, darkened by a scrim
magick "$BG" -filter point -resize 400% -gravity center -crop 1280x720+0+0 +repage \
  \( -size 1280x720 xc:'#08080a' -alpha set -channel A -evaluate set 40% +channel \) -composite /tmp/m-bg.png
# logo 1.5x
magick logo.png -filter point -resize 150% /tmp/m-logo.png
# DOM pieces from today's menu
magick today-menu.png -crop 1280x60+0+0 +repage /tmp/m-head.png
magick today-menu.png -crop 74x660+0+60 +repage /tmp/m-rail.png
magick today-menu.png -crop 580x205+100+58 +repage /tmp/m-cards.png
# frame: 9-slice of the kit panel (16 px border), stretched to the cards
magick kit.png -crop 224x128+60+55 +repage /tmp/m-pan.png
magick /tmp/m-pan.png -crop 16x16+0+0 +repage /tmp/c1.png
magick /tmp/m-pan.png -crop 16x16+208+0 +repage /tmp/c2.png
magick /tmp/m-pan.png -crop 16x16+0+112 +repage /tmp/c3.png
magick /tmp/m-pan.png -crop 16x16+208+112 +repage /tmp/c4.png
magick /tmp/m-pan.png -crop 192x16+16+0 +repage -filter point -resize 548x48 /tmp/e1.png
magick /tmp/m-pan.png -crop 192x16+16+112 +repage -filter point -resize 548x48 /tmp/e2.png
magick /tmp/m-pan.png -crop 16x96+0+16 +repage -filter point -resize 48x141 /tmp/e3.png
magick /tmp/m-pan.png -crop 16x96+208+16 +repage -filter point -resize 48x141 /tmp/e4.png
magick /tmp/m-pan.png -crop 192x96+16+16 +repage -filter point -resize 548x141 /tmp/mid.png
for c in c1 c2 c3 c4; do magick /tmp/$c.png -filter point -resize 300% /tmp/$c.png; done
magick -size 644x237 xc:none \
  /tmp/mid.png -geometry +48+48 -composite \
  /tmp/e1.png -geometry +48+0 -composite /tmp/e2.png -geometry +48+189 -composite \
  /tmp/e3.png -geometry +0+48 -composite /tmp/e4.png -geometry +596+48 -composite \
  /tmp/c1.png -geometry +0+0 -composite /tmp/c2.png -geometry +596+0 -composite \
  /tmp/c3.png -geometry +0+189 -composite /tmp/c4.png -geometry +596+189 -composite /tmp/m-frame.png
magick /tmp/m-bg.png \
  /tmp/m-cards.png -geometry +94+84 -composite \
  /tmp/m-rail.png -geometry +0+60 -composite \
  /tmp/m-head.png -geometry +0+0 -composite \
  /tmp/m-logo.png -geometry +780+120 -composite ../4897-pixellab-menu-mock.png
# frame + button with long labels (de, ru) and RTL (ar): text is live, never baked
HERE=$(pwd)
K="$HERE/kit.png"
btn() { # label out width
  magick "$K" -crop 112x46+42+10 +repage -fill '#141b2e' -draw "rectangle 10,12 101,33" -filter point -resize 300% /tmp/b0.png
  magick /tmp/b0.png -crop 36x138+0+0 +repage /tmp/bl.png
  magick /tmp/b0.png -crop 36x138+300+0 +repage /tmp/br.png
  magick /tmp/b0.png -crop 264x138+36+0 +repage -filter point -resize "$(( $3 * 2 - 72 ))x138!" /tmp/bm.png
  magick /tmp/bl.png /tmp/bm.png /tmp/br.png +append +repage /tmp/bb.png
  magick /tmp/bb.png -font DejaVu-Sans -pointsize 40 -fill '#d9b872' -gravity center -annotate +0+0 "$1" -filter point -resize 50% "$2"
}
btn "Spielen" /tmp/pb-en.png 360
btn "Zufälliges Gefecht starten" /tmp/pb-de.png 360
btn "Начать случайный бой" /tmp/pb-ru.png 360
btn "ابدأ اللعب" /tmp/pb-ar.png 300
magick /tmp/pb-en.png /tmp/pb-de.png /tmp/pb-ru.png /tmp/pb-ar.png -background '#0b0d14' -append /tmp/pbs.png
# mobile 360x640
magick /tmp/m-bg.png -gravity center -crop 360x640+0+0 +repage \
  \( logo.png -filter point -resize 125% \) -gravity north -geometry +0+40 -composite /tmp/pbs.png -gravity south -geometry +0+60 -composite /tmp/m-mobile.png
magick \( today-menu.png -resize 640x \) \( ../4897-pixellab-menu-mock.png -resize 640x \) +append -background '#08080a' \
  \( /tmp/m-mobile.png -resize x360 \) -gravity center -append -resize 800x ../4897-pixellab-menu-compare.png
