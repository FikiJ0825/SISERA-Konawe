import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import * as Updates from 'expo-updates';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { env } from '@/config/env';
import {
  aktifkanPengingat,
  daftarkanPush,
  hapusPush,
  matikanPengingat,
  pengingatTersedia,
  pushTersedia,
  ruteDariNotif,
  siapkanNotifikasi,
} from '@/lib/pushNotifikasi';
import { dataSource } from '@/services';

const KEY_ITEMS = 'silaika:notif-items';
const KEY_SEEN = 'silaika:notif-seen';
const KEY_PUSH = 'silaika:push-aktif';
const KEY_PENGINGAT = 'silaika:pengingat-aktif';
const MAKS_ITEM = 50;
const JEDA_CEK_MS = 30 * 60 * 1000;

export type Notif = {
  id: string;
  jenis: 'data' | 'aplikasi' | 'info';
  judul: string;
  isi?: string;
  /** epoch ms */
  waktu: number;
  dibaca: boolean;
  /** Tujuan saat diketuk (rute app). */
  href?: '/publikasi' | '/brs' | '/infografis';
};

type Ctx = {
  items: Notif[];
  belumDibaca: number;
  updateTersedia: boolean;
  tandaiDibaca: (id?: string) => void;
  hapusSemua: () => void;
  perbaruiAplikasi: () => Promise<void>;
  /** Push data baru dari server (hanya build sendiri, bukan Expo Go). */
  pushAktif: boolean;
  /** Pengingat harian lokal. */
  pengingatAktif: boolean;
  /** Mengembalikan false bila izin notifikasi ditolak. Melempar error bila gagal jaringan. */
  aturPush: (aktif: boolean) => Promise<boolean>;
  aturPengingat: (aktif: boolean) => Promise<boolean>;
};

const NotifContext = createContext<Ctx>({
  items: [],
  belumDibaca: 0,
  updateTersedia: false,
  tandaiDibaca: () => {},
  hapusSemua: () => {},
  perbaruiAplikasi: async () => {},
  pushAktif: false,
  pengingatAktif: false,
  aturPush: async () => false,
  aturPengingat: async () => false,
});

