"""Mengambil screenshot layar SI LAIKA (Expo web di localhost:8081) dalam ukuran iPhone 390x844 @3x.
Jalankan dulu `npx expo start --web --port 8081`, lalu:  python docs/ppt/ambil_layar.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(__file__).resolve().parent / "layar"
OUT.mkdir(exist_ok=True)
LAYAR = {
    "beranda": "/",
    "indikator": "/indikator",
    "detail": "/indikator/ipm",
    "publikasi": "/publikasi",
    "tabel": "/tabel",
    "lainnya": "/lainnya",
}
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    ctx = b.new_context(viewport={"width": 390, "height": 794}, device_scale_factor=3, is_mobile=True, has_touch=True)
    page = ctx.new_page()
    for nama, rute in LAYAR.items():
        page.goto("http://localhost:8081" + rute, wait_until="load", timeout=240000)
        page.wait_for_timeout(6500)  # tunggu splash animasi selesai
        page.screenshot(path=str(OUT / f"{nama}.png"))
        print(nama, "ok")
    b.close()
