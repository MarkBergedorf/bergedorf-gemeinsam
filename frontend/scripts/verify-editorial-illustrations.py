"""Check the embedded platform QR on all editorial illustration derivatives."""
from pathlib import Path

from PIL import Image
import zxingcpp


PUBLIC_HOME = "https://markbergedorf.github.io/bergedorf-gemeinsam/"
FRONTEND = Path(__file__).resolve().parents[1]
ASSETS = FRONTEND / "public" / "assets"
ORIGINALS = FRONTEND / "illustration-originals"


def check_qr(image, path, rendition):
    result = zxingcpp.read_barcode(image)
    if not result or result.text != PUBLIC_HOME:
        raise ValueError(f"{path.name} ({rendition}): QR-Code verweist nicht auf die Startseite.")


def main():
    for original in sorted(ORIGINALS.glob("*.webp")):
        derivatives = list(ASSETS.glob(f"*/{original.name}"))
        if len(derivatives) != 1:
            raise ValueError(f"{original.name}: genau eine veröffentlichte Großfassung erwartet.")
        path = derivatives[0]
        thumbnail = path.with_name(path.stem + "-klein.webp")
        with Image.open(thumbnail) as preview:
            check_qr(preview, path, "Vorschaudatei")
        with Image.open(original) as source, Image.open(path) as image:
            if source.width != image.width or source.height >= image.height:
                raise ValueError(f"{path.name}: Abmessungen von Motiv und Signaturstreifen prüfen.")
            check_qr(image, path, "Großfassung")
            mobile = image.copy()
            mobile.thumbnail((370, 600), Image.Resampling.LANCZOS)
            check_qr(mobile, path, "schmale Bildansicht")
        print(f"{path.name}: QR-Code in Großfassung, Vorschau und schmaler Ansicht verifiziert.")


if __name__ == "__main__":
    main()
