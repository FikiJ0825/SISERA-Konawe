"""Membangun 'Laporan Tahap Bulan Pertam LAIKA.docx' (versi akhir) dari awal dengan tata letak bersih.

Teks yang sudah ditulis tim (latar belakang, tujuan, deskripsi aplikasi, identitas) dibaca dari
'Laporan Tahap Bulan Pertam LAIKA_sebelum_update.docx' lalu hanya dirapikan (typo, kepanjangan SI LAIKA,
ruang lingkup). Bagian kosong diisi, ditambah bagian 3.4 Perancangan UI (layar iOS).
Jalankan dari root project:  python docs/buat_laporan.py
Diagram dari docs/diagram/*.png; layar iPhone dari docs/ppt/iphone/*.png (lihat docs/ppt/).
"""
import re
from pathlib import Path

from docx import Document
from docx.enum.section import WD_ORIENT
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_COLOR_INDEX
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

ROOT = Path(__file__).resolve().parent.parent
DIAG = ROOT / "docs" / "diagram"
IPH = ROOT / "docs" / "ppt" / "iphone"
LAMA = ROOT / "Laporan Tahap Bulan Pertam LAIKA_sebelum_update.docx"
OUT = ROOT / "Laporan Tahap Bulan Pertam LAIKA.docx"
FONT = "Times New Roman"
KEPANJANGAN = "Sistem Informasi dan Layanan Statistik Konawe Terintegrasi"

# ---------------------------------------------------------------- teks tim (dibaca dari file lama)
lama = Document(LAMA)
tp = [p.text.strip() for p in lama.paragraphs]


def ambil(awal):
    return next(t for t in tp if t.startswith(awal))


def rapikan(t):
    t = t.replace("berbagai berbagai", "berbagai").replace("kebutuhhan", "kebutuhan")
    t = t.replace("jadwal rilis. Selain", "dan jadwal rilis. Selain")
    t = t.replace("Sistem Informasi Layanan Akses Informasi Konawe", KEPANJANGAN)
    return t


LB1 = rapikan(ambil("Badan Pusat Statistik (BPS) Provinsi Sulawesi Tenggara telah"))
LB2 = rapikan(ambil("Pada tingkat Kabupaten Konawe"))
LB3 = rapikan(ambil("Sebagai upaya untuk mendukung"))
DESKRIPSI = ambil("SI LAIKA merupakan aplikasi yang dirancang").rstrip() + (
    "demikian, SI LAIKA diharapkan menjadi pintu akses data statistik daerah yang praktis dan terpusat bagi masyarakat."
)
# kalimat terakhir di file lama terpotong pada "Dengan"; sambungkan
DESKRIPSI = re.sub(r"Dengan\s*demikian", "Dengan demikian", DESKRIPSI)
if not DESKRIPSI.rstrip().endswith("."):
    DESKRIPSI += "."
if "Dengan demikian" not in DESKRIPSI:
    DESKRIPSI = DESKRIPSI.replace("Dengan", "Dengan demikian,", 1) if DESKRIPSI.endswith("Dengan") else DESKRIPSI

doc = Document()

# ---------------------------------------------------------------- halaman & gaya
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
sec.orientation = WD_ORIENT.PORTRAIT
for side in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
    setattr(sec, side, Cm(3))


def set_font(style, size, bold=None, color=None):
    style.font.name = FONT
    style.font.size = Pt(size)
    if bold is not None:
        style.font.bold = bold
    style.font.color.rgb = color or RGBColor(0, 0, 0)
    rpr = style.element.get_or_add_rPr()
    rfonts = rpr.find(qn("w:rFonts"))
    if rfonts is None:
        rfonts = OxmlElement("w:rFonts")
        rpr.append(rfonts)
    for attr in list(rfonts.attrib):
        if "Theme" in attr:
            del rfonts.attrib[attr]
    for attr in ("w:ascii", "w:hAnsi", "w:eastAsia", "w:cs"):
        rfonts.set(qn(attr), FONT)


normal = doc.styles["Normal"]
set_font(normal, 12)
normal.paragraph_format.line_spacing = 1.5
normal.paragraph_format.space_after = Pt(6)
for name, size in (("Heading 1", 13), ("Heading 2", 12), ("Heading 3", 12)):
    st = doc.styles[name]
    set_font(st, size, bold=True)
    st.font.italic = False
    st.paragraph_format.space_before = Pt(14 if name == "Heading 1" else 10)
    st.paragraph_format.space_after = Pt(6)
    st.paragraph_format.line_spacing = 1.15
    st.paragraph_format.keep_with_next = True

