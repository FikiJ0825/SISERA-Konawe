// Konfigurasi sumber data. Semua variabel EXPO_PUBLIC_* terbaca publik di dalam app,
// jadi JANGAN pernah menaruh API key BPS di sini. Key disimpan di server proxy (mis. Supabase Edge Function).

export type DataSourceKind = 'mock' | 'api';

const raw = process.env.EXPO_PUBLIC_DATA_SOURCE;

/** Versi web portofolio: data contoh saja, tanpa server dan tanpa nomor layanan BPS. */
const demo = process.env.EXPO_PUBLIC_DEMO === 'true';

export const env = {
  demo,
  dataSource: (!demo && raw === 'api' ? 'api' : 'mock') as DataSourceKind,
  /** URL proxy/backend yang meneruskan permintaan ke WebAPI BPS. Kosong = belum dipasang. */
  apiBaseUrl: demo ? '' : (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').replace(/\/$/, ''),
  /** Kode wilayah BPS untuk Kab. Konawe. Verifikasi lewat endpoint daftar domain WebAPI BPS. */
  domainCode: process.env.EXPO_PUBLIC_BPS_DOMAIN_CODE ?? '',
  /** Kunci anon Supabase (publik by design) untuk memanggil Edge Function proxy. */
  supabaseAnonKey: demo ? '' : (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? ''),
  /** URL project Supabase. Bila kosong, diambil dari URL proxy (https://<ref>.supabase.co/functions/v1/...). */
  supabaseUrl: demo
    ? ''
    : (
        process.env.EXPO_PUBLIC_SUPABASE_URL ||
        (process.env.EXPO_PUBLIC_API_BASE_URL ?? '').match(/^https:\/\/[a-z0-9-]+\.supabase\.co/)?.[0] ||
        ''
      ).replace(/\/$/, ''),
  /** Nomor WhatsApp layanan BPS Konawe (Walistik dan admin konsultasi), format internasional tanpa + atau spasi. */
  waNumber: demo ? '' : (process.env.EXPO_PUBLIC_WA_NUMBER ?? '6282211117403').replace(/\D/g, ''),
  namaWilayah: 'Kab. Konawe',
  namaApp: 'SI LAIKA',
};
