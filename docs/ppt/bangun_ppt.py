"""Membangun SI_LAIKA_Presentasi.pptx versi baru dari SI_LAIKA_Presentasi_sebelum_update.pptx.

Perubahan: layar UI asli berbingkai iPhone, 2 slide "Tampilan Aplikasi", progres bulan 1 memuat UI,
rencana bulan 2 = integrasi WebAPI BPS (domain Kab. Konawe). Palet/font tema tidak diubah.
Jalankan dari root project:  python docs/ppt/bangun_ppt.py
"""
import copy
from pathlib import Path

from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu, Pt

ROOT = Path(__file__).resolve().parent.parent.parent
SRC = ROOT / "SI_LAIKA_Presentasi_sebelum_update.pptx"
OUT = ROOT / "SI_LAIKA_Presentasi.pptx"
IPH = ROOT / "docs" / "ppt" / "iphone"
RASIO = 1430 / 2792  # lebar/tinggi gambar bingkai

# palet tema
DK1, DK2 = RGBColor(0x00, 0x16, 0x4F), RGBColor(0x04, 0x24, 0x7A)
AC1, AC2, AC3 = RGBColor(0x1E, 0x5B, 0xD6), RGBColor(0x0A, 0x3A, 0xA8), RGBColor(0x37, 0x8A, 0xDD)
AC4, AC5, OR = RGBColor(0x85, 0xB7, 0xEB), RGBColor(0xB5, 0xD4, 0xF4), RGBColor(0xF2, 0xA8, 0x3B)
LT2, WHITE = RGBColor(0xE6, 0xF1, 0xFB), RGBColor(0xFF, 0xFF, 0xFF)

prs = Presentation(SRC)
S = {i: prs.slides[i - 1] for i in range(1, 14)}  # acuan ke slide asli (sebelum penyisipan)


# ------------------------------------------------------------------ pembantu
def shp(slide, name):
    for s in slide.shapes:
        if s.name == name:
            return s
    raise KeyError(name)


def set_text(shape, text):
    """Ganti teks, pertahankan format run pertama."""
    p0 = shape.text_frame.paragraphs[0]
    for p in shape.text_frame.paragraphs[1:]:
        p._p.getparent().remove(p._p)
    r0 = p0.runs[0]
    for r in p0.runs[1:]:
        r._r.getparent().remove(r._r)
    r0.text = text


def hapus(shape):
    shape._element.getparent().remove(shape._element)


def teks(slide, x, y, w, h, text, size=14, bold=False, color=WHITE, font="Calibri",
         align=PP_ALIGN.LEFT, anchor=MSO_ANCHOR.TOP, name=None):
    tb = slide.shapes.add_textbox(Emu(x), Emu(y), Emu(w), Emu(h))
    if name:
        tb.name = name
    tf = tb.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    lines = text if isinstance(text, list) else [text]
    for i, line in enumerate(lines):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = align
        r = p.add_run()
        r.text = line
        r.font.size, r.font.bold, r.font.name = Pt(size), bold, font
        r.font.color.rgb = color
    return tb


def kotak(slide, x, y, w, h, fill, bentuk=MSO_SHAPE.ROUNDED_RECTANGLE, adj=0.12, garis=None, name=None):
    s = slide.shapes.add_shape(bentuk, Emu(x), Emu(y), Emu(w), Emu(h))
    if name:
        s.name = name
    if bentuk == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = adj
    s.fill.solid()
    s.fill.fore_color.rgb = fill
    if garis:
        s.line.color.rgb = garis
        s.line.width = Pt(1)
    else:
        s.line.fill.background()
    s.shadow.inherit = False
    return s


def ponsel(slide, nama, x, y, tinggi, name=None):
    """Tempel gambar iPhone; (x, y) = pojok kiri-atas kotak gambar. Kembalikan lebar."""
    w = int(tinggi * RASIO)
    pic = slide.shapes.add_picture(str(IPH / f"{nama}.png"), Emu(x), Emu(y), Emu(w), Emu(tinggi))
    pic.name = name or f"Layar iPhone {nama}"
    return w


