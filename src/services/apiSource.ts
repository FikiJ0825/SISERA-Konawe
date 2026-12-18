import { env } from '@/config/env';
import type {
  Berita,
  Brs,
  Indikator,
  Infografis,
  JadwalRilis,
  Publikasi,
  TabelDetail,
  TabelItem,
  TabelKategori,
  TrenPoint,
} from '@/types';
import type { DataSource } from './dataSource';
import { TAHUN_TERAKHIR_VARIABEL } from '@/data/tahunVariabel';
import { mockSource } from './mockSource';
import { parseTabelBps } from './tabelParser';

/**
 * Sumber data WebAPI BPS Kab. Konawe, lewat proxy Supabase Edge Function (supabase/functions/bps-proxy).
 * API key BPS hanya ada di proxy. App mengirim path WebAPI lewat parameter `p`.
 * Kontak tidak tersedia di WebAPI, jadi diambil dari mockSource.
 */

export class ApiNotConfiguredError extends Error {
  constructor() {
    super(
      'Sumber data "api" belum dikonfigurasi. Isi EXPO_PUBLIC_API_BASE_URL atau ganti EXPO_PUBLIC_DATA_SOURCE ke "mock".',
    );
    this.name = 'ApiNotConfiguredError';
  }
}

// ---------- Transport ----------

type Raw = Record<string, any>;

// Batasi permintaan serempak: daftar tabel dan variabel butuh puluhan halaman, dan BPS membatasi laju per key.
const MAKS_SEREMPAK = 6;
let berjalan = 0;
const antre: (() => void)[] = [];
async function giliran<T>(kerja: () => Promise<T>): Promise<T> {
  if (berjalan >= MAKS_SEREMPAK) await new Promise<void>((lanjut) => antre.push(lanjut));
  berjalan += 1;
  try {
    return await kerja();
  } finally {
    berjalan -= 1;
    antre.shift()?.();
  }
}

const request = (path: string, params: Record<string, string | number> = {}) => giliran(() => ambil(path, params));

async function ambil(path: string, params: Record<string, string | number>): Promise<Raw> {
  if (!env.apiBaseUrl) throw new ApiNotConfiguredError();
  const query = new URLSearchParams({ p: path });
  for (const [k, v] of Object.entries(params)) query.set(k, String(v));
  const res = await fetch(`${env.apiBaseUrl}?${query.toString()}`, {
    headers: env.supabaseAnonKey
      ? { apikey: env.supabaseAnonKey, Authorization: `Bearer ${env.supabaseAnonKey}` }
      : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as Raw;
  // BPS menulis status "Error" (huruf besar E) dan kode RATE_LIMITED bila key terkena batas laju.
  if (json.code === 'RATE_LIMITED') throw new Error('Server data BPS sedang sibuk. Coba lagi sebentar lagi.');
  if (!res.ok || String(json.status).toLowerCase() === 'error') {
    throw new Error(json.message ?? `Permintaan data BPS gagal (${res.status})`);
  }
  return json;
}

const domain = () => env.domainCode || '7403';

/** Respons list BPS: data = [meta, records]. Mengembalikan records dan jumlah halaman. */
function parseList(json: Raw): { rows: Raw[]; pages: number } {
  if (json['data-availability'] !== 'available' || !Array.isArray(json.data)) return { rows: [], pages: 0 };
  const meta = (json.data[0] ?? {}) as Raw;
  return { rows: (json.data[1] ?? []) as Raw[], pages: Number(meta.pages ?? 1) };
}

async function listPage(model: string, page = 1, extra: Record<string, string | number> = {}) {
  return parseList(await request(`/list/model/${model}/domain/${domain()}`, { lang: 'ind', page, ...extra }));
}

async function listAll(model: string, extra: Record<string, string | number> = {}, maxPages = 10) {
  const first = await listPage(model, 1, extra);
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, Math.min(first.pages, maxPages) - 1) }, (_, i) =>
      listPage(model, i + 2, extra),
    ),
  );
  return [first, ...rest].flatMap((p) => p.rows);
}

// ---------- Util pemetaan ----------

const PALETTE = ['#17588A', '#2B8CC8', '#6DB33F', '#E8893A', '#10446B', '#4FA3D9'];
const warna = (seed: string | number) => {
  const s = String(seed);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return PALETTE[h % PALETTE.length];
};

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

