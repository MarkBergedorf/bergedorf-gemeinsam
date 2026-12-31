"""Check the embedded platform QR on all editorial illustration derivatives."""
from pathlib import Path
from zipfile import ZipFile

from PIL import Image
import zxingcpp


PUBLIC_HOME = "https://markbergedorf.github.io/bergedorf-gemeinsam/"
FRONTEND = Path(__file__).resolve().parents[1]
ASSETS = FRONTEND / "public" / "assets"
ORIGINALS = FRONTEND / "illustration-originals.zip"


def check_qr(image, path, rendition):
    result = zxingcpp.read_barcode(image)
    if not result or result.text != PUBLIC_HOME:
        raise ValueError(f"{path.name} ({rendition}): QR-Code verweist nicht auf die Startseite.")


def main():
    with ZipFile(ORIGINALS) as archive:
        originals = [name for name in archive.namelist() if name.endswith(".webp")]
        if not originals:
            raise ValueError("Keine archivierten Illustrationen.")
        for original in sorted(originals):
            derivatives = list(ASSETS.glob(f"*/{original}"))
            if len(derivatives) != 1:
                raise ValueError(f"{original}: genau eine veröffentlichte Großfassung erwartet.")
            path = derivatives[0]
            if not path.with_name(path.stem + "-klein.webp").is_file():
                raise ValueError(f"{path.name}: Vorschau fehlt.")
            with archive.open(original) as member, Image.open(member) as source, Image.open(path) as image:
                if source.size != image.size:
                    raise ValueError(f"{path.name}: Die Bildfläche muss exakt dem Original entsprechen.")
                # Inspect the small embedded QR in isolation without changing the published image.
                width, height = image.size
                edge = round(width * 168 / 1700)
                detail = image.crop((width - edge, height - edge, width, height))
                detail = detail.resize((168, 168), Image.Resampling.NEAREST)
                check_qr(detail, path, "eingebettete Bildecke")
            print(f"{path.name}: eingebetteter QR-Code in der Bilddatei verifiziert.")


if __name__ == "__main__":
    main()
