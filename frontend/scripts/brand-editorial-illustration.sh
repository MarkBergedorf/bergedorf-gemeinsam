#!/usr/bin/env bash
# Embed the QR and signature in the original canvas.
set -euo pipefail
if [ "$#" -ne 3 ]; then
  echo 'Usage: brand-editorial-illustration.sh SOURCE OUTPUT OUTPUT_THUMBNAIL' >&2
  exit 2
fi
root="$(cd "$(dirname "$0")/../.." && pwd)"
qr="$root/assets/social/bergedorf-gemeinsam-qr.png"
width="$(identify -format %w "$1")"
if (( width < 500 )); then
  echo 'Use an original illustration of at least 500 px width.' >&2
  exit 1
fi
qr_size=$((width * 18 / 100))
inset=$((width / 90))
text_inset=$((qr_size + 2 * inset))
font_size=$((width / 43))
caption_size=$((font_size * 3 / 4))
caption=$((inset + caption_size + 4))
signature=$((caption + font_size + 4))
convert "$1" -strip \
  \( "$qr" -filter point -resize "${qr_size}x${qr_size}" \) -gravity southeast -geometry "+${inset}+${inset}" -composite \
  -font DejaVu-Sans -fill white -undercolor '#15291ee8' \
  -pointsize "$font_size" -annotate "+${text_inset}+${signature}" ' Bergedorf gemeinsam ' \
  -pointsize "$caption_size" -annotate "+${text_inset}+${caption}" ' KI-generierte Illustration ' \
  -quality 88 "$2"
convert "$2" -resize '550x550>' -quality 85 "$3"