fp = sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
run = fp.add_run()
for tag, txt in (("begin", None), (None, "PAGE"), ("end", None)):
    if tag:
        el = OxmlElement("w:fldChar")
        el.set(qn("w:fldCharType"), tag)
    else:
        el = OxmlElement("w:instrText")
        el.set(qn("xml:space"), "preserve")
        el.text = txt
    run._r.append(el)
run.font.size = Pt(10)


# ---------------------------------------------------------------- pembantu
def shade(cell, hex_fill):
    tcpr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_fill)
    tcpr.append(shd)


def runs(par, text, size=None, bold=False, italic=False):
    """*miring* = cetak miring; [kurung siku] = stabilo kuning (sisa isian yang harus diisi tim)."""
    for part in re.split(r"(\*[^*]+\*|\[[^\]]+\])", text):
        if not part:
            continue
        miring = part.startswith("*") and part.endswith("*")
        isian = part.startswith("[") and part.endswith("]")
        r = par.add_run(part[1:-1] if miring else part)
        r.bold = bold
        r.italic = italic or miring
        if size:
            r.font.size = Pt(size)
        if isian:
            r.font.highlight_color = WD_COLOR_INDEX.YELLOW
    return par


def para(text="", align=None, size=None, bold=False, italic=False, space_after=None, first_indent=False):
    p = doc.add_paragraph()
    runs(p, text, size=size, bold=bold, italic=italic)
    if align is not None:
        p.alignment = align
    if space_after is not None:
        p.paragraph_format.space_after = Pt(space_after)
    if first_indent:
        p.paragraph_format.first_line_indent = Cm(1)
    return p


def isi(text):
    return para(text, align=WD_ALIGN_PARAGRAPH.JUSTIFY, first_indent=True)


def h1(t):
    doc.add_heading(t, level=1)


def h2(t):
    doc.add_heading(t, level=2)


def no_split(table):
    for row in table.rows:
        trpr = row._tr.get_or_add_trPr()
        cs = OxmlElement("w:cantSplit")
        cs.set(qn("w:val"), "true")
        trpr.append(cs)


def tight(cell, size=11, bold=False, align=None):
    for p in cell.paragraphs:
        p.paragraph_format.line_spacing = 1.0
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.space_before = Pt(2)
        if align is not None:
            p.alignment = align
        for r in p.runs:
            r.font.size = Pt(size)
            if bold:
                r.bold = True


def table(headers, rows, widths_cm, size=11, caption=None):
    if caption:
        cp = para(caption, bold=True, size=11, space_after=3)
        cp.paragraph_format.keep_with_next = True
        cp.paragraph_format.line_spacing = 1.0
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = False
    for i, h in enumerate(headers):
        c = t.rows[0].cells[i]
        c.text = ""
        runs(c.paragraphs[0], h, bold=True)
        shade(c, "D9E2F3")
        tight(c, size, bold=True, align=WD_ALIGN_PARAGRAPH.CENTER)
    trpr = t.rows[0]._tr.get_or_add_trPr()
    hdr = OxmlElement("w:tblHeader")
    hdr.set(qn("w:val"), "true")
    trpr.append(hdr)
    for row in rows:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ""
            runs(cells[i].paragraphs[0], v)
            tight(cells[i], size)
    for row in t.rows:
        for i, w in enumerate(widths_cm):
            row.cells[i].width = Cm(w)
    no_split(t)
    for r_i, row in enumerate(t.rows):  # tabel kecil: jaga agar tidak terpecah antar halaman
        if r_i == 0 or len(rows) <= 6:
            for c in row.cells:
                for q in c.paragraphs:
                    q.paragraph_format.keep_with_next = r_i < len(t.rows) - 1 or r_i == 0
    sp = doc.add_paragraph()
    sp.paragraph_format.space_after = Pt(0)
    return t


def figure(files, width_cm, caption, folder=DIAG):
    """Satu atau beberapa gambar sebaris di tengah, caption di bawah."""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.keep_with_next = True
    p.paragraph_format.line_spacing = 1.0
    for f in [files] if isinstance(files, str) else files:
        p.add_run().add_picture(str(folder / f), width=Cm(width_cm))
    c = para(caption, align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=11)
    c.paragraph_format.line_spacing = 1.0


