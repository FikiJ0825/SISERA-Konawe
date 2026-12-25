// Notifikasi OS SI LAIKA (expo-notifications):
// - Push "data baru" dari server (Supabase Edge Function notify-new-data). Butuh build sendiri (APK), tidak di Expo Go.
// - Pengingat harian lokal (dijadwalkan di perangkat). Jalan juga di Expo Go.
// Nada khas: assets/sounds/silaika_notif.wav (didaftarkan di plugin expo-notifications, app.json).
// Di Android, nada terikat pada channel dan TIDAK bisa diubah setelah channel dibuat di HP:
// bila nada diganti, naikkan versi id channel (mis. data-baru-v2) di sini DAN di Edge Function.
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { env } from '@/config/env';

export const CHANNEL_DATA = 'data-baru';
export const CHANNEL_PENGINGAT = 'pengingat';
const ID_PENGINGAT = 'silaika-pengingat-harian';
const NADA = 'silaika_notif.wav';

export const isExpoGo = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
const didukung = Platform.OS === 'android' || Platform.OS === 'ios';

/** Push jarak jauh hanya ada di build sendiri (APK/IPA) pada perangkat fisik. */
export const pushTersedia = didukung && !isExpoGo && Device.isDevice;
/** Notifikasi lokal terjadwal tersedia di Android/iOS, termasuk Expo Go. */
export const pengingatTersedia = didukung;

/** Nada khusus hanya ada di build sendiri; Expo Go memakai nada bawaan. */
const nada = isExpoGo ? undefined : NADA;

/** Rute yang boleh dibuka dari notifikasi (data dari server tidak dipercaya begitu saja). */
const RUTE_DIIZINKAN = ['/publikasi', '/brs', '/infografis', '/notifikasi'] as const;
export type RuteNotif = (typeof RUTE_DIIZINKAN)[number];
export const ruteDariNotif = (data: unknown): RuteNotif | undefined => {
  const href = (data as { href?: unknown } | null)?.href;
  return RUTE_DIIZINKAN.find((r) => r === href);
};

let siap = false;
/** Pasang handler tampilan dan channel Android. Aman dipanggil berkali-kali. */
export async function siapkanNotifikasi() {
  if (!didukung || siap) return;
  siap = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_DATA, {
      name: 'Data baru BPS',
      description: 'Publikasi, Berita Resmi Statistik, dan infografis baru BPS Kabupaten Konawe',
      importance: Notifications.AndroidImportance.HIGH,
      sound: nada,
      vibrationPattern: [0, 180, 120, 180],
      lightColor: '#1E73BE',
    });
    await Notifications.setNotificationChannelAsync(CHANNEL_PENGINGAT, {
      name: 'Pengingat harian',
      description: 'Pengingat untuk melihat data statistik terbaru',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: nada,
    });
  }
}

/** Minta izin notifikasi. `tanya=false` hanya memeriksa tanpa memunculkan dialog. */
export async function izinNotifikasi(tanya: boolean): Promise<boolean> {
  if (!didukung) return false;
  const kini = await Notifications.getPermissionsAsync();
  if (kini.granted) return true;
  if (!tanya || !kini.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

// ---------- Push data baru ----------

async function rpc(nama: string, body: Record<string, string>) {
  if (!env.supabaseUrl || !env.supabaseAnonKey) throw new Error('Supabase belum dikonfigurasi');
  const res = await fetch(`${env.supabaseUrl}/rest/v1/rpc/${nama}`, {
    method: 'POST',
    headers: {
      apikey: env.supabaseAnonKey,
      Authorization: `Bearer ${env.supabaseAnonKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Gagal ${nama} (${res.status})`);
}

async function ambilToken() {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
}

/** Daftarkan perangkat ini untuk menerima push data baru. Mengembalikan false bila izin ditolak. */
export async function daftarkanPush(tanya: boolean): Promise<boolean> {
  if (!pushTersedia) return false;
  await siapkanNotifikasi();
  if (!(await izinNotifikasi(tanya))) return false;
  await rpc('register_device', { p_token: await ambilToken(), p_platform: Platform.OS });
  return true;
}

/** Berhenti menerima push data baru di perangkat ini. */
export async function hapusPush() {
  if (!pushTersedia) return;
  await rpc('unregister_device', { p_token: await ambilToken() });
}

// ---------- Pengingat harian lokal ----------

export const JAM_PENGINGAT = { jam: 9, menit: 0 };

export async function aktifkanPengingat(tanya: boolean): Promise<boolean> {
  if (!pengingatTersedia) return false;
  await siapkanNotifikasi();
  if (!(await izinNotifikasi(tanya))) return false;
  await Notifications.cancelScheduledNotificationAsync(ID_PENGINGAT).catch(() => {});
  await Notifications.scheduleNotificationAsync({
    identifier: ID_PENGINGAT,
    content: {
      title: 'SI LAIKA',
      body: 'Lihat publikasi, BRS, dan indikator statistik terbaru Kabupaten Konawe hari ini.',
      sound: nada ?? true,
      data: { href: '/notifikasi' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: JAM_PENGINGAT.jam,
      minute: JAM_PENGINGAT.menit,
      channelId: CHANNEL_PENGINGAT,
    },
  });
  return true;
}

export async function matikanPengingat() {
  if (!pengingatTersedia) return;
  await Notifications.cancelScheduledNotificationAsync(ID_PENGINGAT).catch(() => {});
}
