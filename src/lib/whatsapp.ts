import { Alert, Linking } from 'react-native';
import { pesanDemo } from '@/components/PesanDemo';
import { env } from '@/config/env';

/** Membuka chat WhatsApp ke nomor layanan BPS Konawe dengan teks awal. */
export async function bukaWhatsApp(pesan: string) {
  if (env.demo) {
    pesanDemo('Di versi demo, pesan WhatsApp ke layanan BPS tidak dikirim.');
    return;
  }
  if (!env.waNumber) {
    Alert.alert('Nomor belum diatur', 'Nomor WhatsApp layanan belum dikonfigurasi.');
    return;
  }
  const url = `https://wa.me/${env.waNumber}?text=${encodeURIComponent(pesan)}`;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('WhatsApp tidak bisa dibuka', 'Pastikan WhatsApp terpasang di perangkat ini.');
  }
}