# ================================================================ ISI DOKUMEN
# ---- Sampul sederhana (tanpa logo)
para("SI LAIKA", align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=20, space_after=6)
para("LAPORAN PROGRES BULAN PERTAMA", align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=14, space_after=0).paragraph_format.line_spacing = 1.15
para("Perancangan Aplikasi SI LAIKA", align=WD_ALIGN_PARAGRAPH.CENTER, bold=True, size=13, space_after=0).paragraph_format.line_spacing = 1.15
para(KEPANJANGAN, align=WD_ALIGN_PARAGRAPH.CENTER, italic=True, size=12, space_after=10).paragraph_format.line_spacing = 1.15

info = doc.add_table(rows=0, cols=3)
info.alignment = WD_TABLE_ALIGNMENT.CENTER
for k, v in [
    ("Program", "Maganghub"),
    ("Instansi", "Badan Pusat Statistik Kabupaten Konawe"),
    ("Disusun oleh", "SIFIQRI"),
    ("Pembimbing", "Muhammad Andriawan Setiawan, S.Tr.Stat."),
    ("Periode", "30 Okt 2026 s.d. 22 Nov 2026"),
]:
    cells = info.add_row().cells
    cells[0].text, cells[1].text = k, ":"
    runs(cells[2].paragraphs[0], v)
    for c in cells:
        tight(c, 12)
for row in info.rows:
    for i, w in enumerate((3.2, 0.6, 11.2)):
        row.cells[i].width = Cm(w)
doc.add_paragraph()

# ---- 1. Pendahuluan
h1("1. PENDAHULUAN")
h2("1.1 Latar Belakang")
for t in (LB1, LB2, LB3):
    isi(t)
h2("1.2 Tujuan")
para("Tujuan pengembangan aplikasi dan penyusunan laporan ini adalah:", align=WD_ALIGN_PARAGRAPH.JUSTIFY)
for n, t in enumerate(
    (
        "Merancang dan membangun aplikasi SI LAIKA untuk memudahkan masyarakat mengakses data statistik Kabupaten Konawe dari sumber resmi BPS.",
        "Menyampaikan gambaran umum, rancangan sistem, dan tampilan antarmuka SI LAIKA, meliputi alur proses, kebutuhan pengguna, dan struktur data.",
    ),
    1,
):
    p = para(f"{n}. {t}", align=WD_ALIGN_PARAGRAPH.JUSTIFY)
    p.paragraph_format.left_indent = Cm(0.9)
    p.paragraph_format.first_line_indent = Cm(-0.6)
h2("1.3 Ruang Lingkup Laporan")
isi(
    "Laporan ini mencakup gambaran aplikasi SI LAIKA, *flowchart*, *use case*, *Entity Relationship Diagram* (ERD), "
    "serta perancangan antarmuka pengguna (UI) yang telah dibangun menggunakan data contoh. Penghubungan aplikasi "
    "dengan WebAPI BPS untuk memperoleh data resmi belum termasuk dalam laporan ini dan akan dilaksanakan serta "
    "dilaporkan pada laporan bulan kedua."
)

# ---- 2. Gambaran umum
h1("2. GAMBARAN UMUM APLIKASI SI LAIKA")
h2("2.1 Identitas Aplikasi")
table(
    ["Aspek", "Keterangan"],
    [
        ["Nama aplikasi", "SI LAIKA"],
        ["Kepanjangan", KEPANJANGAN],
        ["Pengguna sasaran", "Masyarakat umum, pelajar, peneliti, dan instansi yang membutuhkan data statistik Kabupaten Konawe"],
        ["Platform", "Aplikasi mobile Android dan iOS"],
        ["Sumber data", "WebAPI BPS (domain Kabupaten Konawe)"],
        ["Pengembang", "SIFIQRI"],
        ["Pembimbing / instansi", "Muhammad Andriawan Setiawan, S.Tr.Stat., BPS Kabupaten Konawe"],
    ],
    (4.5, 10.5),
    caption="Tabel 1. Identitas aplikasi",
)
isi(DESKRIPSI)