def catatan(slide, text):
    ns = slide.notes_slide
    if ns.notes_text_frame is None:  # slide baru: salin kotak catatan dari slide yang sudah punya
        acuan = next(ph for ph in prs.slides[0].notes_slide.placeholders if ph.placeholder_format.type == 2)
        ns.shapes._spTree.append(copy.deepcopy(acuan._element))
    ns.notes_text_frame.text = text


# ------------------------------------------------------------------ slide 1 (cover)
s = S[1]
hapus(shp(s, "Mockup aplikasi"))
ponsel(s, "beranda", 6_520_000, 2_130_000, 4_650_000, "Layar iPhone beranda")
catatan(
    s,
    "Pembukaan: perkenalkan tim dan judul presentasi. SI LAIKA adalah singkatan dari Sistem Informasi dan "
    "Layanan Statistik Konawe Terintegrasi, dirancang selama program Maganghub di BPS Kabupaten Konawe. "
    "Presentasi ini melaporkan progres bulan pertama: analisis, perancangan sistem, dan antarmuka (UI) yang "
    "sudah jadi, lalu rencana bulan kedua yaitu integrasi WebAPI BPS. Gambar di kanan adalah tampilan asli aplikasi.",
)

# ------------------------------------------------------------------ slide 3 (agenda) -> 6 butir
s = S[3]
butir = [
    ("Pendahuluan", "Latar belakang, tujuan, dan ruang lingkup"),
    ("Gambaran Umum Aplikasi", "Identitas dan fitur utama SI LAIKA"),
    ("Perancangan Sistem", "Flowchart, use case, dan ERD"),
    ("Tampilan Aplikasi", "Demo antarmuka SI LAIKA (UI)"),
    ("Progres dan Rencana", "Progres bulan 1 dan rencana bulan 2"),
    ("Penutup", "Terima kasih dan sesi masukan"),
]
JARAK, AWAL = 960_000, 500_000
for i, (judul, uraian) in enumerate(butir):
    n = f"{i + 1:02d}"
    # pakai shape item 01..05 asli; item ke-6 menyalin item 05
    if i < 5:
        no, bt, ur = shp(s, f"Nomor {n}"), shp(s, f"Butir {n}"), shp(s, f"Uraian {n}")
    else:
        no, bt, ur = (shp(s, "Nomor 05"), shp(s, "Butir 05"), shp(s, "Uraian 05"))
        new = []
        for src in (no, bt, ur):
            el = copy.deepcopy(src._element)
            src._element.addnext(el)
            new.append(el)
        sh_list = {sh._element: sh for sh in s.shapes}
        no, bt, ur = [sh_list[e] for e in new]
        for sh, nm in zip((no, bt, ur), (f"Nomor {n}", f"Butir {n}", f"Uraian {n}")):
            sh.name = nm
    set_text(no, n)
    set_text(bt, judul)
    set_text(ur, uraian)
    no.top = Emu(AWAL + i * JARAK)
    bt.top = Emu(AWAL + i * JARAK + 18_288)
    ur.top = Emu(AWAL + i * JARAK + 411_480)
catatan(s, "Gambaran alur presentasi: enam bagian, mulai dari pendahuluan, rancangan sistem, demo tampilan aplikasi, sampai penutup.")

# ------------------------------------------------------------------ slide 5 (tujuan & ruang lingkup)
s = S[5]
set_text(shp(s, "Isi tujuan 1"), "Merancang dan membangun aplikasi SI LAIKA agar masyarakat mudah mengakses data statistik Kabupaten Konawe dari sumber resmi BPS.")
set_text(shp(s, "Isi tujuan 2"), "Menyampaikan gambaran umum, rancangan sistem, dan tampilan antarmuka SI LAIKA, meliputi alur proses, kebutuhan pengguna, dan struktur data.")
# susun ulang daftar lingkup: 5 butir
awal, langkah = 3_090_000, 385_000
daftar = ["Gambaran aplikasi SI LAIKA", "Flowchart", "Use case", "Entity Relationship Diagram (ERD)", "Antarmuka pengguna (UI)"]
c4, l4 = shp(s, "Centang 4"), shp(s, "Lingkup 4")
c5, l5 = copy.deepcopy(c4._element), copy.deepcopy(l4._element)
l4._element.addnext(c5)
c5.addnext(l5)
sh_map = {sh._element: sh for sh in s.shapes}
c5s, l5s = sh_map[c5], sh_map[l5]
c5s.name, l5s.name = "Centang 5", "Lingkup 5"
for i, teks_l in enumerate(daftar):
    c = shp(s, f"Centang {i + 1}")
    l = shp(s, f"Lingkup {i + 1}")
    c.top = Emu(awal + i * langkah + 36_000)
    l.top = Emu(awal + i * langkah)
    set_text(l, teks_l)
