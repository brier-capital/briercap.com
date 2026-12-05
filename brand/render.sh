#!/bin/sh
# Render the PNG brand assets from the SVG masters (assets/emblem.svg, assets/lockup.svg).
# Needs rsvg-convert and ImageMagick (brew install librsvg imagemagick). Run from the repo root.
set -eu
NAVY='#0a223a'
PAPER='#faf9f5'
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
sed "s/fill=\"$NAVY\"/fill=\"#ffffff\"/g" assets/emblem.svg > "$T/emblem-white.svg"
sed "s/fill=\"$NAVY\"/fill=\"#ffffff\"/g" assets/lockup.svg > "$T/lockup-white.svg"

# icon SIZE MARK OUT: white emblem MARK px wide, centred on a navy square
icon() {
  rsvg-convert -w "$2" "$T/emblem-white.svg" -o "$T/m.png"
  magick -size "$1x$1" "xc:$NAVY" "$T/m.png" -gravity center -composite -strip "$3"
}
icon 180 104 assets/apple-touch-icon.png
icon 800 440 brand/linkedin-logo.png

# Social preview: white lockup on navy
rsvg-convert -w 760 "$T/lockup-white.svg" -o "$T/l.png"
magick -size 1200x630 "xc:$NAVY" "$T/l.png" -gravity center -composite -strip assets/og-v2.png

# LinkedIn cover: navy, with the emblem's bars echoed large and faint at the right
rsvg-convert -h 300 "$T/emblem-white.svg" -o "$T/c.png"
magick -size 2256x382 "xc:$NAVY" \( "$T/c.png" -channel A -evaluate multiply 0.08 +channel \) \
  -gravity east -geometry +180+0 -composite -strip brand/linkedin-cover.png
echo "rendered"