h2("2.2 Fitur Utama")
table(
    ["No", "Fitur", "Deskripsi"],
    [
        ["1", "Beranda", "Ringkasan indikator strategis, pintasan menu, dan informasi terbaru"],
        ["2", "Pencarian", "Mencari data berdasarkan kata kunci"],
        ["3", "Indikator Strategis", "Daftar indikator dengan nilai terbaru, grafik tren, definisi, dan penyimpanan favorit (bookmark)"],
        ["4", "Publikasi", "Daftar publikasi BPS Kabupaten Konawe beserta tanggal rilis"],
        ["5", "Tabel", "Tabel statistik dikelompokkan per kategori dan subjek"],
        ["6", "Infografis", "Galeri infografis statistik"],
        ["7", "Berita Resmi Statistik (BRS) dan Berita", "Rilis resmi dan berita statistik"],
        ["8", "Jadwal Rilis dan Notifikasi", "Jadwal rilis data dan pemberitahuan informasi baru"],
        ["9", "Layanan dan Kontak", "Konsultasi, Syantik, informasi layanan, serta kontak dan media sosial BPS"],
    ],
    (1.2, 5.0, 8.8),
    caption="Tabel 2. Fitur utama aplikasi",
)

h2("2.3 Sumber Data dan Teknologi")
isi(
    "Data SI LAIKA direncanakan bersumber dari WebAPI BPS dengan domain Kabupaten Konawe sehingga isi aplikasi mengikuti "
    "rilis resmi BPS dan tidak diinput secara manual. Permintaan data tidak dikirim langsung dari aplikasi ke WebAPI BPS, "
    "tetapi melalui proxy (server perantara) yang menyimpan API key BPS, sehingga kunci tersebut tidak tertanam di aplikasi "
    "dan terlindung dari penyalahgunaan."
)
isi(
    "Pada akhir bulan pertama, aplikasi masih menampilkan data contoh (bukan data resmi) karena sambungan ke WebAPI BPS "
    "menunggu perizinan dari BPS pusat. Kerangka sambungan tersebut telah disiapkan di dalam aplikasi sehingga pada bulan "
    "kedua data contoh dapat diganti dengan data resmi tanpa mengubah tampilan. Aplikasi dibangun menggunakan React Native "
    "(Expo) agar satu basis kode dapat berjalan di Android dan iOS, dengan NativeWind untuk gaya tampilan dan expo-router "
    "untuk navigasi antarlayar."
)

# ---- 3. Perancangan
h1("3. ANALISIS DAN PERANCANGAN SISTEM")
h2("3.1 Flowchart")
isi(
    "*Flowchart* menggambarkan urutan proses di dalam aplikasi. Terdapat dua *flowchart*, yaitu alur penggunaan aplikasi "
    "yang menunjukkan langkah pengguna sejak membuka aplikasi sampai data tampil, dan alur pengambilan data yang "
    "menunjukkan bagaimana aplikasi memperoleh data dari WebAPI BPS."
)
isi(
    "Gambar 1 menunjukkan bahwa alur dimulai ketika pengguna membuka aplikasi SI LAIKA, kemudian aplikasi menampilkan "
    "layar pembuka dan memuat data. Jika data gagal dimuat, aplikasi menampilkan pesan gagal beserta tombol Muat ulang; "
    "jika berhasil, aplikasi menampilkan halaman Beranda. Dari Beranda, pengguna memilih menu: cari data, indikator "
    "strategis, publikasi, tabel, infografis/BRS/berita/jadwal rilis, atau notifikasi dan menu lainnya. Pada indikator "
    "strategis, pengguna dapat menyimpan indikator ke bookmark yang disimpan di perangkat. Setelah selesai, pengguna "
    "dapat membuka menu lain atau mengakhiri penggunaan."
)
figure("flowchart-alur-pengguna.png", 9.8, "Gambar 1. Flowchart alur penggunaan aplikasi")
isi(
    "Gambar 2 melibatkan tiga pihak, yaitu aplikasi SI LAIKA, proxy API, dan WebAPI BPS (domain Kab. Konawe). Ketika "
    "aplikasi membutuhkan data, aplikasi mengirim permintaan ke proxy. Proxy menambahkan API key BPS dan kode domain "
    "Konawe, lalu meneruskan permintaan ke WebAPI BPS. Jika permintaan berhasil, WebAPI BPS mengirim data berformat JSON "
    "yang diteruskan proxy ke aplikasi, dipetakan ke model data aplikasi, lalu ditampilkan kepada pengguna. Jika gagal, "
    "pesan galat diteruskan ke aplikasi yang kemudian menampilkan pesan gagal dan tombol Muat ulang. Alur ini menjadi "
    "rancangan sambungan data yang diimplementasikan pada bulan kedua."
)
figure("flowchart-alur-data.png", 14.5, "Gambar 2. Flowchart alur pengambilan data")

