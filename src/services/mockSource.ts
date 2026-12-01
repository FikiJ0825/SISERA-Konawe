import * as mock from '@/data/mock';
import type { DataSource } from './dataSource';

// Jeda kecil agar state loading terlihat dan perilakunya mirip pemanggilan jaringan.
const tunda = <T>(nilai: T, ms = 250) => new Promise<T>((resolve) => setTimeout(() => resolve(nilai), ms));

export const mockSource: DataSource = {
  nama: 'mock',
  getIndikator: () => tunda(mock.indikator),
  getIndikatorById: (id) => tunda(mock.indikator.find((x) => x.id === id)),
  getPublikasi: () => tunda(mock.publikasi),
  getTabelKategori: () => tunda(mock.tabelKategori),
  getTabelBySubjek: (subjekId) =>
    tunda({
      nama: mock.tabelKategori.flatMap((k) => k.subjek).find((s) => s.id === subjekId)?.nama ?? '',
      tabel: mock.tabelContoh.filter((t) => t.subjekId === subjekId),
    }),
  getTabelDetail: (id) => {
    const item = mock.tabelContoh.find((t) => t.id === id);
    if (!item) return tunda(undefined);
    return tunda({
      ...item,
      subjek: '',
      lebar: [90, 110],
      baris: [
        { header: true, sel: [{ teks: 'Tahun', span: 1, angka: false }, { teks: 'Nilai (contoh)', span: 1, angka: false }] },
        { header: false, sel: [{ teks: '2023', span: 1, angka: false }, { teks: '100', span: 1, angka: true }] },
        { header: false, sel: [{ teks: '2024', span: 1, angka: false }, { teks: '110', span: 1, angka: true }] },
      ],
    });
  },
  getInfografis: () => tunda(mock.infografis),
  getBrs: () => tunda(mock.brs),
  getBerita: () => tunda(mock.berita),
  getJadwalRilis: () => tunda(mock.jadwalRilis),
  getKontak: () => tunda(mock.kontak),
};
