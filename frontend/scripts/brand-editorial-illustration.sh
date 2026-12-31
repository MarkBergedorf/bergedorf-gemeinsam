#!/usr/bin/env bash
# Place the QR and signature below the illustration, leaving all artwork visible.
set -euo pipefail
if [ "$#" -ne 3 ]; then
  echo 'Usage: brand-editorial-illustration.sh SOURCE OUTPUT OUTPUT_THUMBNAIL' >&2
  exit 2
fi
root="$(cd "$(dirname "$0")/../.." && pwd)"
qr="$root/assets/social/bergedorf-gemeinsam-qr.png"
width="$(identify -format %w "$1")"
qr_size=$((width / 5))
strip=$((qr_size + 16))
text_inset=$((qr_size + 24))
caption=$((strip / 2 - 16))
signature=$((caption + 27))
if (( width < 500 )); then
  echo 'Use an original illustration of at least 500 px width.' >&2
  exit 1
fi
convert "$1" -strip -background '#f7f9f4' -gravity south -splice "0x${strip}" \
  \( "$qr" -filter point -resize "${qr_size}x${qr_size}" \) -gravity southeast -geometry +8+8 -composite \
  -font DejaVu-Sans -pointsize 24 -fill '#214c3b' -gravity southeast \
  -annotate "+${text_inset}+${signature}" 'Bergedorf gemeinsam' -pointsize 17 -annotate "+${text_inset}+${caption}" 'KI-generierte Illustration' \
  -quality 88 "$2"
convert "$2" -resize '330x330>' -quality 84 "$3"