h2("3.2 Use Case")
isi(
    "Terdapat dua aktor, yaitu Pengguna Umum dan WebAPI BPS sebagai sistem eksternal penyedia data. Admin BPS Konawe "
    "sengaja tidak digambarkan karena aplikasi tidak menyediakan pengelolaan data; data dikelola BPS pada sistemnya sendiri."
)
table(
    ["Aktor", "Keterangan"],
    [
        ["Pengguna Umum", "Masyarakat, pelajar, peneliti, atau instansi yang memakai aplikasi tanpa perlu login"],
        ["WebAPI BPS", "Sistem eksternal milik BPS yang menyediakan data statistik Kabupaten Konawe"],
    ],
    (4.0, 11.0),
    caption="Tabel 3. Aktor",
)
isi(
    "Gambar 3 memperlihatkan 16 use case (UC01 sampai UC16) yang dikelompokkan menjadi empat bagian: Beranda dan "
    "Pencarian, Data Statistik, Berita dan Jadwal, serta Layanan dan Kontak. Pengguna Umum dapat mengakses seluruh use "
    "case tanpa login, sedangkan garis putus-putus berwarna oranye menandakan use case yang datanya diambil dari WebAPI "
    "BPS. Admin BPS Konawe tidak digambarkan karena aplikasi tidak menyediakan pengelolaan data."
)
figure("use-case.png", 14.0, "Gambar 3. Use case diagram SI LAIKA")
table(
    ["Kode", "Use case", "Deskripsi singkat", "Keterangan"],
    [
        ["UC01", "Lihat beranda", "Melihat ringkasan indikator, pintasan menu, dan informasi terbaru", ""],
        ["UC02", "Cari data", "Mencari indikator, publikasi, atau tabel dengan kata kunci", ""],
        ["UC03", "Lihat indikator strategis", "Melihat daftar dan detail indikator", ""],
        ["UC04", "Simpan indikator (bookmark)", "Menandai indikator favorit, disimpan di perangkat (extend dari UC03)", ""],
        ["UC05", "Lihat grafik tren dan definisi indikator", "Melihat tren nilai dan definisi pada detail indikator (di-include oleh UC03)", ""],
        ["UC06", "Lihat publikasi", "Melihat daftar dan detail publikasi", "Unduh PDF menyusul"],
        ["UC07", "Lihat tabel per kategori dan subjek", "Menelusuri tabel statistik berdasarkan kategori dan subjek", ""],
        ["UC08", "Lihat infografis", "Melihat galeri infografis", ""],
        ["UC09", "Baca Berita Resmi Statistik (BRS)", "Membaca rilis resmi statistik", ""],
        ["UC10", "Baca berita", "Membaca berita statistik", ""],
        ["UC11", "Lihat jadwal rilis", "Melihat jadwal rilis data BPS", ""],
        ["UC12", "Lihat notifikasi", "Melihat pemberitahuan informasi baru", "Masih contoh, belum terhubung"],
        ["UC13", "Konsultasi", "Menghubungi layanan konsultasi statistik BPS Konawe", "Bentuk layanan menunggu konfirmasi"],
        ["UC14", "Buka Syantik", "Membuka sistem Syantik BPS", "Tujuan tautan menunggu konfirmasi"],
        ["UC15", "Lihat informasi layanan", "Melihat PPID, standar dan maklumat pelayanan, serta survei kepuasan", "Isi menunggu sumber resmi"],
        ["UC16", "Lihat kontak dan media sosial BPS", "Melihat alamat, telepon, email, dan media sosial BPS Konawe", ""],
    ],
    (1.4, 4.2, 6.2, 3.2),
    size=10,
    caption="Tabel 4. Daftar use case",
)