shp(s, "Label lingkup 2").top = Emu(5_060_000)
set_text(shp(s, "Label lingkup 2"), "TAHAP BERIKUTNYA (BULAN KEDUA)")
shp(s, "Chip UI").top = Emu(5_390_000)
shp(s, "Ikon panah").top = Emu(5_390_000 + 109_728)
lu = shp(s, "Lingkup UI")
lu.top = Emu(5_390_000)
set_text(lu, "Integrasi WebAPI BPS (domain Kab. Konawe)")
catatan(
    s,
    "Tujuan ada dua: merancang dan membangun aplikasi, serta menyampaikan rancangan dan tampilannya. Ruang lingkup "
    "laporan bulan pertama mencakup gambaran aplikasi, flowchart, use case, ERD, dan antarmuka (UI) yang sudah jadi "
    "dengan data contoh. Tahap berikutnya (bulan kedua) adalah menghubungkan aplikasi ke WebAPI BPS domain Kabupaten Konawe.",
)

# ------------------------------------------------------------------ slide 6 (identitas)
s = S[6]
hapus(shp(s, "Mockup aplikasi"))
tinggi = 4_700_000
lebar = int(tinggi * RASIO)
ponsel(s, "beranda", 7_955_280 + (3_566_160 - lebar) // 2, 1_325_880 + (4_754_880 - tinggi) // 2, tinggi, "Layar iPhone beranda")
set_text(shp(s, "Keterangan gambar"), "Tampilan asli aplikasi (data contoh)")
set_text(shp(s, "Keterangan 3"), "Aplikasi mobile (tampilan iOS)")
catatan(
    s,
    "Identitas aplikasi: nama, platform mobile Android dan iOS, sumber data dari WebAPI BPS domain Kabupaten Konawe, dan "
    "pengguna sasaran. Gambar di kanan adalah tampilan asli aplikasi yang sudah dibangun, masih memakai data contoh "
    "(bukan data resmi) sampai WebAPI BPS terhubung pada bulan kedua.",
)

# ------------------------------------------------------------------ slide 11 (progres bulan pertama)
s = S[11]
for k, (angka, label) in enumerate([("9", "Fitur utama aplikasi"), ("16", "Use case dengan 2 aktor"),
                                    ("12", "Entitas pada ERD"), ("13", "Layar UI (5 tab + 8 halaman)")], 1):
    set_text(shp(s, f"Angka {k}"), angka)
    set_text(shp(s, f"Label angka {k}"), label)
tbl_shape = shp(s, "Tabel kegiatan bulan pertama")
tbl = tbl_shape.table
trs = tbl._tbl.tr_lst
baru = copy.deepcopy(trs[2])  # baris genap (berwarna) disalin sebagai baris ke-4
trs[3].addnext(baru)
baris = [
    ("1", "Analisis kebutuhan dan identifikasi fitur", "Gambaran aplikasi dan 9 fitur utama", "Selesai"),
    ("2", "Perancangan alur sistem", "Flowchart alur penggunaan dan alur pengambilan data", "Selesai"),
    ("3", "Pemodelan sistem", "16 use case dengan 2 aktor dan ERD dengan 12 entitas", "Selesai"),
    ("4", "Perancangan dan pembangunan UI", "Aplikasi mobile dengan 13 layar, data contoh, siap didemokan", "Selesai"),
]
for r_i, vals in enumerate(baris, 1):
    for c_i, v in enumerate(vals):
        cell = tbl.cell(r_i, c_i)
        run = cell.text_frame.paragraphs[0].runs[0]
        run.text = v
for r in list(tbl.rows)[1:]:
    r.height = Emu(560_000)
tbl_shape.height = Emu(457_200 + 4 * 560_000)
catatan(
    s,
    "Empat kegiatan bulan pertama: analisis kebutuhan dan identifikasi fitur, perancangan alur sistem (flowchart), "
    "pemodelan sistem (use case dan ERD), serta perancangan dan pembangunan antarmuka (UI). Aplikasi sudah memiliki "
    "13 layar (5 tab utama dan 8 halaman) dengan data contoh, dan siap didemokan.",
)

# ------------------------------------------------------------------ slide 12 (rencana bulan kedua)
s = S[12]
set_text(shp(s, "Subjudul"), "Fokus utama: menghubungkan SI LAIKA ke data resmi BPS")
# tukar ikon kartu 1 (palet) dengan kartu 3 (layer) agar sesuai isi
i1, i3 = shp(s, "Ikon rencana 1"), shp(s, "Ikon rencana 3")
e1, e3 = i1._element.blipFill.blip, i3._element.blipFill.blip
rid = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed"
a, b = e1.get(rid), e3.get(rid)
e1.set(rid, b)
e3.set(rid, a)
set_text(shp(s, "Judul rencana 1"), "Integrasi WebAPI BPS")
set_text(shp(s, "Uraian rencana 1"), "Menghubungkan SI LAIKA ke WebAPI BPS pusat dengan domain Kab. Konawe lewat proxy yang menyimpan API key, lalu memetakan respons ke tampilan yang sudah jadi.")
set_text(shp(s, "Judul rencana 2"), "Pengujian dan Validasi Data")
set_text(shp(s, "Uraian rencana 2"), "Mencocokkan data yang tampil dengan publikasi resmi BPS Konawe, serta menguji koneksi dan penanganan galat sebelum aplikasi dipakai.")
set_text(shp(s, "Judul rencana 3"), "Penyempurnaan Fitur")
set_text(shp(s, "Uraian rencana 3"), "Melengkapi unduh PDF publikasi, menghubungkan notifikasi, dan menindaklanjuti konfirmasi layanan (konsultasi, Syantik, PPID).")
# soroti kartu 1 sebagai fokus utama
kartu1 = shp(s, "Kartu rencana 1")
kartu1.fill.solid()
kartu1.fill.fore_color.rgb = DK2
kartu1.line.color.rgb = AC3
for nm, col in (("Judul rencana 1", WHITE), ("Uraian rencana 1", LT2)):
    for r in shp(s, nm).text_frame.paragraphs[0].runs:
        r.font.color.rgb = col
for r in shp(s, "Nomor rencana 1").text_frame.paragraphs[0].runs:
    r.font.color.rgb = AC4
lingk = shp(s, "Lingkaran rencana 1")
lingk.fill.solid()
lingk.fill.fore_color.rgb = AC1
# lencana "FOKUS UTAMA"
lb = kotak(s, 960_120, 1_737_360 - 150_000, 1_350_000, 300_000, OR, adj=0.5, name="Lencana fokus utama")
tf = lb.text_frame
tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
tf.vertical_anchor = MSO_ANCHOR.MIDDLE
p = tf.paragraphs[0]
p.alignment = PP_ALIGN.CENTER
r = p.add_run()
r.text = "FOKUS UTAMA"
r.font.size, r.font.bold, r.font.name, r.font.color.rgb = Pt(12), True, "Arial", DK1
catatan(
    s,
    "Rencana bulan kedua: (1) fokus utama, yaitu mengimplementasikan WebAPI BPS dari BPS pusat dengan domain Kabupaten "
    "Konawe. Kerangka koneksinya sudah disiapkan di aplikasi; API key disimpan di proxy, bukan di aplikasi. Data contoh "
    "diganti data resmi tanpa mengubah tampilan. (2) pengujian dan validasi data terhadap publikasi resmi. (3) "
    "penyempurnaan fitur: unduh PDF, notifikasi, dan konfirmasi layanan. Pelaksanaan bergantung pada izin dan API key dari BPS pusat.",
)

# ------------------------------------------------------------------ slide 13 (penutup)
s = S[13]
hapus(shp(s, "Mockup aplikasi"))
ponsel(s, "indikator", 6_520_000, 2_130_000, 4_650_000, "Layar iPhone indikator")

# ------------------------------------------------------------------ slide baru: Tampilan Aplikasi (2 slide)
layout_dark = [l for l in prs.slide_layouts if l.name == "DARK"][0]
nomor_el = [sh for sh in S[11].shapes if sh.name.startswith("Slide Number")][0]._element


def slide_ui(judul, sub, tiga, catat):
    ns = prs.slides.add_slide(layout_dark)
    ju = ns.placeholders[100]
    ju.text_frame.text = judul
    ju.left, ju.top, ju.width, ju.height = Emu(685_800), Emu(411_480), Emu(8_500_000), Emu(822_960)
    ju.text_frame.margin_left = 0
    # subjudul
    teks(ns, 685_800, 1_051_560, 8_500_000, 365_760, sub, size=18, color=AC5, name="Subjudul")
    # lencana data contoh
    lb = kotak(ns, 9_650_000, 560_000, 1_826_000, 340_000, OR, adj=0.5, name="Lencana data contoh")
    tf = lb.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = "DATA CONTOH"
    r.font.size, r.font.bold, r.font.name, r.font.color.rgb = Pt(12), True, "Arial", DK1
    tinggi = 4_300_000
    lebar = int(tinggi * RASIO)
    kolom = 3_700_000
    x0 = (12_192_000 - 3 * kolom) // 2
    for k, (nama, no, judul_k, ket) in enumerate(tiga):
        xk = x0 + k * kolom
        c = PP_ALIGN.CENTER
        teks(ns, xk + 100_000, 1_560_000, kolom - 200_000, 240_000, no, size=13, bold=True, color=OR, font="Arial", align=c, name=f"No layar {k + 1}")
        teks(ns, xk + 100_000, 1_810_000, kolom - 200_000, 330_000, judul_k, size=20, bold=True, color=WHITE, font="Arial", align=c, name=f"Judul layar {k + 1}")
        teks(ns, xk + 250_000, 2_170_000, kolom - 500_000, 450_000, ket, size=13, color=AC5, align=c, name=f"Uraian layar {k + 1}")
        ponsel(ns, nama, xk + (kolom - lebar) // 2, 2_560_000, tinggi, f"Layar iPhone {nama}")
    el = copy.deepcopy(nomor_el)
    el.nvSpPr.cNvPr.set("id", str(max(int(x.shape_id) for x in ns.shapes) + 1))
    ns.shapes._spTree.append(el)
    catatan(ns, catat)
    return ns


ui1 = slide_ui(
    "TAMPILAN APLIKASI",
    "Beranda, indikator strategis, dan detail dengan grafik tren",
    [
        ("beranda", "01", "Beranda", "Ringkasan indikator, pencarian, dan pintasan menu."),
        ("indikator", "02", "Indikator Strategis", "Daftar indikator dengan nilai terbaru dan bookmark."),
        ("detail", "03", "Detail Indikator", "Nilai terbaru, grafik tren per tahun, dan definisi."),
    ],
    "Bagian demo 1. Tunjukkan Beranda (ringkasan indikator, pencarian, menu), lalu Indikator Strategis (daftar, tab Semua/Tersimpan, "
    "bookmark), lalu Detail Indikator (nilai terbaru, grafik tren 2019-2024, definisi). Sampaikan bahwa data yang tampil masih data "
    "contoh dan akan diganti data resmi dari WebAPI BPS pada bulan kedua.",
)
ui2 = slide_ui(
    "TAMPILAN APLIKASI",
    "Publikasi, tabel statistik, dan menu layanan",
    [
        ("publikasi", "04", "Publikasi", "Terbitan resmi BPS Konawe beserta tanggal rilis."),
        ("tabel", "05", "Tabel Statistik", "Tabel dikelompokkan per kategori dan subjek."),
        ("lainnya", "06", "Menu Lainnya", "Infografis, BRS, berita, jadwal rilis, dan layanan."),
    ],
    "Bagian demo 2. Tunjukkan Publikasi (daftar terbitan, unduh PDF menyusul), Tabel Statistik (kategori dan subjek), dan "
    "Menu Lainnya (infografis, BRS, berita, jadwal rilis, notifikasi, layanan dan kontak).",
)

# pindahkan 2 slide baru ke setelah slide 10 (ERD)
daftar_id = prs.slides._sldIdLst
ids = list(daftar_id)
baru_ids = ids[-2:]
for el in baru_ids:
    daftar_id.remove(el)
sisip = list(daftar_id)[9]
for el in reversed(baru_ids):
    sisip.addnext(el)

prs.save(OUT)
print("tersimpan:", OUT)
