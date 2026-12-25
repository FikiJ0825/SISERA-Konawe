/**
 * Libur nasional dan cuti bersama (SKB 3 Menteri). Perbarui tiap tahun.
 * 2027: SKB No. 1205/2026, 3/2026, 2/2026
 *   https://www.setneg.go.id/baca/index/inilah_skb_3_menteri_libur_nasional_dan_cuti_bersama_2027
 * 2026: hanya sisa tahun (Natal), SKB No. 1497/2025, 2/2025, 5/2025.
 * Kunci: YYYY-MM-DD.
 */
export const HARI_LIBUR: Record<string, string> = {
  '2026-12-24': 'Cuti bersama Natal',
  '2026-12-25': 'Hari Raya Natal',

  '2027-01-01': 'Tahun Baru Masehi',
  '2027-01-05': 'Isra Mikraj Nabi Muhammad SAW',
  '2027-02-05': 'Cuti bersama Tahun Baru Imlek',
  '2027-02-06': 'Tahun Baru Imlek',
  '2027-03-08': 'Hari Suci Nyepi',
  '2027-03-09': 'Cuti bersama Idulfitri',
  '2027-03-10': 'Hari Raya Idulfitri',
  '2027-03-11': 'Hari Raya Idulfitri',
  '2027-03-12': 'Cuti bersama Idulfitri',
  '2027-03-15': 'Cuti bersama Idulfitri',
  '2027-03-25': 'Cuti bersama Wafat Yesus Kristus',
  '2027-03-26': 'Wafat Yesus Kristus',
  '2027-03-28': 'Hari Raya Paskah',
  '2027-05-01': 'Hari Buruh Internasional',
  '2027-05-06': 'Kenaikan Yesus Kristus',
  '2027-05-17': 'Hari Raya Iduladha',
  '2027-05-18': 'Cuti bersama Iduladha',
  '2027-05-19': 'Cuti bersama Waisak',
  '2027-05-20': 'Hari Raya Waisak',
  '2027-06-01': 'Hari Lahir Pancasila',
  '2027-06-06': 'Tahun Baru Islam 1449 H',
  '2027-08-15': 'Maulid Nabi Muhammad SAW',
  '2027-08-17': 'Proklamasi Kemerdekaan RI',
  '2027-12-24': 'Cuti bersama Natal',
  '2027-12-25': 'Hari Raya Natal',
  '2027-12-26': 'Isra Mikraj Nabi Muhammad SAW',
};

/** Tahun yang daftar liburnya sudah tersedia. */
export const TAHUN_TERSEDIA = new Set(Object.keys(HARI_LIBUR).map((k) => Number(k.slice(0, 4))));

export function namaLibur(d: Date): string | undefined {
  const dua = (n: number) => String(n).padStart(2, '0');
  return HARI_LIBUR[`${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`];
}