h2("3.3 Entity Relationship Diagram (ERD)")
isi(
    "ERD logis SI LAIKA memuat 12 entitas. Relasi utamanya: satu kategori indikator memiliki banyak indikator, dan satu "
    "indikator memiliki banyak nilai per periode sehingga nilai terbaru diturunkan dari periode terakhir; satu kategori "
    "tabel memiliki banyak subjek tabel; dan BOOKMARK menyimpan indikator favorit pengguna di perangkat karena aplikasi "
    "tidak memakai akun pengguna. Enam entitas lainnya berdiri sendiri, yaitu PUBLIKASI, INFOGRAFIS, BRS, BERITA, "
    "JADWAL_RILIS, dan KONTAK."
)
isi(
    "Gambar 4 memperlihatkan entitas yang saling berelasi (relasi satu ke banyak) pada bagian atas dan entitas mandiri "
    "pada bagian bawah. ERD ini bersifat logis, yaitu menggambarkan struktur data yang dipakai aplikasi tanpa bergantung "
    "pada cara penyimpanan atau sumber datanya."
)
figure("erd.png", 14.5, "Gambar 4. ERD logis SI LAIKA")
table(
    ["Entitas", "Atribut utama", "Keterangan"],
    [
        ["KATEGORI_INDIKATOR", "id_kategori, nama", "Pengelompokan indikator strategis"],
        ["INDIKATOR", "id_indikator, id_kategori, judul, satuan, definisi, ikon", "Master indikator strategis"],
        ["NILAI_INDIKATOR", "id_nilai, id_indikator, periode, nilai", "Nilai per periode (data tren); nilai terbaru diturunkan dari periode terakhir"],
        ["BOOKMARK", "id_indikator, disimpan_pada", "Indikator favorit pengguna; disimpan di perangkat"],
        ["KATEGORI_TABEL", "id_kategori_tabel, nama, ikon", "Kelompok tabel statistik"],
        ["SUBJEK_TABEL", "id_subjek, id_kategori_tabel, nama", "Subjek di dalam kategori tabel"],
        ["PUBLIKASI", "id_publikasi, judul, tanggal_rilis, sampul_url, pdf_url", "Publikasi BPS"],
        ["INFOGRAFIS", "id_infografis, judul, tanggal, gambar_url", "Infografis statistik"],
        ["BRS", "id_brs, judul, tanggal, ringkasan", "Berita Resmi Statistik"],
        ["BERITA", "id_berita, judul, tanggal, ringkasan", "Berita statistik"],
        ["JADWAL_RILIS", "id_jadwal, judul, tanggal, jenis", "Jadwal rilis data"],
        ["KONTAK", "id_kontak, alamat, telepon, email, website, instagram, facebook, youtube", "Informasi kontak BPS Konawe (satu data)"],
    ],
    (4.6, 5.8, 4.6),
    size=10,
    caption="Tabel 5. Daftar entitas",
)

h2("3.4 Perancangan Antarmuka (UI)")
isi(
    "Berdasarkan *flowchart*, *use case*, dan ERD, tim merancang dan membangun antarmuka SI LAIKA sebagai aplikasi "
    "mobile menggunakan React Native (Expo). Aplikasi memiliki 13 layar, yaitu 5 tab utama (Beranda, Publikasi, "
    "Indikator, Tabel, dan Lainnya) serta 8 halaman lain (detail indikator, infografis, BRS, berita, jadwal rilis, "
    "notifikasi, pencarian, dan halaman informasi layanan). Tampilan memakai warna biru khas BPS dengan aksen oranye "
    "dan dapat dijalankan pada Android maupun iOS."
)
isi(
    "Pada Gambar 5, Beranda memuat pencarian, ringkasan indikator strategis, dan pintasan menu (UC01 dan UC02). Layar "
    "Indikator Strategis menampilkan daftar indikator beserta nilai terbaru dan tab Tersimpan untuk bookmark (UC03 dan "
    "UC04), sedangkan Detail Indikator menampilkan nilai terbaru, grafik tren per tahun, dan definisi (UC05)."
)
figure(["beranda.png", "indikator.png", "detail.png"], 4.9, "Gambar 5. Tampilan Beranda, Indikator Strategis, dan Detail Indikator", folder=IPH)
isi(
    "Pada Gambar 6, layar Publikasi menampilkan daftar terbitan BPS Kabupaten Konawe beserta tanggal rilis (UC06), layar "
    "Tabel mengelompokkan tabel statistik per kategori dan subjek (UC07), dan menu Lainnya mengarahkan ke infografis, "
    "BRS, berita, jadwal rilis, notifikasi, layanan, serta kontak BPS (UC08 sampai UC16). Seluruh data pada layar-layar "
    "tersebut masih berupa data contoh (bukan data resmi) dan akan diganti dengan data WebAPI BPS pada bulan kedua."
)
figure(["publikasi.png", "tabel.png", "lainnya.png"], 4.9, "Gambar 6. Tampilan Publikasi, Tabel, dan menu Lainnya", folder=IPH)

