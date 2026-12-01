"""Membuat Bahan_Presentasi_Flowchart_UseCase_ERD.docx (naskah baca untuk slide 8-10).
Jalankan dari root project:  python docs/buat_naskah.py
"""
from pathlib import Path

from docx import Document
from docx.enum.text import WD_BREAK
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

OUT = Path(__file__).resolve().parent.parent / "Bahan_Presentasi_Flowchart_UseCase_ERD.docx"
FONT = "Calibri"
BIRU = RGBColor(0x0A, 0x3A, 0xA8)
ABU = RGBColor(0x59, 0x59, 0x59)

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
for s in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
    setattr(sec, s, Cm(2.2))
st = doc.styles["Normal"]
st.font.name, st.font.size = FONT, Pt(15)
st.element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:eastAsia"), FONT)
st.paragraph_format.line_spacing = 1.35
st.paragraph_format.space_after = Pt(8)


def p(text="", size=None, bold=False, color=None, italic=False, after=None):
    par = doc.add_paragraph()
    r = par.add_run(text)
    r.bold, r.italic = bold, italic
    if size:
        r.font.size = Pt(size)
    if color is not None:
        r.font.color.rgb = color
    if after is not None:
        par.paragraph_format.space_after = Pt(after)
    return par


def judul(slide, nama):
    p(f"SLIDE {slide}", size=12, bold=True, color=ABU, after=0)
    p(nama, size=26, bold=True, color=BIRU, after=4)
    garis = doc.add_paragraph()
    pbdr = OxmlElement("w:pBdr")
    b = OxmlElement("w:bottom")
    for k, v in (("val", "single"), ("sz", "12"), ("space", "1"), ("color", "F2A83B")):
        b.set(qn(f"w:{k}"), v)
    pbdr.append(b)
    garis._p.get_or_add_pPr().append(pbdr)
    garis.paragraph_format.space_after = Pt(10)


def sub(t):
    par = p(t, size=14, bold=True, color=BIRU, after=3)
    par.paragraph_format.space_before = Pt(10)
    par.paragraph_format.keep_with_next = True


def poin(t):
    par = doc.add_paragraph(style="List Bullet")
    par.add_run(t)
    par.paragraph_format.space_after = Pt(5)


def kunci(t):
    par = p("Poin kunci: " + t, size=14, bold=True, after=6)
    par.paragraph_format.space_before = Pt(8)


def halaman():
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


# ---------------------------------------------------------------- sampul singkat
p("BAHAN PRESENTASI", size=12, bold=True, color=ABU, after=0)
p("Flowchart, Use Case, dan ERD", size=28, bold=True, color=BIRU, after=4)
p("SI LAIKA · BPS Kabupaten Konawe", size=14, color=ABU, after=14)
p("Cara pakai: baca per bagian sesuai slide. Kalimat dibuat pendek agar enak diucapkan. "
  "Cukup 1 sampai 1,5 menit per slide.", size=14, italic=True, color=ABU)
sub("Gambaran urutan")
poin("Slide 8 – Flowchart: bagaimana aplikasi dipakai dan bagaimana data diambil.")
poin("Slide 9 – Use Case: apa saja yang bisa dilakukan pengguna.")
poin("Slide 10 – ERD: bagaimana data disusun.")
sub("Satu kalimat penghubung ketiganya")
p("“Flowchart menjawab alurnya, use case menjawab fungsinya, dan ERD menjawab data apa yang dibutuhkan.”", italic=True)
halaman()

# ---------------------------------------------------------------- FLOWCHART
judul("8", "FLOWCHART")
sub("Pembuka")
p("“Kami menyusun dua flowchart: alur penggunaan aplikasi dan alur pengambilan data.”")
sub("Alur penggunaan aplikasi (baris atas)")
p("“Pengguna membuka aplikasi. Aplikasi memuat data. Kalau gagal, muncul pesan dan tombol Muat ulang. "
  "Kalau berhasil, tampil Beranda berisi ringkasan dan menu. Dari sana pengguna memilih fitur yang dibutuhkan, "
  "misalnya indikator, publikasi, atau tabel, lalu data ditampilkan. Di indikator, pengguna juga bisa menyimpan "
  "bookmark.”")
sub("Alur pengambilan data (baris bawah)")
p("“Saat pengguna memilih fitur, aplikasi mengirim permintaan data ke proxy. Proxy menambahkan API key dan kode "
  "domain Konawe, lalu meneruskannya ke WebAPI BPS. Data yang diterima berupa JSON, diolah sesuai model aplikasi, "
  "lalu ditampilkan di layar.”")
