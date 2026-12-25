// Bentuk data yang dipakai UI. Sumber data (mock atau API) wajib memetakan responsnya ke tipe ini,
// sehingga layar tidak perlu diubah saat data asli dipasang.

export type TrenPoint = { label: string; nilai: number };

export type Indikator = {
  id: string;
  judul: string;
  /** Nilai terbaru, sudah diformat untuk ditampilkan, mis. "5,32". */
  nilai: string;
  satuan: string;
  /** Periode data terbaru, mis. "2024" atau "September 2025". */
  periode: string;
  kategori: string;
  definisi: string;
  tren: TrenPoint[];
  ikon: string;
};

export type Publikasi = {
  id: string;
  judul: string;
  /** ISO date (YYYY-MM-DD). */
  tanggalRilis: string;
  sampulUrl?: string;
  pdfUrl?: string;
  warna: string;
};

export type TabelSubjek = { id: string; nama: string; jumlah: number; ikon?: string };
export type TabelKategori = { id: string; nama: string; ikon: string; warna: string; subjek: TabelSubjek[] };

/** Satu tabel statistik pada daftar (belum berisi sel). */
export type TabelItem = {
  id: string;
  judul: string;
  subjekId: string;
  /** ISO date (YYYY-MM-DD). */
  diperbarui: string;
  ukuran: string;
  excelUrl?: string;
  /** Rentang tahun data pada tabel, mis. "2016–2023" (bila diketahui). */
  periode?: string;
};

/** `nilai` = angka asli (tanpa pemformatan) bila tersedia, dipakai saat ekspor Excel. */
export type TabelSel = { teks: string; span: number; angka: boolean; nilai?: number };
export type TabelBaris = { header: boolean; sel: TabelSel[] };
/** Isi tabel siap tampil: lebar tiap kolom (px) dan baris-baris dengan sel yang sudah digabung (colspan). */
export type TabelDetail = TabelItem & { subjek: string; lebar: number[]; baris: TabelBaris[]; satuan?: string; catatan?: string; formatAngka?: string };

export type Infografis = {
  id: string;
  judul: string;
  tanggal: string;
  gambarUrl?: string;
  /** Berkas gambar asli (resolusi penuh) untuk dibuka di luar app. */
  unduhUrl?: string;
  warna: string;
};

export type Brs = {
  id: string;
  judul: string;
  tanggal: string;
  ringkasan: string;
  thumbnailUrl?: string;
  pdfUrl?: string;
};
export type Berita = { id: string; judul: string; tanggal: string; ringkasan: string };
export type JadwalRilis = { id: string; judul: string; tanggal: string; jenis: string };

export type Kontak = {
  nama: string;
  alamat: string;
  telepon: string;
  email: string;
  website: string;
  instagram: string;
  facebook: string;
  youtube: string;
};
