"""Write a link QR and decode it back. Install segno, Pillow and zxing-cpp locally."""
import argparse
from pathlib import Path
import segno
from PIL import Image
import zxingcpp

def save(value, path, private=False):
    qr = segno.make_qr(value, error='L' if private else 'Q', boost_error=False)
    qr.save(str(path), scale=9 if private else 10, border=5, dark="#132c24" if not private else "#000000", light="#ffffff")
    with Image.open(path) as png:
        codes = zxingcpp.read_barcodes(png)
        if len(codes) != 1 or codes[0].bytes != value.encode("utf8"):
            raise RuntimeError("QR did not round-trip")
        print(f"Decoded {path.name} exactly ({png.width} x {png.height})")

if __name__ == "__main__":
    args=argparse.ArgumentParser()
    args.add_argument("--version",required=True)
    args.add_argument("--private-code",type=Path)
    cfg=args.parse_args()
    base="https://github.com/unkokaeru/kotsukotsu/releases/"
    Path("dist").mkdir(exist_ok=True)
    save(base+"latest/download/kotsukotsu-personal.apk",Path("docs/download.png"))
    save(base+"download/v"+cfg.version+"/kotsukotsu-personal.apk",Path("dist/download-"+cfg.version+".png"))
    if cfg.private_code:
        txt=cfg.private_code.read_text(encoding="utf8").strip()
        if not txt.startswith("K1."):
            raise ValueError("Expected a local plan code")
        save(txt,cfg.private_code.with_suffix(".png"),True)