export function NotifikasiProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Notif[]>([]);
  const [updateTersedia, setUpdateTersedia] = useState(false);
  const siap = useRef(false);
  const terakhirCek = useRef(0);
  const itemsRef = useRef<Notif[]>([]);

  const simpan = useCallback((next: Notif[]) => {
    itemsRef.current = next;
    setItems(next);
    AsyncStorage.setItem(KEY_ITEMS, JSON.stringify(next)).catch(() => {});
  }, []);

  const tambah = useCallback(
    (baru: Notif[]) => {
      const ada = new Set(itemsRef.current.map((n) => n.id));
      const unik = baru.filter((n) => !ada.has(n.id));
      if (unik.length) simpan([...unik, ...itemsRef.current].slice(0, MAKS_ITEM));
    },
    [simpan],
  );

  /** Bandingkan publikasi, BRS, dan infografis terbaru dengan yang pernah dilihat. */
  const cekData = useCallback(async () => {
    // Data contoh (mock) bukan data resmi, jadi tidak memicu notifikasi.
    if (env.dataSource !== 'api') return;
    try {
      const [pub, brs, info] = await Promise.all([dataSource.getPublikasi(), dataSource.getBrs(), dataSource.getInfografis()]);
      const kini = [
        ...pub.slice(0, 20).map((p) => ({ id: `pub:${p.id}`, jenis: 'data' as const, judul: 'Publikasi baru', isi: p.judul, href: '/publikasi' as const })),
        ...brs.slice(0, 20).map((b) => ({ id: `brs:${b.id}`, jenis: 'data' as const, judul: 'Berita Resmi Statistik baru', isi: b.judul, href: '/brs' as const })),
        ...info.slice(0, 20).map((i) => ({ id: `info:${i.id}`, jenis: 'data' as const, judul: 'Infografis baru', isi: i.judul, href: '/infografis' as const })),
      ];
      const raw = await AsyncStorage.getItem(KEY_SEEN);
      const seen = new Set<string>(raw ? (JSON.parse(raw) as string[]) : []);
      const pertama = raw === null;
      const baru = kini.filter((k) => !seen.has(k.id));
      kini.forEach((k) => seen.add(k.id));
      await AsyncStorage.setItem(KEY_SEEN, JSON.stringify([...seen].slice(-300)));
      // Pemakaian pertama: jadikan data yang ada sebagai acuan, jangan membanjiri notifikasi.
      if (!pertama && baru.length) {
        const sekarang = Date.now();
        tambah(baru.slice(0, 10).map((b, i) => ({ ...b, waktu: sekarang - i, dibaca: false })));
      }
    } catch {
      /* jaringan bermasalah: coba lagi di pengecekan berikutnya */
    }
  }, [tambah]);

  /** Pembaruan OTA (expo-updates). Hanya aktif di build rilis, bukan Expo Go / mode pengembangan. */
  const cekAplikasi = useCallback(async () => {
    if (__DEV__ || !Updates.isEnabled) return;
    try {
      const r = await Updates.checkForUpdateAsync();
      if (r.isAvailable) {
        setUpdateTersedia(true);
        const id = `update:${r.manifest?.id ?? 'baru'}`;
        tambah([{ id, jenis: 'aplikasi', judul: 'Pembaruan aplikasi tersedia', isi: 'Ketuk "Perbarui sekarang" untuk memasang versi terbaru.', waktu: Date.now(), dibaca: false }]);
      }
    } catch {
      /* abaikan */
    }
  }, [tambah]);

  const cekSemua = useCallback(() => {
    if (Date.now() - terakhirCek.current < JEDA_CEK_MS) return;
    terakhirCek.current = Date.now();
    cekData();
    cekAplikasi();
  }, [cekData, cekAplikasi]);

  useEffect(() => {
    AsyncStorage.getItem(KEY_ITEMS)
      .then((v) => {
        const muat = v ? (JSON.parse(v) as Notif[]) : [];
        itemsRef.current = muat;
        setItems(muat);
        if (!v) {
          tambah([{ id: 'selamat-datang', jenis: 'info', judul: 'Selamat datang di SI LAIKA', isi: 'Anda akan diberi tahu di sini saat ada publikasi, BRS, infografis baru, atau pembaruan aplikasi.', waktu: Date.now(), dibaca: false }]);
        }
      })
      .catch(() => {})
      .finally(() => {
        siap.current = true;
        cekSemua();
      });
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active' && siap.current) cekSemua();
    });
    return () => sub.remove();
  }, [cekSemua, tambah]);

  const tandaiDibaca = useCallback(
    (id?: string) => simpan(itemsRef.current.map((n) => (!id || n.id === id ? { ...n, dibaca: true } : n))),
    [simpan],
  );
  const hapusSemua = useCallback(() => simpan([]), [simpan]);

  const perbaruiAplikasi = useCallback(async () => {
    await Updates.fetchUpdateAsync();
    await Updates.reloadAsync();
  }, []);

  // ---------- Notifikasi OS: push data baru & pengingat harian ----------
  const [pushAktif, setPushAktif] = useState(false);
  const [pengingatAktif, setPengingatAktif] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    siapkanNotifikasi().catch(() => {});
    // Pulihkan pilihan pengguna; daftarkan ulang token (bisa berubah) tanpa memunculkan dialog izin.
    AsyncStorage.multiGet([KEY_PUSH, KEY_PENGINGAT])
      .then(async ([[, push], [, pengingat]]) => {
        if (push === '1' && pushTersedia) {
          setPushAktif(true);
          daftarkanPush(false).catch(() => {});
        }
        if (pengingat === '1' && pengingatTersedia) {
          setPengingatAktif(true);
          aktifkanPengingat(false).catch(() => {});
        }
      })
      .catch(() => {});

    // Ketuk notifikasi: buka rute yang diizinkan.
    const buka = (r: Notifications.NotificationResponse | null) => {
      const rute = r && ruteDariNotif(r.notification.request.content.data);
      if (rute) router.push(rute);
    };
    const sub = Notifications.addNotificationResponseReceivedListener(buka);
    // App dibuka dari notifikasi saat tertutup: tunggu navigasi siap.
    const t = setTimeout(() => {
      Notifications.getLastNotificationResponseAsync()
        .then((r) => {
          buka(r);
          return Notifications.clearLastNotificationResponseAsync();
        })
        .catch(() => {});
    }, 800);
    return () => {
      sub.remove();
      clearTimeout(t);
    };
  }, []);

  const aturPush = useCallback(async (aktif: boolean) => {
    if (aktif) {
      const ok = await daftarkanPush(true);
      if (!ok) return false;
    } else {
      await hapusPush().catch(() => {});
    }
    setPushAktif(aktif);
    await AsyncStorage.setItem(KEY_PUSH, aktif ? '1' : '0');
    return true;
  }, []);

  const aturPengingat = useCallback(async (aktif: boolean) => {
    if (aktif) {
      const ok = await aktifkanPengingat(true);
      if (!ok) return false;
    } else {
      await matikanPengingat();
    }
    setPengingatAktif(aktif);
    await AsyncStorage.setItem(KEY_PENGINGAT, aktif ? '1' : '0');
    return true;
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      items,
      belumDibaca: items.filter((n) => !n.dibaca).length,
      updateTersedia,
      tandaiDibaca,
      hapusSemua,
      perbaruiAplikasi,
      pushAktif,
      pengingatAktif,
      aturPush,
      aturPengingat,
    }),
    [items, updateTersedia, tandaiDibaca, hapusSemua, perbaruiAplikasi, pushAktif, pengingatAktif, aturPush, aturPengingat],
  );
  return <NotifContext.Provider value={value}>{children}</NotifContext.Provider>;
}

export const useNotifikasi = () => useContext(NotifContext);
