import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Updates from 'expo-updates';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { env } from '@/config/env';
import { dataSource } from '@/services';

const KEY_ITEMS = 'silaika:notif-items';
const KEY_SEEN = 'silaika:notif-seen';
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
};

const NotifContext = createContext<Ctx>({
  items: [],
  belumDibaca: 0,
  updateTersedia: false,
  tandaiDibaca: () => {},
  hapusSemua: () => {},
  perbaruiAplikasi: async () => {},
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

  const value = useMemo<Ctx>(
    () => ({ items, belumDibaca: items.filter((n) => !n.dibaca).length, updateTersedia, tandaiDibaca, hapusSemua, perbaruiAplikasi }),
    [items, updateTersedia, tandaiDibaca, hapusSemua, perbaruiAplikasi],
  );
  return <NotifContext.Provider value={value}>{children}</NotifContext.Provider>;
}

export const useNotifikasi = () => useContext(NotifContext);
