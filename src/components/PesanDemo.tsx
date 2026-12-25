import { useEffect, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { env } from '@/config/env';
import { colors } from '@/theme';
import { PressableScale as Pressable } from './motion';

// Hanya untuk versi demo portofolio (EXPO_PUBLIC_DEMO=true). Tanpa itu semua di sini tidak merender apa pun.

let tampilkan: ((isi: string) => void) | undefined;

/** Pesan untuk fitur yang butuh server atau layanan asli. Alert bawaan tidak tampil di web. */
export function pesanDemo(isi: string) {
  tampilkan?.(isi);
}

/** Label penanda data contoh, tampil di atas semua layar. */
export function LabelDemo() {
  if (!env.demo) return null;
  return (
    <View className="items-center px-3 py-1.5" style={{ backgroundColor: colors.primary900, zIndex: 1001 }}>
      <Text className="text-center font-bold text-[11.5px] leading-4 text-white" maxFontSizeMultiplier={1.2}>
        Demo portofolio, data contoh, bukan data resmi BPS
      </Text>
    </View>
  );
}

export function PesanDemoHost() {
  const [isi, setIsi] = useState<string>();
  useEffect(() => {
    if (!env.demo) return;
    tampilkan = setIsi;
    return () => {
      tampilkan = undefined;
    };
  }, []);
  if (!env.demo) return null;
  const tutup = () => setIsi(undefined);
  return (
    <Modal visible={isi !== undefined} transparent animationType="fade" onRequestClose={tutup}>
      <View className="flex-1 items-center justify-center px-8" style={{ backgroundColor: 'rgba(8,20,32,0.6)' }}>
        <View className="w-full rounded-3xl bg-white p-5" style={{ maxWidth: 360 }} accessibilityRole="alert">
          <Text className="font-extrabold text-[16px] text-ink">Fitur ini aktif di aplikasi resmi</Text>
          <Text className="mt-2 font-medium text-[13px] leading-5 text-muted">{isi}</Text>
          <Pressable onPress={tutup} className="mt-4 h-11 items-center justify-center rounded-2xl bg-orange" accessibilityRole="button">
            <Text className="font-bold text-[13.5px] text-white">Mengerti</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
