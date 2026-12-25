import { Alert, Linking, Platform } from 'react-native';
import { env } from '@/config/env';
import { colors } from '@/theme';
import type { TabelDetail } from '@/types';

/** Dialog konfirmasi sebelum berkas dibuat/diunduh. true = pengguna menekan "Unduh". */
export function konfirmasiUnduh(namaBerkas: string): Promise<boolean> {
  const pesan = `File "${namaBerkas}" akan disiapkan, lalu Anda bisa menyimpannya atau membukanya di aplikasi lain.`;
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`Unduh file Excel?\n\n${pesan}`));
  return new Promise((selesai) => {
    Alert.alert(
      'Unduh file Excel?',
      pesan,
      [
        { text: 'Batal', style: 'cancel', onPress: () => selesai(false) },
        { text: 'Unduh', onPress: () => selesai(true) },
      ],
      { cancelable: true, onDismiss: () => selesai(false) },
    );
  });
}

/** Nama berkas aman untuk semua sistem berkas, tanpa spasi. */
export function namaBerkasAman(judul: string, ekstensi = 'xlsx') {
  const dasar = judul
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 60);
  return `${dasar || 'Tabel_BPS_Konawe'}.${ekstensi}`;
}

const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Menyusun tabel (judul, header bertingkat, angka asli, sumber) jadi berkas .xlsx. */
export async function buatXlsx(t: TabelDetail): Promise<ArrayBuffer> {
  const { default: tulisExcel } = await import('write-excel-file/universal-single-thread');
  const jumlahKolom = t.lebar.length;
  const isi = (...c: (object | null)[]) => c;
  const gabung = (nilai: string, span: number, gaya: object) => [{ value: nilai, columnSpan: span, ...gaya }, ...Array<null>(Math.max(0, span - 1)).fill(null)];

  const baris: (object | null)[][] = [];
  baris.push(gabung(t.judul, jumlahKolom, { fontWeight: 'bold', fontSize: 13, textColor: colors.primary800 }));
  const keterangan = [t.subjek, t.satuan ? `Satuan: ${t.satuan}` : '', t.periode ?? ''].filter(Boolean).join('  |  ');
  if (keterangan) baris.push(gabung(keterangan, jumlahKolom, { textColor: colors.muted }));
  baris.push(isi());

  for (const b of t.baris) {
    const sel: (object | null)[] = [];
    for (const s of b.sel) {
      if (b.header) {
        sel.push(...gabung(s.teks, s.span, { fontWeight: 'bold', align: 'center', alignVertical: 'center', textColor: '#FFFFFF', backgroundColor: colors.primary700 }));
      } else if (typeof s.nilai === 'number') {
        sel.push({ value: s.nilai, type: Number, format: t.formatAngka ?? '#,##0', align: 'right' });
      } else {
        sel.push({ value: s.teks, align: s.angka ? 'right' : 'left' });
      }
      if (!b.header && s.span > 1) sel.push(...Array<null>(s.span - 1).fill(null));
    }
    baris.push(sel);
  }

  baris.push(isi());
  baris.push(gabung(env.demo ? 'Demo portofolio, data contoh, bukan data resmi BPS' : 'Sumber: BPS Kabupaten Konawe (diunduh lewat aplikasi SI LAIKA)', jumlahKolom, { textColor: colors.muted, fontSize: 9 }));
  if (t.catatan) baris.push(gabung(t.catatan, jumlahKolom, { textColor: colors.muted, fontSize: 9, wrap: true }));

  const kolom = t.lebar.map((w, i) => ({ width: i === 0 ? Math.max(18, Math.round(w / 6.5)) : Math.max(12, Math.round(w / 7)) }));
  return tulisExcel(baris, { columns: kolom, stickyRowsCount: 0, sheet: 'Data' }).toArrayBuffer();
}

/** Menyimpan berkas ke cache lalu membuka lembar bagikan (simpan/kirim). Di web: unduhan langsung. */
export async function simpanDanBagikan(namaBerkas: string, data: ArrayBuffer | string, mime = MIME_XLSX) {
  if (Platform.OS === 'web') {
    if (typeof data === 'string') {
      await Linking.openURL(data);
      return;
    }
    const url = URL.createObjectURL(new Blob([data], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = namaBerkas;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return;
  }
  const { File, Paths } = await import('expo-file-system');
  const Sharing = await import('expo-sharing');
  let berkas: InstanceType<typeof File>;
  if (typeof data === 'string') {
    // `data` berupa URL: unduh dulu ke cache.
    berkas = await File.downloadFileAsync(data, new File(Paths.cache, namaBerkas), { idempotent: true });
  } else {
    berkas = new File(Paths.cache, namaBerkas);
    if (berkas.exists) berkas.delete();
    berkas.create();
    berkas.write(new Uint8Array(data));
  }
  if (!(await Sharing.isAvailableAsync())) {
    Alert.alert('Tidak bisa dibagikan', 'Perangkat ini tidak mendukung menyimpan atau membagikan berkas.');
    return;
  }
  await Sharing.shareAsync(berkas.uri, { mimeType: mime, dialogTitle: 'Simpan atau bagikan tabel', UTI: 'org.openxmlformats.spreadsheetml.sheet' });
}
