import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useSyncExternalStore, type ComponentRef } from 'react';
import { useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { env } from '@/config/env';
import { TAB_BAR_BASE_HEIGHT } from './useLayout';

// Khusus versi demo web: tombol WhatsApp melayang disembunyikan selama menutupi menu yang ditandai.

export const UKURAN_FAB = 58;
export const jarakBawahFab = (insetBawah: number) => TAB_BAR_BASE_HEIGHT + Math.max(insetBawah, 8) + 10;

let tertutup = false;
const pendengar = new Set<() => void>();
function atur(v: boolean) {
  if (v === tertutup) return;
  tertutup = v;
  pendengar.forEach((f) => f());
}
const langganan = (f: () => void) => {
  pendengar.add(f);
  return () => {
    pendengar.delete(f);
  };
};

/** Dipakai tombol: true bila sedang menutupi menu. */
export const useFabMenutupi = () => useSyncExternalStore(langganan, () => tertutup, () => false);

/** Dipakai layar: pasang `ref(i)` pada menu, lalu panggil `periksa` saat digulir atau isi berubah. */
export function useHindariFab() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const menu = useRef<(ComponentRef<typeof View> | null)[]>([]);
  const fokus = useRef(false);

  const periksa = useCallback(() => {
    if (!env.demo || !fokus.current) return;
    const bawah = height - jarakBawahFab(insets.bottom);
    const atas = bawah - UKURAN_FAB;
    const kena = menu.current.map(() => false);
    menu.current.forEach((v, i) =>
      v?.measureInWindow((_x: number, y: number, _w: number, h: number) => {
        kena[i] = y < bawah && y + h > atas;
        if (fokus.current) atur(kena.includes(true));
      }),
    );
  }, [height, insets.bottom]);

  useEffect(periksa, [periksa]);
  useFocusEffect(
    useCallback(() => {
      fokus.current = true;
      periksa();
      return () => {
        fokus.current = false;
        atur(false);
      };
    }, [periksa]),
  );

  const ref = useCallback((i: number) => (v: ComponentRef<typeof View> | null) => {
    menu.current[i] = v;
  }, []);
  return { ref, periksa };
}
