"""Menempel screenshot layar SI LAIKA (docs/ppt/layar/*.png, 1170x2532) ke dalam bingkai iPhone.
Hasil: docs/ppt/iphone/<nama>.png (latar transparan + bayangan lembut).
Jalankan:  python docs/ppt/bingkai_iphone.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont

BASE = Path(__file__).resolve().parent
SRC, OUT = BASE / "layar", BASE / "iphone"
OUT.mkdir(exist_ok=True)

SW, SH = 1170, 2532          # layar
BZ = 40                      # tebal bingkai
PAD = 90                     # ruang bayangan
R_SCREEN, R_OUT = 165, 205
S = 2                        # supersampling


def font(size, bold=True):
    for f in ("segoeuib.ttf" if bold else "segoeui.ttf", "arialbd.ttf"):
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default()


def bingkai(nama):
    raw = Image.open(SRC / f"{nama}.png").convert("RGBA")  # 1170 x 2382 (viewport 390x794)
    inset = SH - raw.height                                  # ruang status bar iPhone (area aman atas)
    strip = raw.crop((0, 0, SW, 1)).resize((SW, inset), Image.NEAREST)
    penuh = Image.new("RGBA", (SW, SH))
    penuh.paste(strip, (0, 0))
    penuh.paste(raw, (0, inset))
    layar = penuh.resize((SW * S, SH * S), Image.LANCZOS)
    W, H = (SW + 2 * BZ + 2 * PAD) * S, (SH + 2 * BZ + 2 * PAD) * S
    kanvas = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ox, oy = PAD * S, PAD * S
    ow, oh = (SW + 2 * BZ) * S, (SH + 2 * BZ) * S

    # bayangan
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle((ox, oy + 40 * S, ox + ow, oy + oh + 40 * S), R_OUT * S, fill=(8, 30, 56, 120))
    kanvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(38 * S)))

    d = ImageDraw.Draw(kanvas)
    # tombol samping
    tombol = (28, 40, 54, 255)
    for y0, y1 in ((520, 640), (700, 920), (960, 1180)):
        d.rounded_rectangle((ox - 9 * S, oy + y0 * S, ox + 4 * S, oy + y1 * S), 6 * S, fill=tombol)
    d.rounded_rectangle((ox + ow - 4 * S, oy + 800 * S, ox + ow + 9 * S, oy + 1150 * S), 6 * S, fill=tombol)
    # badan (logam gelap) + garis tepi
    d.rounded_rectangle((ox, oy, ox + ow, oy + oh), R_OUT * S, fill=(176, 188, 202, 255))
    d.rounded_rectangle((ox + 5 * S, oy + 5 * S, ox + ow - 5 * S, oy + oh - 5 * S), (R_OUT - 5) * S, fill=(20, 28, 38, 255))

    # layar bersudut membulat
    mask = Image.new("L", (SW * S, SH * S), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, SW * S, SH * S), R_SCREEN * S, fill=255)
    kanvas.paste(layar, (ox + BZ * S, oy + BZ * S), mask)

    d = ImageDraw.Draw(kanvas)
    sx, sy = ox + BZ * S, oy + BZ * S
    # status bar putih
    putih = (255, 255, 255, 255)
    d.text((sx + 112 * S, sy + 42 * S), "9:41", font=font(50 * S), fill=putih)
    # sinyal
    bx = sx + SW * S - 330 * S
    for i, h in enumerate((18, 28, 38, 48)):
        d.rounded_rectangle((bx + i * 17 * S, sy + (92 - h) * S, bx + (i * 17 + 11) * S, sy + 92 * S), 3 * S, fill=putih)
    # wifi
    wx, wy = sx + SW * S - 232 * S, sy + 92 * S
    for r in (44, 29, 14):
        d.arc((wx - r * S, wy - r * S, wx + r * S, wy + r * S), 225, 315, fill=putih, width=7 * S)
    d.ellipse((wx - 6 * S, wy - 10 * S, wx + 6 * S, wy + 2 * S), fill=putih)
    # baterai
    bt = sx + SW * S - 168 * S
    d.rounded_rectangle((bt, sy + 52 * S, bt + 78 * S, sy + 94 * S), 12 * S, outline=(255, 255, 255, 170), width=4 * S)
    d.rounded_rectangle((bt + 8 * S, sy + 60 * S, bt + 66 * S, sy + 86 * S), 7 * S, fill=putih)
    d.rounded_rectangle((bt + 82 * S, sy + 64 * S, bt + 88 * S, sy + 82 * S), 3 * S, fill=(255, 255, 255, 170))
    # dynamic island
    cx = sx + SW * S // 2
    d.rounded_rectangle((cx - 190 * S, sy + 34 * S, cx + 190 * S, sy + 34 * S + 112 * S), 56 * S, fill=(0, 0, 0, 255))
    d.ellipse((cx + 118 * S, sy + 66 * S, cx + 162 * S, sy + 110 * S), fill=(14, 20, 34, 255))
    # home indicator
    d.rounded_rectangle((cx - 220 * S, sy + (SH - 34) * S, cx + 220 * S, sy + (SH - 18) * S), 8 * S, fill=(15, 30, 50, 235))

    out = kanvas.resize((W // S, H // S), Image.LANCZOS)
    out.save(OUT / f"{nama}.png")
    return out.size


if __name__ == "__main__":
    for f in sorted(SRC.glob("*.png")):
        print(f.stem, bingkai(f.stem))