kunci("API key BPS disimpan di proxy, tidak ada di aplikasi, jadi data aman dan tetap bersumber dari BPS.")
sub("Penghubung")
p("“Setelah alurnya jelas, kita lihat apa saja yang bisa dilakukan pengguna, yaitu use case.”", italic=True)
halaman()

# ---------------------------------------------------------------- USE CASE
judul("9", "USE CASE")
sub("Pembuka")
p("“Use case menunjukkan fungsi aplikasi dari sudut pandang pengguna. Ada 2 aktor dan 16 use case.”")
sub("Aktor")
poin("Pengguna Umum – masyarakat, pelajar, peneliti, atau instansi. Tidak perlu login.")
poin("WebAPI BPS – sistem eksternal milik BPS yang menyediakan data.")
sub("Empat kelompok use case")
poin("Beranda dan Pencarian: lihat beranda dan cari data.")
poin("Data Statistik: indikator strategis, simpan bookmark, grafik tren dan definisi, publikasi, tabel, infografis.")
poin("Berita dan Jadwal: BRS, berita, jadwal rilis, notifikasi.")
poin("Layanan dan Kontak: konsultasi, Syantik, informasi layanan, kontak dan media sosial BPS.")
kunci("Admin BPS Konawe sengaja tidak digambar, karena aplikasi tidak mengelola data. Data dikelola BPS di sistemnya sendiri.")
sub("Jika ditanya “mana yang belum final?”")
p("“Notifikasi masih contoh, unduh PDF menyusul, dan layanan (konsultasi, Syantik, informasi) menunggu konfirmasi BPS.”", size=14)
sub("Penghubung")
p("“Lalu data apa yang dibutuhkan? Jawabannya ada di ERD.”", italic=True)
halaman()

# ---------------------------------------------------------------- ERD
judul("10", "ENTITY RELATIONSHIP DIAGRAM (ERD)")
sub("Pembuka")
p("“ERD menggambarkan struktur data aplikasi. Ada 12 entitas: 6 saling berelasi dan 6 berdiri sendiri.”")
sub("Entitas yang berelasi")
poin("Satu kategori indikator punya banyak indikator.")
poin("Satu indikator punya banyak nilai per periode. Dari sinilah grafik tren dibuat, dan nilai terbaru diambil dari periode terakhir.")
poin("Satu kategori tabel punya banyak subjek tabel.")
poin("Bookmark menyimpan indikator favorit di perangkat pengguna, karena aplikasi tidak memakai akun.")
sub("Entitas mandiri")
p("“Publikasi, infografis, BRS, berita, jadwal rilis, dan kontak. Masing-masing berdiri sendiri karena tidak "
  "saling bergantung.”")
kunci("ERD ini adalah wadah data. Pada bulan kedua, wadah ini diisi data resmi dari WebAPI BPS.")
sub("Penghubung ke slide berikutnya")
p("“Setelah rancangan sistemnya lengkap, kami tunjukkan tampilan aplikasinya.”", italic=True)
halaman()

# ---------------------------------------------------------------- tanya jawab
p("CADANGAN", size=12, bold=True, color=ABU, after=0)
p("Kemungkinan pertanyaan", size=26, bold=True, color=BIRU, after=10)
qa = [
    ("Mengapa tanpa login?",
     "Data statistik bersifat publik, jadi siapa saja bisa mengakses. Bookmark cukup disimpan di perangkat."),
    ("Mengapa perlu proxy, tidak langsung ke WebAPI BPS?",
     "Supaya API key tidak tertanam di aplikasi. Kalau tertanam, kunci bisa dibaca dan disalahgunakan."),
    ("Mengapa datanya masih contoh?",
     "Sambungan ke WebAPI BPS menunggu perizinan dari BPS pusat. Kerangkanya sudah siap, jadi bulan kedua "
     "tinggal mengganti data contoh dengan data resmi tanpa mengubah tampilan."),
]
for q, a in qa:
    p("T: " + q, bold=True, color=BIRU, after=2)
    p("J: " + a, after=12)

doc.core_properties.title = "Bahan Presentasi - Flowchart, Use Case, ERD"
doc.core_properties.author = ""
doc.save(OUT)
print("tersimpan:", OUT)