# ---- 4. Progres
h1("4. PROGRES DAN RENCANA")
h2("4.1 Kegiatan Bulan Pertama")
isi(
    "Pada bulan pertama (30 Oktober sampai 22 November 2026), tim menyelesaikan analisis kebutuhan, perancangan alur "
    "sistem, pemodelan sistem, serta perancangan dan pembangunan antarmuka (UI) aplikasi. Rincian kegiatan dan hasilnya "
    "disajikan pada Tabel 6."
)
table(
    ["No", "Kegiatan", "Hasil / keluaran", "Status"],
    [
        ["1", "Analisis kebutuhan dan identifikasi fitur", "Gambaran aplikasi dan 9 fitur utama", "Selesai"],
        ["2", "Perancangan alur sistem", "Flowchart alur penggunaan dan alur pengambilan data", "Selesai"],
        ["3", "Pemodelan sistem", "16 use case dengan 2 aktor dan ERD dengan 12 entitas", "Selesai"],
        ["4", "Perancangan dan pembangunan antarmuka (UI)", "Aplikasi mobile dengan 13 layar (5 tab dan 8 halaman) memakai data contoh", "Selesai"],
    ],
    (1.2, 5.6, 5.6, 2.6),
    caption="Tabel 6. Kegiatan bulan pertama",
)
h2("4.2 Rencana Bulan Kedua")
isi(
    "Pada bulan kedua, kegiatan difokuskan pada implementasi WebAPI BPS dari BPS pusat sesuai domain Kabupaten Konawe "
    "sehingga data yang tampil di aplikasi berasal dari sumber resmi. Pelaksanaan kegiatan ini bergantung pada "
    "perizinan dan API key dari BPS pusat. Rencana kegiatan disajikan pada Tabel 7."
)
table(
    ["No", "Rencana kegiatan", "Keterangan"],
    [
        ["1", "Integrasi WebAPI BPS (domain Kab. Konawe)", "Menyiapkan proxy penyimpan API key, melengkapi endpoint dan pemetaan respons ke model data aplikasi, lalu mengganti data contoh dengan data resmi"],
        ["2", "Pengujian dan validasi data", "Mencocokkan data yang tampil dengan publikasi resmi BPS Konawe serta menguji koneksi dan penanganan galat"],
        ["3", "Penyempurnaan fitur", "Melengkapi unduh PDF publikasi, menghubungkan notifikasi, dan menindaklanjuti konfirmasi layanan (konsultasi, Syantik, PPID, survei kepuasan)"],
    ],
    (1.2, 5.6, 8.2),
    caption="Tabel 7. Rencana bulan kedua",
)

# ---- 5. Penutup
h1("5. PENUTUP")
isi(
    "Pada bulan pertama, tim telah menyelesaikan gambaran aplikasi, *flowchart*, *use case*, ERD, serta antarmuka SI LAIKA "
    "yang berjalan dengan data contoh. Pada bulan kedua, tim akan menghubungkan aplikasi dengan WebAPI BPS domain "
    "Kabupaten Konawe agar data yang ditampilkan bersumber dari data resmi BPS, serta melakukan pengujian dan "
    "penyempurnaan fitur. Masukan dari pembimbing sangat diharapkan untuk penyempurnaan SI LAIKA."
)
for t_, sa, b in (("[Kota], [tanggal] [bulan] 2026", 0, False), ("Disusun oleh,", 30, False), ("[Nama]", 6, True)):
    sg = para(t_, align=WD_ALIGN_PARAGRAPH.RIGHT, space_after=sa, bold=b)
    sg.paragraph_format.keep_with_next = t_ != "[Nama]"
    sg.paragraph_format.keep_together = True

doc.core_properties.title = "Laporan Progres Bulan Pertama - SI LAIKA"
doc.core_properties.author = ""
doc.save(OUT)
print("tersimpan:", OUT)
