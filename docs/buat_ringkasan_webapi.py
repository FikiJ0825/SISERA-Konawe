"""Membuat Ringkasan_Integrasi_WebAPI_BPS.docx (bahan presentasi, +-2 halaman).
Jalankan dari root project:  python docs/buat_ringkasan_webapi.py
"""
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

OUT = Path(__file__).resolve().parent.parent / "Ringkasan_Integrasi_WebAPI_BPS.docx"
FONT = "Calibri"
BIRU = RGBColor(0x0A, 0x3A, 0xA8)
ABU = RGBColor(0x59, 0x59, 0x59)

doc = Document()
sec = doc.sections[0]
sec.page_width, sec.page_height = Cm(21), Cm(29.7)
for s in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
    setattr(sec, s, Cm(2.0))
st = doc.styles["Normal"]
st.font.name, st.font.size = FONT, Pt(11)
st.element.get_or_add_rPr().get_or_add_rFonts().set(qn("w:eastAsia"), FONT)
st.paragraph_format.line_spacing = 1.2
st.paragraph_format.space_after = Pt(4)


def judul(teks, ukuran=14, spasi_atas=10):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(spasi_atas)
    p.paragraph_format.keep_with_next = True
    r = p.add_run(teks)
    r.bold, r.font.size, r.font.color.rgb = True, Pt(ukuran), BIRU
    return p


def para(teks, tebal_awal=None, miring=False):
    p = doc.add_paragraph()
    if tebal_awal:
        p.add_run(tebal_awal).bold = True
    r = p.add_run(teks)
    r.italic = miring
    return p


def butir(teks, tebal_awal=None):
    p = doc.add_paragraph(style="List Bullet")
    p.paragraph_format.space_after = Pt(2)
    if tebal_awal:
        p.add_run(tebal_awal).bold = True
    p.add_run(teks)
    return p


def arsir(sel, warna):
    tcPr = sel._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), warna)
    tcPr.append(shd)


def tabel(kepala, baris, lebar):
    t = doc.add_table(rows=1, cols=len(kepala))
    t.style = "Table Grid"
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, h in enumerate(kepala):
        c = t.rows[0].cells[i]
        c.text = ""
        r = c.paragraphs[0].add_run(h)
        r.bold, r.font.size, r.font.color.rgb = True, Pt(10), RGBColor(255, 255, 255)
        arsir(c, "0A3AA8")
    for row in baris:
        cells = t.add_row().cells
        for i, v in enumerate(row):
            cells[i].text = ""
            cells[i].paragraphs[0].add_run(v).font.size = Pt(10)
    for row in t.rows:
        for i, w in enumerate(lebar):
            row.cells[i].width = Cm(w)
        trPr = row._tr.get_or_add_trPr()
        cant = OxmlElement("w:cantSplit")
        trPr.append(cant)
    doc.add_paragraph().paragraph_format.space_after = Pt(0)


# ---------------------------------------------------------------- Judul
p = doc.add_paragraph()
r = p.add_run("Integrasi WebAPI BPS ke SI LAIKA")
r.bold, r.font.size, r.font.color.rgb = True, Pt(20), BIRU
p = doc.add_paragraph()
r = p.add_run("Ringkasan untuk bahan presentasi, BPS Kabupaten Konawe")
r.font.size, r.font.color.rgb = Pt(11), ABU

# ---------------------------------------------------------------- 1
judul("1. Dari mana datanya: WebAPI BPS")
para(
    "BPS menyediakan satu layanan data terpusat di webapi.bps.go.id. Server dan alamatnya hanya satu, "
    "tetapi isinya dibagi per satuan kerja (domain): pusat, provinsi, dan tiap kabupaten/kota. "
    "Domain dibedakan oleh kode wilayah, dan Kabupaten Konawe memakai kode 7403."
)
butir("Satu server, banyak domain. Kode domain menentukan data siapa yang diminta.", "Konsep: ")
butir("Isi domain Konawe (berita, BRS, publikasi, infografis, tabel) diinput petugas BPS Konawe lewat "
      "website mereka (konawekab.bps.go.id). Website dan WebAPI membaca sumber yang sama, "
      "sehingga data baru langsung tersedia di API.", "Siapa mengisi: ")
