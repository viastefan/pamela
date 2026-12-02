"""Erzeugt aus Pamelas Praxisfotos die Web-Bilder (480/960/1440 px, WebP + JPG).
Aufruf: python3 scripts/raum.py <Quelle> <Name> [--korrigieren]
--korrigieren nimmt den Orange-Stich aus Handyfotos (Weißabgleich zu 55 %, Sättigung 82 %)."""
import sys
import numpy as np
from PIL import Image, ImageEnhance, ImageOps

src, name = sys.argv[1], sys.argv[2]
im = ImageOps.exif_transpose(Image.open(src)).convert("RGB")
if "--korrigieren" in sys.argv:
    a = np.asarray(im).astype(np.float32)
    m = a.reshape(-1, 3).mean(0)
    a = np.clip(a * (1 + 0.55 * (m.mean() / m - 1)), 0, 255)
    im = ImageEnhance.Color(Image.fromarray(a.astype(np.uint8))).enhance(0.82)
for w in (480, 960, 1440):
    h = round(im.height * w / im.width)
    r = im.resize((w, h), Image.LANCZOS)
    r.save(f"public/img/{name}-{w}.webp", quality=80, method=6)
    r.save(f"public/img/{name}-{w}.jpg", quality=82, optimize=True, progressive=True)
print(name, im.size)