const teks = (html: unknown, max = 220) => {
  const t = decode(String(html ?? '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max).trimEnd()}…` : t;
};

const tanggal = (v: unknown) => String(v ?? '').slice(0, 10);

const urlOrUndef = (v: unknown) => (typeof v === 'string' && v.startsWith('https://') ? v : undefined);

// ---------- Konten ----------

const mapPublikasi = (r: Raw): Publikasi => ({
  id: String(r.pub_id),
  judul: String(r.title ?? ''),
  tanggalRilis: tanggal(r.rl_date ?? r.sch_date),
  sampulUrl: urlOrUndef(r.cover),
  pdfUrl: urlOrUndef(r.pdf),
  warna: warna(r.pub_id),
});

const mapBrs = (r: Raw): Brs => ({
  id: String(r.brs_id),
  judul: String(r.title ?? ''),
  tanggal: tanggal(r.rl_date),
  ringkasan: teks(r.abstract),
  thumbnailUrl: urlOrUndef(r.thumbnail),
  pdfUrl: urlOrUndef(r.pdf),
});

const mapBerita = (r: Raw): Berita => ({
  id: String(r.news_id),
  judul: String(r.title ?? ''),
  tanggal: tanggal(r.rl_date),
  ringkasan: teks(r.news),
});

// Jadwal rilis: model "schedule" (kegiatan rilis BRS di kantor BPS Konawe). Judul = topik, keterangan = jenis dan jam.
const mapJadwal = (r: Raw): JadwalRilis => {
  const jam = String(r.time ?? '').match(/^(\d{2}):(\d{2})(?::\d{2})?\s*(.*)$/);
  return {
    id: String(r.id),
    judul: teks(r.topic, 300) || String(r.title ?? ''),
    tanggal: tanggal(r.date),
    jenis: [String(r.title ?? ''), jam ? `${jam[1]}.${jam[2]} ${jam[3]}`.trim() : ''].filter(Boolean).join(' · '),
  };
};

// Judul infografis BPS sering berakhiran "(1)2026-10-01": nomor urut + tanggal. Tanggal diambil dari sana.
const SUFIKS_INFOGRAFIS = /\s*\(\d+\)(\d{4}-\d{2}-\d{2})\s*$/;
const mapInfografis = (r: Raw): Infografis => {
  const judul = String(r.title ?? '');
  const m = judul.match(SUFIKS_INFOGRAFIS);
  return {
    id: String(r.inf_id),
    judul: judul.replace(SUFIKS_INFOGRAFIS, ''),
    tanggal: m?.[1] ?? '',
    gambarUrl: urlOrUndef(r.img),
    unduhUrl: urlOrUndef(r.dl),
    warna: warna(r.inf_id),
  };
};

// ---------- Tabel statistik ----------
// Tabel BPS dikelompokkan dengan subjek CSA (field `subj_id` pada model statictable), sama dengan halaman
// "Statistik menurut Subjek" di web. Endpoint `subject` dan `subcat` adalah taksonomi lama dan TIDAK
// terhubung ke tabel (mis. subjek "Agama" tidak punya tabel), jadi tidak dipakai.

type KategoriTabel = { id: string; nama: string; ikon: string; warna: string; subjek: number[] };
const KATEGORI_TABEL: KategoriTabel[] = [
  {
    id: 'sosial',
    nama: 'Statistik Demografi dan Sosial',
    ikon: 'people',
    warna: '#2B8CC8',
    subjek: [519, 520, 521, 522, 523, 524, 525, 526, 527, 528],
  },
  {
    id: 'ekonomi',
    nama: 'Statistik Ekonomi',
    ikon: 'cash',
    warna: '#E8893A',
    subjek: [531, 532, 534, 536, 557, 558, 559, 560, 561, 562],
  },
  {
    id: 'lingkungan',
    nama: 'Statistik Lingkungan Hidup dan Multi-domain',
    ikon: 'leaf',
    warna: '#4E9F2E',
    subjek: [539, 540, 563, 565],
  },
];

// Ikon tematik per subjek CSA (Ionicons).
const IKON_SUBJEK: Record<number, string> = {
  519: 'people', 520: 'briefcase', 521: 'school', 522: 'medkit', 523: 'wallet', 524: 'shield-checkmark',
  525: 'home', 526: 'hammer', 527: 'color-palette', 528: 'megaphone', 531: 'analytics', 532: 'storefront',
  534: 'business', 536: 'pricetag', 539: 'earth', 540: 'map', 557: 'leaf', 558: 'flash',
  559: 'construct', 560: 'bus', 561: 'camera', 562: 'card', 563: 'heart', 565: 'wifi',
};

type TabelRow = TabelItem & { subjekNama: string };

/** Rentang tahun dari judul tabel statis, mis. "..., 2016-2023" -> "2016–2023"; satu tahun -> "2023". */
function periodeDariJudul(judul: string): string | undefined {
  const th = [...judul.matchAll(/\b(19|20)\d{2}\b/g)].map((m) => Number(m[0]));
  if (th.length === 0) return undefined;
  const min = Math.min(...th);
  const max = Math.max(...th);
  return min === max ? String(max) : `${min}–${max}`;
}

const mapTabelItem = (r: Raw): TabelRow => ({
  id: String(r.table_id),
  judul: String(r.title ?? '').trim(),
  subjekId: String(r.subj_id),
  subjekNama: String(r.subj ?? '').trim(),
  diperbarui: tanggal(r.updt_date),
  ukuran: String(r.size ?? ''),
  excelUrl: urlOrUndef(r.excel),
  periode: periodeDariJudul(String(r.title ?? '')),
});

// Daftar tabel Konawe kecil (±280 baris), jadi dimuat sekali lalu dipakai untuk kategori, subjek, dan daftar.
let cacheTabel: Promise<TabelRow[]> | undefined;
const getSemuaTabel = () => {
  cacheTabel ??= listAll('statictable', {}, 40).then((rows) => rows.map(mapTabelItem));
  cacheTabel.catch(() => {
    cacheTabel = undefined;
  });
  return cacheTabel;
};

async function getTabelKategori(): Promise<TabelKategori[]> {
  const [semua, dinamis] = await Promise.all([getSemuaTabel(), getKategoriDinamis()]);
  const subjekMap = new Map<number, { nama: string; jumlah: number }>();
  for (const t of semua) {
    const id = Number(t.subjekId);
    const cur = subjekMap.get(id) ?? { nama: t.subjekNama, jumlah: 0 };
    cur.jumlah += 1;
    subjekMap.set(id, cur);
  }
  const dikenal = new Set(KATEGORI_TABEL.flatMap((k) => k.subjek));
  const statis = KATEGORI_TABEL.map((k, i, arr) => {
    // Subjek baru yang belum ada di peta masuk ke kategori terakhir (Multi-domain) agar tidak hilang.
    const ids = [...k.subjek, ...(i === arr.length - 1 ? [...subjekMap.keys()].filter((id) => !dikenal.has(id)) : [])];
    return {
      id: k.id,
      nama: k.nama,
      ikon: k.ikon,
      warna: k.warna,
      subjek: ids
        .filter((id) => subjekMap.has(id))
        .map((id) => ({ id: String(id), nama: subjekMap.get(id)!.nama, jumlah: subjekMap.get(id)!.jumlah, ikon: IKON_SUBJEK[id] ?? 'grid' })),
    };
  }).filter((k) => k.subjek.length > 0);
  // Tabel dinamis memuat data terbaru (sampai 2025/2026), jadi ditaruh paling atas.
  return dinamis ? [dinamis, ...statis] : statis;
}

async function getTabelBySubjek(subjekId: string) {
  if (/^d\d+$/.test(subjekId)) return getTabelDinamisBySubjek(subjekId);
  const semua = (await getSemuaTabel()).filter((t) => t.subjekId === subjekId);
  return {
    nama: semua[0]?.subjekNama ?? '',
    tabel: semua.map(({ subjekNama: _n, ...t }) => t),
  };
}

async function getTabelDetail(id: string): Promise<TabelDetail | undefined> {
  if (/^d\d+$/.test(id)) return getTabelDinamisDetail(Number(id.slice(1)));
  if (!/^\d+$/.test(id)) return undefined;
  const json = await request(`/view/domain/${domain()}/model/statictable/lang/ind/id/${id}`);
  const d = json.data as Raw | undefined;
  if (!d || typeof d.table !== 'string') return undefined;
  const { lebar, baris } = parseTabelBps(d.table);
  return {
    id,
    judul: String(d.title ?? '').trim(),
    subjekId: String(d.subcsa_id ?? ''),
    subjek: String(d.subcsa ?? '').trim(),
    diperbarui: tanggal(d.updt_date),
    ukuran: String(d.size ?? ''),
    excelUrl: urlOrUndef(d.excel),
    lebar,
    baris,
  };
}

// ---------- Tabel dinamis ----------
// Tabel statis BPS Konawe berhenti di 2018-2019 (sebagian kecil 2024). Data terbaru ada di variabel data dinamis
// (model "var"): dikelompokkan per subjek BPS, dan isinya disusun jadi tabel (baris = wilayah/kategori,
// kolom = tahun atau periode, dikelompokkan per variabel turunan).

const IKON_DINAMIS: [RegExp, string][] = [
  [/penduduk/i, 'people'], [/tenaga kerja|ketenagakerjaan/i, 'briefcase'], [/domestik|pdrb|ekonomi/i, 'cash'],
  [/inflasi|harga/i, 'pricetag'], [/gender/i, 'male-female'], [/pendidikan/i, 'school'], [/kesehatan/i, 'medkit'],
  [/miskin/i, 'heart'], [/manusia/i, 'ribbon'], [/pertanian|tanaman|perkebunan|peternakan|perikanan/i, 'leaf'],
  [/pariwisata|hotel/i, 'camera'], [/listrik|energi/i, 'flash'], [/keuangan|bank|apbd/i, 'card'],
];
const ikonDinamis = (nama: string) => IKON_DINAMIS.find(([re]) => re.test(nama))?.[1] ?? 'stats-chart';

type VarRow = { id: number; judul: string; subId: number; subNama: string; tahunAkhir: number };

let cacheVar: Promise<VarRow[]> | undefined;
const getSemuaVar = () => {
  cacheVar ??= listAll('var', {}, 20).then((rows) =>
    rows
      .map((r) => ({
        id: Number(r.var_id),
        judul: String(r.title ?? '').trim(),
        subId: Number(r.sub_id),
        subNama: String(r.sub_name ?? 'Lainnya').trim(),
        tahunAkhir: TAHUN_TERAKHIR_VARIABEL[Number(r.var_id)] ?? -1,
      }))
      // 0 = variabel tanpa data sama sekali. Yang belum tercatat (-1) tetap tampil.
      .filter((v) => v.tahunAkhir !== 0)
      .sort((a, b) => b.tahunAkhir - a.tahunAkhir || a.judul.localeCompare(b.judul)),
  );
  cacheVar.catch(() => {
    cacheVar = undefined;
  });
  return cacheVar;
};

async function getKategoriDinamis(): Promise<TabelKategori | undefined> {
  let semua: VarRow[];
  try {
    semua = await getSemuaVar();
  } catch {
    return undefined; // Kategori tambahan: kegagalannya tidak boleh menyembunyikan tabel statis.
  }
  const perSubjek = new Map<number, { nama: string; jumlah: number; terbaru: number }>();
  for (const v of semua) {
    const cur = perSubjek.get(v.subId) ?? { nama: v.subNama, jumlah: 0, terbaru: 0 };
    cur.jumlah += 1;
    cur.terbaru = Math.max(cur.terbaru, v.tahunAkhir);
    perSubjek.set(v.subId, cur);
  }
  if (perSubjek.size === 0) return undefined;
  return {
    id: 'dinamis',
    nama: 'Data Terbaru (Tabel Dinamis)',
    ikon: 'sparkles',
    warna: '#14B8A6',
    subjek: [...perSubjek.entries()]
      .sort((a, b) => b[1].terbaru - a[1].terbaru || a[1].nama.localeCompare(b[1].nama))
      .map(([id, s]) => ({ id: `d${id}`, nama: s.nama, jumlah: s.jumlah, ikon: ikonDinamis(s.nama) })),
  };
}

async function getTabelDinamisBySubjek(subjekId: string) {
  const subId = Number(subjekId.slice(1));
  const daftar = (await getSemuaVar()).filter((v) => v.subId === subId);
  return {
    nama: daftar[0]?.subNama ?? '',
    tabel: daftar.map((v) => ({
      id: `d${v.id}`,
      judul: v.judul,
      subjekId,
      diperbarui: '',
      ukuran: '',
      periode: v.tahunAkhir > 0 ? `Data sampai ${v.tahunAkhir}` : undefined,
    })),
  };
}

const BATAS_PERIODE = 12;

async function getTabelDinamisDetail(varId: number): Promise<TabelDetail | undefined> {
  const thJson = await request(`/list/model/th/domain/${domain()}/var/${varId}`);
  const daftarTh: { th_id: number; th: string }[] = Array.isArray(thJson.data) ? (thJson.data[1] ?? thJson.data) : [];
  if (daftarTh.length === 0) return undefined;

  // Banyak tahun disesuaikan: data bulanan/triwulanan memakai lebih sedikit tahun agar kolom tidak meledak.
  const dipakai = [...daftarTh].sort((a, b) => b.th_id - a.th_id).slice(0, 6);
  const hasil = await Promise.all(
    potong3(dipakai.map((p) => p.th_id)).map((ids) =>
      request(`/list/model/data/domain/${domain()}/var/${varId}/th/${ids.join(';')}`),
    ),
  );
  const j0 = hasil[0];
  const info = (j0.var?.[0] ?? {}) as Raw;
  const vervar = (j0.vervar ?? []) as { val: number; label: string }[];
  const turvarSemua = (j0.turvar ?? []) as { val: number; label: string }[];
  const turtahunSemua = (j0.turtahun ?? []) as { val: number; label: string }[];
  const tahunSemua = hasil.flatMap((j) => (j.tahun ?? []) as { val: number; label: string }[]);
  const konten: Raw = Object.assign({}, ...hasil.map((j) => j.datacontent ?? {}));
  if (vervar.length === 0 || tahunSemua.length === 0) return undefined;

  const turvar = turvarSemua.length > 0 ? turvarSemua : [{ val: 0, label: '' }];
  const turtahun = turtahunSemua.length > 0 ? turtahunSemua : [{ val: 0, label: '' }];
  const adaTurtahun = turtahun.length > 1 || (turtahun[0].val !== 0 && turtahun[0].label !== 'Tahun');
  const banyakTahun = Math.max(1, Math.min(tahunSemua.length, Math.floor(BATAS_PERIODE / turtahun.length)));
  const tahun = [...tahunSemua].sort((a, b) => a.val - b.val).slice(-banyakTahun);
  const adaNilai = (th: number, tt: number) =>
    vervar.some((v) => turvar.some((tv) => typeof konten[`${v.val}${varId}${tv.val}${th}${tt}`] === 'number'));
  // Buang periode yang kosong di semua baris (mis. tahun lama dengan pembagian wilayah berbeda).
  const periode = tahun
    .flatMap((t) => turtahun.map((tt) => ({ th: t, tt, label: adaTurtahun ? `${tt.label} ${t.label}` : t.label })))
    .filter((p) => adaNilai(p.th.val, p.tt.val));
  if (periode.length === 0) return undefined;

  const desimal = Number(info.decimal ?? 0) || 0;
  const adaGrupTurvar = turvar.length > 1 || (turvar[0].label !== '' && turvar[0].label !== 'Tidak ada');
  const header = (teks: string, span = 1) => ({ teks, span, angka: false });
  const baris: TabelDetail['baris'] = [];
  const labelKolomPertama = String(j0.labelvervar ?? '').trim() || 'Uraian';
  if (adaGrupTurvar) {
    baris.push({ header: true, sel: [header(''), ...turvar.map((tv) => header(tv.label, periode.length))] });
    baris.push({ header: true, sel: [header(labelKolomPertama), ...turvar.flatMap(() => periode.map((p) => header(p.label)))] });
  } else {
    baris.push({ header: true, sel: [header(labelKolomPertama), ...periode.map((p) => header(p.label))] });
  }
  for (const v of vervar) {
    baris.push({
      header: false,
      sel: [
        { teks: v.label, span: 1, angka: false },
        ...turvar.flatMap((tv) =>
          periode.map((p) => {
            const nilai = konten[`${v.val}${varId}${tv.val}${p.th.val}${p.tt.val}`];
            return typeof nilai === 'number'
              ? { teks: formatAngka(nilai, desimal), span: 1, angka: true, nilai }
              : { teks: '–', span: 1, angka: true };
          }),
        ),
      ],
    });
  }

  const kolom = turvar.length * periode.length;
  const tahunAkhir = Math.max(...daftarTh.map((t) => Number(t.th)).filter(Number.isFinite));
  return {
    id: `d${varId}`,
    judul: String(info.label ?? '').trim(),
    subjekId: `d${info.subj ?? ''}`,
    subjek: String(info.subj ?? '').trim(),
    diperbarui: tanggal(j0.last_update),
    ukuran: '',
    periode: `Data sampai ${tahunAkhir}`,
    lebar: [170, ...Array.from({ length: kolom }, () => 92)],
    baris,
    satuan: String(info.unit ?? '').trim() || undefined,
    formatAngka: desimal > 0 ? `#,##0.${'0'.repeat(desimal)}` : '#,##0',
    catatan: teks(info.note, 400) || undefined,
  };
}

// ---------- Indikator (data dinamis) ----------
// Endpoint "indicators" BPS tidak mendukung level kabupaten, jadi indikator disusun dari variabel data dinamis.
// Spesifikasi di bawah dipilih lewat scripts/bps-explore.mjs. Indikator yang belum punya variabel di
// WebAPI Konawe (jumlah penduduk terbaru, TPT, NTP) sengaja tidak ditampilkan agar tidak memakai data palsu.

type Spec = {
  id: string;
  judul: string;
  varId: number;
  /** Id vertical variable baris yang diambil (mis. 4 = "Persentase penduduk miskin"). */
  vervar: number;
  /** Id derived variable (turvar); 0 = "Tidak ada". */
  turvar?: number;
  satuan: string;
  kategori: string;
  definisi: string;
  ikon: string;
  /** "bulanan": nilai per bulan (turtahun 1..12); "tahunan": satu nilai per tahun (turtahun 0). */
  periodik: 'tahunan' | 'bulanan';
};

const SPEC_INDIKATOR: Spec[] = [
  {
    id: 'ipm',
    judul: 'Indeks Pembangunan Manusia (IPM)',
    varId: 201,
    vervar: 1,
    satuan: 'Indeks',
    kategori: 'Sosial dan Kependudukan',
    definisi:
      'Ukuran capaian pembangunan manusia berbasis tiga dimensi dasar: umur panjang dan hidup sehat, pengetahuan, dan standar hidup layak.',
    ikon: 'ribbon',
    periodik: 'tahunan',
  },
  {
    id: 'kemiskinan',
    judul: 'Persentase Penduduk Miskin',
    varId: 170,
    vervar: 4,
    satuan: 'Persen',
    kategori: 'Sosial dan Kependudukan',
    definisi:
      'Persentase penduduk yang memiliki rata-rata pengeluaran per kapita per bulan di bawah Garis Kemiskinan.',
    ikon: 'heart',
    periodik: 'tahunan',
  },
  {
    id: 'pertumbuhan',
    judul: 'Laju Pertumbuhan Ekonomi',
    varId: 63,
    vervar: 18,
    satuan: 'Persen',
    kategori: 'Ekonomi dan Perdagangan',
    definisi: 'Laju pertumbuhan PDRB Kabupaten Konawe atas dasar harga konstan 2010 (total semua lapangan usaha).',
    ikon: 'trending-up',
    periodik: 'tahunan',
  },
  // TPT kabupaten tidak dipublikasikan di WebAPI; TPAK (Sakernas) tersedia per jenis kelamin (turvar 163/164).
  {
    id: 'tpak-l',
    judul: 'TPAK Laki-laki',
    varId: 235,
    vervar: 1,
    turvar: 163,
    satuan: 'Persen',
    kategori: 'Ketenagakerjaan',
    definisi: 'Tingkat Partisipasi Angkatan Kerja: persentase angkatan kerja terhadap penduduk usia kerja, laki-laki.',
    ikon: 'briefcase',
    periodik: 'tahunan',
  },
  {
    id: 'tpak-p',
    judul: 'TPAK Perempuan',
    varId: 235,
    vervar: 1,
    turvar: 164,
    satuan: 'Persen',
    kategori: 'Ketenagakerjaan',
    definisi: 'Tingkat Partisipasi Angkatan Kerja: persentase angkatan kerja terhadap penduduk usia kerja, perempuan.',
    ikon: 'briefcase',
    periodik: 'tahunan',
  },
  {
    id: 'inflasi',
    judul: 'Inflasi Bulanan (month to month)',
    varId: 196,
    vervar: 1,
    satuan: 'Persen',
    kategori: 'Harga',
    definisi: 'Perubahan Indeks Harga Konsumen (2022=100) Kabupaten Konawe, kelompok umum, dibanding bulan sebelumnya.',
    ikon: 'pricetag',
    periodik: 'bulanan',
  },
];

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const TITIK_TREN = 6;

const formatAngka = (n: number, desimal: number) =>
  n.toLocaleString('id-ID', { minimumFractionDigits: desimal, maximumFractionDigits: desimal });

/** BPS membatasi parameter `th` maksimal 3 tahun per permintaan. */
const potong3 = <T,>(a: T[]) => {
  const out: T[][] = [];
  for (let i = 0; i < a.length; i += 3) out.push(a.slice(i, i + 3));
  return out;
};

async function muatIndikator(spec: Spec): Promise<Indikator | undefined> {
  const thJson = await request(`/list/model/th/domain/${domain()}/var/${spec.varId}`);
  const periode: { th_id: number; th: string }[] = Array.isArray(thJson.data) ? (thJson.data[1] ?? thJson.data) : [];
  // Ambil tahun terbaru; indikator bulanan butuh 2 tahun agar tren 6 bulan selalu terisi.
  const dipakai = [...periode].sort((a, b) => b.th_id - a.th_id).slice(0, spec.periodik === 'bulanan' ? 2 : 6);
  if (dipakai.length === 0) return undefined;

  const hasil = await Promise.all(
    potong3(dipakai.map((p) => p.th_id)).map((ids) =>
      request(`/list/model/data/domain/${domain()}/var/${spec.varId}/th/${ids.join(';')}`),
    ),
  );

  const nilaiPerThn = new Map<number, Raw>();
  let desimal = 2;
  for (const j of hasil) {
    desimal = Number(j.var?.[0]?.decimal ?? desimal) || desimal;
    for (const [kode, v] of Object.entries((j.datacontent ?? {}) as Raw)) {
      // Kode: vervar + var + turvar(0) + th + turth. Dicocokkan dari ujung kiri dengan awalan yang diketahui.
      const awalan = `${spec.vervar}${spec.varId}${spec.turvar ?? 0}`;
      if (!kode.startsWith(awalan) || typeof v !== 'number') continue;
      for (const p of dipakai) {
        const sisa = kode.slice(awalan.length);
        const thStr = String(p.th_id);
        if (!sisa.startsWith(thStr)) continue;
        const turth = Number(sisa.slice(thStr.length));
        const cur = nilaiPerThn.get(p.th_id) ?? {};
        cur[turth] = v;
        nilaiPerThn.set(p.th_id, cur);
        break;
      }
    }
  }

  const titik: (TrenPoint & { urut: number })[] = [];
  for (const p of dipakai) {
    const data = nilaiPerThn.get(p.th_id);
    if (!data) continue;
    if (spec.periodik === 'tahunan') {
      if (typeof data[0] === 'number') titik.push({ label: p.th, nilai: data[0], urut: p.th_id * 100 });
    } else {
      for (let b = 1; b <= 12; b++) {
        if (typeof data[b] === 'number') {
          titik.push({ label: `${BULAN[b - 1]} ${p.th.slice(2)}`, nilai: data[b], urut: p.th_id * 100 + b });
        }
      }
    }
  }
  titik.sort((a, b) => a.urut - b.urut);
  const tren = titik.slice(-TITIK_TREN).map(({ label, nilai }) => ({ label, nilai }));
  const akhir = tren[tren.length - 1];
  if (!akhir) return undefined;

  const labelAkhir = titik[titik.length - 1];
  const tahunAkhir = dipakai.find((p) => p.th_id === Math.floor(labelAkhir.urut / 100))?.th ?? '';
  return {
    id: spec.id,
    judul: spec.judul,
    nilai: formatAngka(akhir.nilai, desimal),
    satuan: spec.satuan,
    periode: spec.periodik === 'tahunan' ? akhir.label : `${BULAN_PENUH[labelAkhir.urut % 100 - 1]} ${tahunAkhir}`,
    kategori: spec.kategori,
    definisi: spec.definisi,
    tren,
    ikon: spec.ikon,
  };
}

const BULAN_PENUH = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

// ---------- Jumlah penduduk (SIMDASI / Kabupaten dalam Angka) ----------
// Variabel dinamis "Jumlah Penduduk" (var 35) berhenti di 2014, jadi pakai tabel SIMDASI 3.1.1
// (penduduk menurut kecamatan) dan ambil baris total Kab. Konawe (kode wilayah 7403000).

const SIMDASI = '/interoperabilitas/datasource/simdasi/id';
const WILAYAH = '7403000';
const SUBJEK_PENDUDUK = 519;
const KODE_TABEL_PENDUDUK = '3.1.1';

/** Angka format Indonesia ("267.139,0") jadi number. */
const angkaId = (s: string) => Number(s.replace(/\./g, '').replace(',', '.'));

async function muatPenduduk(): Promise<Indikator | undefined> {
  const daftar = await request(`${SIMDASI}/24/wilayah/${WILAYAH}/id_subjek/${SUBJEK_PENDUDUK}`);
  const tabel = ((daftar.data?.[1]?.data ?? []) as Raw[]).find((t) => t.kode_tabel === KODE_TABEL_PENDUDUK);
  if (!tabel) return undefined;
  const tahunTersedia = ([...(tabel.ketersediaan_tahun ?? [])] as number[]).sort((a, b) => a - b);
  const dipakai = tahunTersedia.slice(-TITIK_TREN);

  const titik = (
    await Promise.all(
      dipakai.map(async (tahun) => {
        const j = await request(`${SIMDASI}/25/wilayah/${WILAYAH}/tahun/${tahun}/id_tabel/${tabel.id_tabel}`);
        const d = j.data?.[1] as Raw | undefined;
        const kolom = Object.entries((d?.kolom ?? {}) as Raw).find(([, c]) => c.nama_variabel === 'Jumlah Penduduk');
        const baris = ((d?.data ?? []) as Raw[]).find((r) => String(r.kode_wilayah) === WILAYAH);
        const mentah = kolom && baris?.variables?.[kolom[0]]?.value;
        if (typeof mentah !== 'string') return undefined;
        let jiwa = angkaId(mentah);
        // Beberapa tahun dicatat dalam ribu jiwa ("267,1"), lainnya dalam jiwa. Penduduk Konawe > 100 ribu.
        if (jiwa < 10_000) jiwa *= 1000;
        return { label: String(tahun), nilai: Math.round(jiwa) };
      }),
    )
  ).filter((x): x is TrenPoint => x !== undefined);

  const akhir = titik[titik.length - 1];
  if (!akhir) return undefined;
  return {
    id: 'penduduk',
    judul: 'Jumlah Penduduk Kabupaten Konawe',
    nilai: formatAngka(akhir.nilai, 0),
    satuan: 'Jiwa',
    periode: akhir.label,
    kategori: 'Sosial dan Kependudukan',
    definisi: 'Banyaknya penduduk yang bertempat tinggal di wilayah Kabupaten Konawe (Kabupaten dalam Angka).',
    tren: titik,
    ikon: 'people',
  };
}

let cacheIndikator: Promise<Indikator[]> | undefined;
const getIndikator = () => {
  cacheIndikator ??= Promise.all([muatPenduduk(), ...SPEC_INDIKATOR.map((s) => muatIndikator(s))]).then(
    (r) => r.filter((x): x is Indikator => x !== undefined),
  );
  // Jangan simpan kegagalan: percobaan berikutnya (reload) harus mengulang.
  cacheIndikator.catch(() => {
    cacheIndikator = undefined;
  });
  return cacheIndikator;
};

// ---------- DataSource ----------

export const apiSource: DataSource = {
  nama: 'api',
  getIndikator,
  getIndikatorById: async (id) => (await getIndikator()).find((x) => x.id === id),
  getPublikasi: async () => (await listAll('publication', {}, 5)).map(mapPublikasi),
  getTabelKategori,
  getTabelBySubjek,
  getTabelDetail,
  getInfografis: async () => (await listAll('infographic', {}, 5)).map(mapInfografis),
  getBrs: async () => (await listAll('pressrelease', {}, 5)).map(mapBrs),
  getBerita: async () => (await listAll('news', {}, 3)).map(mapBerita),
  getJadwalRilis: async () => {
    const semua = (await listAll('schedule', {}, 3)).map(mapJadwal);
    // Cegah duplikat bila halaman berikutnya mengulang isi halaman pertama; terbaru di atas.
    return [...new Map(semua.map((j) => [j.id, j])).values()].sort((a, b) => b.tanggal.localeCompare(a.tanggal));
  },
  // Tidak tersedia di WebAPI BPS.
  getKontak: () => mockSource.getKontak(),
};
