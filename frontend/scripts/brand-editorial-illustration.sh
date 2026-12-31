#!/usr/bin/env bash
# Embed the QR and signature in the original canvas.
set -euo pipefail
if [ "$#" -ne 3 ]; then
  echo 'Usage: brand-editorial-illustration.sh SOURCE OUTPUT OUTPUT_THUMBNAIL' >&2
  exit 2
fi
root="$(cd "$(dirname "$0")/../.." && pwd)"
qr_dir="$(mktemp -d)"
trap 'rm -r -- "$qr_dir"' EXIT
qr="$qr_dir/platform.png"
node "$root/frontend/node_modules/qrcode/bin/qrcode" -e L -s 2 -m 4 -o "$qr" 'https://markbergedorf.github.io/bergedorf-gemeinsam/' 
width="$(identify -format %w "$1")"
if (( width < 750 )); then
  echo 'Use an original illustration of at least 750 px width.' >&2
  exit 1
fi
qr_size="$(identify -format %w "$qr")"
inset=$((width / 90))
text_inset=$((qr_size + 2 * inset))
font_size=$((width / 85))
caption_size=$((font_size * 3 / 4))
caption=$((inset + caption_size + 4))
signature=$((caption + font_size + 4))
convert "$1" -strip \
  "$qr" -gravity southeast -geometry "+${inset}+${inset}" -composite \
  -font DejaVu-Sans -fill white -undercolor '#15291ee8' \
  -pointsize "$font_size" -annotate "+${text_inset}+${signature}" ' Bergedorf gemeinsam ' \
  -pointsize "$caption_size" -annotate "+${text_inset}+${caption}" ' KI-generierte Illustration ' \
  -quality 88 "$2"
convert "$2" -resize '550x550>' -quality 85 "$3"
