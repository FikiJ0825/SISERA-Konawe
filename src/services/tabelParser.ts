import type { TabelBaris, TabelSel } from '@/types';

/**
 * Mengubah HTML tabel statistik BPS menjadi struktur sederhana yang bisa digambar dengan View.
 * Ada dua bentuk HTML: tabel baru (<table class="excel">) dan tabel lama hasil ekspor Excel
 * (dokumen HTML utuh dengan <style>, komentar kondisional, dan baris tersembunyi).
 */

const ENTITAS: Record<string, string> = {
  nbsp: ' ',
  amp: '&',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  ndash: '–',
  mdash: '—',
};

const decode = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_m, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITAS[n.toLowerCase()] ?? m);

const bersihkanSel = (html: string) =>
  decode(
    html
      // Teks Inggris (miring) setelah <br> pada judul kolom tabel baru dibuang.
      .replace(/<br\s*\/?>\s*<i>[\s\S]*?<\/i>/gi, '')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]*>/g, ''),
  )
    .replace(/\s+/g, ' ')
    .trim();

/** Angka format Indonesia/umum: "1.234,5", "12,3", "-", "45%". Tahun (mis. 2015) dianggap label, bukan angka. */
const POLA_ANGKA = /^[-–+]?\s?\d[\d.,\s]*%?$|^[-–]$/;
const POLA_TAHUN = /^(19|20)\d{2}$/;
const adalahAngka = (t: string) => t !== '' && !POLA_TAHUN.test(t) && POLA_ANGKA.test(t);

const attr = (tag: string, nama: string) => {
  const m = tag.match(new RegExp(`${nama}\\s*=\\s*["']?(\\d+)`, 'i'));
  return m ? Math.max(1, Number(m[1])) : 1;
};

type SelMentah = { teks: string; colSpan: number };

export function parseTabelBps(html: string): { lebar: number[]; baris: TabelBaris[] } {
  let h = html;
  const body = h.search(/<body/i);
  if (body >= 0) h = h.slice(body);
  h = h
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<!\[[^\]]*\]>/g, '')
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, '');

  // Ratakan rowspan: sel rowspan diulang (kosong) di baris bawahnya agar kolom tetap sejajar.
  const sisaRowspan = new Map<number, { sisa: number; colSpan: number }>();
  const grid: SelMentah[][] = [];

  for (const mRow of h.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi)) {
    if (/display\s*:\s*none/i.test(mRow[1])) continue;
    const baris: SelMentah[] = [];
    let kol = 0;
    const isiSelKosong = () => {
      // Tutup kolom yang masih ditempati rowspan dari baris atas.
      let sisa = sisaRowspan.get(kol);
      while (sisa) {
        baris.push({ teks: '', colSpan: sisa.colSpan });
        sisa.sisa -= 1;
        if (sisa.sisa <= 0) sisaRowspan.delete(kol);
        kol += sisa.colSpan;
        sisa = sisaRowspan.get(kol);
      }
    };
    for (const mSel of mRow[2].matchAll(/<(td|th)\b([^>]*)>([\s\S]*?)(?=<\/\1>|<t[dh]\b|$)/gi)) {
      isiSelKosong();
      const colSpan = attr(mSel[2], 'colspan');
      const rowSpan = attr(mSel[2], 'rowspan');
      baris.push({ teks: bersihkanSel(mSel[3]), colSpan });
      if (rowSpan > 1) sisaRowspan.set(kol, { sisa: rowSpan - 1, colSpan });
      kol += colSpan;
    }
    isiSelKosong();
    if (baris.length > 0) grid.push(baris);
  }

  const jumlahKolom = Math.max(1, ...grid.map((r) => r.reduce((n, s) => n + s.colSpan, 0)));

  // Buang baris kosong total, dan sel kosong di ujung kanan.
  const bersih = grid.filter((r) => r.some((s) => s.teks !== ''));

  // Baris judul tabel (satu sel selebar tabel di paling atas) dibuang: judul sudah tampil di header layar.
  if (bersih.length > 1 && jumlahKolom > 1 && bersih[0][0].teks !== '' && bersih[0].filter((s) => s.teks !== '').length === 1) {
    bersih.shift();
  }

  // Baris header: baris-baris awal yang hampir tidak berisi angka (maks 4).
  let jumlahHeader = 0;
  for (const r of bersih.slice(0, 4)) {
    const terisi = r.filter((s) => s.teks !== '');
    const angka = terisi.filter((s) => adalahAngka(s.teks)).length;
    if (terisi.length > 1 && angka / terisi.length <= 0.3) jumlahHeader += 1;
    else break;
  }

  // Lebar kolom dari teks terpanjang pada sel yang tidak digabung.
  const panjang = Array<number>(jumlahKolom).fill(0);
  for (const r of bersih) {
    let k = 0;
    for (const s of r) {
      if (s.colSpan === 1 && k < jumlahKolom) panjang[k] = Math.max(panjang[k], Math.min(s.teks.length, 42));
      k += s.colSpan;
    }
  }
  const lebar = panjang.map((p) => Math.min(190, Math.max(56, p * 7.2 + 20)));

  const baris: TabelBaris[] = bersih.map((r, i) => {
    const sel: TabelSel[] = r.map((s) => ({ teks: s.teks, span: s.colSpan, angka: adalahAngka(s.teks) }));
    // Sel panjang yang menempati seluruh lebar (catatan kaki, sumber) tampil sebagai teks penuh.
    return { header: i < jumlahHeader, sel };
  });

  return { lebar, baris };
}