butir("Setiap permintaan wajib membawa API key milik akun terdaftar. Key ini rahasia.", "Akses: ")

# ---------------------------------------------------------------- 2
judul("2. Mengapa memakai WebAPI")
butir("Angka dan konten resmi langsung dari BPS, bukan input manual atau data contoh.")
butir("Otomatis mengikuti pembaruan: app tidak perlu dirilis ulang saat BPS Konawe menerbitkan data baru.")
butir("Konsisten dengan website BPS Konawe, jadi tidak ada dua versi data.")

# ---------------------------------------------------------------- 3
judul("3. Bagaimana integrasinya")
para("Alur data:", miring=False)
alur = ["Aplikasi SI LAIKA", "Proxy (Supabase Edge Function)", "webapi.bps.go.id", "Data BPS Konawe (7403)"]
t = doc.add_table(rows=1, cols=7)
t.alignment = WD_TABLE_ALIGNMENT.CENTER
isi = [alur[0], "→", alur[1], "→", alur[2], "→", alur[3]]
for i, v in enumerate(isi):
    c = t.rows[0].cells[i]
    c.text = ""
    r = c.paragraphs[0].add_run(v)
    r.font.size = Pt(9.5)
    if v != "→":
        r.bold = True
        arsir(c, "E6EEFB")
    c.paragraphs[0].alignment = 1
doc.add_paragraph().paragraph_format.space_after = Pt(0)

butir("API key disimpan sebagai secret di server proxy. Aplikasi hanya mengenal alamat proxy, "
      "sehingga key tidak bisa dicuri dari APK.", "Proxy untuk keamanan: ")
butir("Proxy hanya meneruskan jalur yang diizinkan dan hanya untuk domain Konawe, serta menyimpan hasil "
      "10 menit agar cepat dan hemat kuota API.", "Daftar putih + cache: ")
butir("Layar hanya membaca lewat lapisan DataSource (mock atau api). Beralih sumber cukup mengubah satu "
      "pengaturan, tanpa mengubah tampilan.", "Lapisan DataSource: ")
butir("Respons BPS dipetakan ke bentuk data yang dipakai layar (judul, tanggal, nilai, tren).", "Pemetaan: ")

para("Pemetaan fitur aplikasi ke data BPS:")
tabel(
    ["Fitur SI LAIKA", "Sumber di WebAPI BPS"],
    [
        ["Publikasi", "Model publication"],
        ["Berita Resmi Statistik (BRS)", "Model pressrelease"],
        ["Infografis", "Model infographic"],
        ["Berita", "Model news"],
        ["Tabel (kategori dan subjek)", "Model subcat dan subject"],
        ["Indikator: IPM, kemiskinan, pertumbuhan ekonomi, TPAK, inflasi",
         "Data dinamis (variabel dan periode)"],
        ["Indikator: jumlah penduduk", "SIMDASI (Kabupaten dalam Angka), tabel penduduk menurut kecamatan"],
        ["Jadwal rilis, kontak", "Tidak tersedia di WebAPI, tetap data internal"],
    ],
    [7.5, 9.5],
)

# ---------------------------------------------------------------- 4
judul("4. Temuan dan kendala")
butir("Endpoint indikator strategis BPS hanya untuk pusat dan provinsi, tidak untuk kabupaten. "
      "Untuk Konawe, indikator disusun dari data dinamis.")
butir("TPT dan NTP tingkat kabupaten tidak dipublikasikan di WebAPI, jadi TPT diganti TPAK "
      "(laki-laki dan perempuan) dan NTP tidak ditampilkan.")
butir("Data jumlah penduduk dinamis berhenti di 2014, sehingga memakai SIMDASI yang terbaru (2025).")
butir("WebAPI membatasi 3 tahun per permintaan, jadi tren diambil bertahap.")
butir("Tidak ada data palsu: indikator yang tidak tersedia tidak ditampilkan.")

# ---------------------------------------------------------------- 5
judul("5. Pembaruan data")
para(
    "Data ikut berubah otomatis begitu BPS Konawe menerbitkannya, tanpa merilis APK baru. "
    "Penambahan indikator baru atau layar baru tetap memerlukan pembaruan aplikasi."
)

doc.save(OUT)
print("Tersimpan:", OUT)
