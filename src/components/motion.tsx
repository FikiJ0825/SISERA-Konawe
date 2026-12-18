import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { cssInterop } from 'nativewind';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, Text, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  FadeOut,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/theme';

/**
 * Gerakan tipis SI LAIKA. Semua durasi pendek (90-350 ms) dan otomatis dimatikan bila pengguna memilih
 * "kurangi gerakan" di pengaturan HP. Hanya memakai transform/opacity agar ringan di Android menengah.
 */

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
// Agar className NativeWind tetap bekerja pada komponen Reanimated.
cssInterop(AnimatedPressable, { className: 'style' });

type Getar = 'ringan' | 'sedang' | false;

const getar = (jenis: Getar) => {
  if (!jenis) return;
  Haptics.impactAsync(jenis === 'sedang' ? Haptics.ImpactFeedbackStyle.Medium : Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

/* ---------- Efek tekan ---------- */

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  className?: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** Skala saat ditekan (1 = tanpa perubahan). */
  scaleTo?: number;
  /** Getaran haptic saat diketuk. */
  haptic?: Getar;
};

/**
 * Pengganti Pressable: mengecil sedikit saat ditekan lalu memantul halus saat dilepas.
 * Jangan beri `style` berbentuk fungsi (NativeWind tidak menerapkannya); gunakan className/style statis.
 */
export function PressableScale({ children, scaleTo = 0.97, haptic = false, onPress, onPressIn, onPressOut, style, ...rest }: PressableScaleProps) {
  const tekan = useSharedValue(0);
  const kurangiGerak = useReducedMotion();
  const anim = useAnimatedStyle(() => ({
    opacity: 1 - tekan.value * 0.1,
    transform: kurangiGerak ? [] : [{ scale: 1 - tekan.value * (1 - scaleTo) }],
  }));
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        tekan.value = withTiming(1, { duration: 90 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        tekan.value = kurangiGerak ? withTiming(0, { duration: 90 }) : withSpring(0, { damping: 11, stiffness: 320, mass: 0.6 });
        onPressOut?.(e);
      }}
      onPress={(e) => {
        getar(haptic);
        onPress?.(e);
      }}
      style={[style, anim]}
    >
      {children}
    </AnimatedPressable>
  );
}

/* ---------- Muncul bergantian ---------- */

/** Bungkus item daftar: memudar sambil naik, tiap item sedikit tertunda (maksimal 8 item pertama). */
export function Muncul({ children, index = 0, style }: { children: ReactNode; index?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 45).duration(340).springify().damping(18)} style={style}>
      {children}
    </Animated.View>
  );
}

/* ---------- Panah buka-tutup & panel ---------- */

export function PanahPutar({ open, size = 20, color }: { open: boolean; size?: number; color: string }) {
  const sudut = useSharedValue(open ? 180 : 0);
  useEffect(() => {
    sudut.value = withTiming(open ? 180 : 0, { duration: 220, easing: Easing.out(Easing.cubic) });
  }, [open, sudut]);
  const anim = useAnimatedStyle(() => ({ transform: [{ rotate: `${sudut.value}deg` }] }));
  return (
    <Animated.View style={anim}>
      <Ionicons name="chevron-down" size={size} color={color} />
    </Animated.View>
  );
}

/** Isi dropdown/accordion yang meluncur turun saat muncul dan memudar saat hilang. */
export function PanelBuka({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Animated.View entering={FadeInDown.duration(240).springify().damping(20)} exiting={FadeOut.duration(120)} style={style}>
      {children}
    </Animated.View>
  );
}

/* ---------- Angka menghitung naik ---------- */

/** Mengurai angka format Indonesia ("267.139", "-0,19") jadi nilai dan jumlah desimalnya; null bila bukan angka murni. */
function uraiAngka(teks: string): { nilai: number; desimal: number } | null {
  if (!/^-?[\d.]+(,\d+)?$/.test(teks)) return null;
  const [bulat, pecahan = ''] = teks.split(',');
  const nilai = Number(`${bulat.replace(/\./g, '')}${pecahan ? `.${pecahan}` : ''}`);
  return Number.isFinite(nilai) ? { nilai, desimal: pecahan.length } : null;
}

/** Teks angka yang naik dari 0 ke nilai akhir (sekali, 800 ms). Teks non-angka ditampilkan apa adanya. */
export function AngkaNaik({ teks, className, maxFontSizeMultiplier }: { teks: string; className?: string; maxFontSizeMultiplier?: number }) {
  const kurangiGerak = useReducedMotion();
  const [tampil, setTampil] = useState(teks);
  useEffect(() => {
    const uraian = uraiAngka(teks);
    if (!uraian || kurangiGerak) {
      setTampil(teks);
      return;
    }
    const { nilai, desimal } = uraian;
    const mulai = Date.now();
    const lama = 800;
    let rafId = 0;
    const langkah = () => {
      const t = Math.min(1, (Date.now() - mulai) / lama);
      const mudah = 1 - Math.pow(1 - t, 3); // easeOutCubic
      setTampil(
        t >= 1
          ? teks
          : (nilai * mudah).toLocaleString('id-ID', { minimumFractionDigits: desimal, maximumFractionDigits: desimal }),
      );
      if (t < 1) rafId = requestAnimationFrame(langkah);
    };
    rafId = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(rafId);
  }, [teks, kurangiGerak]);
  return (
    <Text className={className} maxFontSizeMultiplier={maxFontSizeMultiplier}>
      {tampil}
    </Text>
  );
}

/* ---------- Kerangka memuat (skeleton) ---------- */

function Kilau() {
  const geser = useSharedValue(-1);
  const kurangiGerak = useReducedMotion();
  useEffect(() => {
    if (kurangiGerak) return;
    geser.value = withRepeat(withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.quad) }), -1, false);
    return () => cancelAnimation(geser);
  }, [geser, kurangiGerak]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: `${geser.value * 100}%` as any }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }, anim]}>
      <LinearGradient
        colors={['rgba(255,255,255,0)', 'rgba(255,255,255,0.65)', 'rgba(255,255,255,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ flex: 1 }}
      />
    </Animated.View>
  );
}

export function SkeletonBox({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: colors.primary100, overflow: 'hidden', borderRadius: 10 }, style]}>
      <Kilau />
    </View>
  );
}

/** Kerangka kartu daftar (ikon + dua baris teks), pengganti spinner. */
export function DaftarSkeleton({ jumlah = 4 }: { jumlah?: number }) {
  return (
    <View accessibilityLabel="Memuat data" accessibilityRole="progressbar" className="pt-1">
      {Array.from({ length: jumlah }, (_, i) => (
        <View
          key={i}
          className="mx-5 mb-3 flex-row items-center rounded-3xl bg-white p-4"
          style={{ shadowColor: colors.primary900, shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 1 }}
        >
          <SkeletonBox style={{ width: 44, height: 44, borderRadius: 17 }} />
          <View className="ml-3.5 flex-1">
            <SkeletonBox style={{ height: 13, width: '82%' }} />
            <SkeletonBox style={{ height: 11, width: '48%', marginTop: 9 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/* ---------- Tombol unduh dengan status ---------- */

export type StatusUnduh = 'diam' | 'memuat' | 'selesai';

/**
 * Tombol aksi dengan tiga keadaan: ikon unduh -> memuat (berdenyut) -> centang hijau yang memantul.
 * Pemanggil mengatur `status`; kembalinya ke "diam" juga oleh pemanggil.
 */
export function TombolUnduh({
  status,
  onPress,
  warna,
  label = 'Excel',
  labelSelesai = 'Tersimpan',
}: {
  status: StatusUnduh;
  onPress: () => void;
  warna: string;
  label?: string;
  labelSelesai?: string;
}) {
  const denyut = useSharedValue(1);
  const centang = useSharedValue(0);
  const kurangiGerak = useReducedMotion();

  useEffect(() => {
    if (status === 'memuat' && !kurangiGerak) {
      denyut.value = withRepeat(withSequence(withTiming(0.55, { duration: 450 }), withTiming(1, { duration: 450 })), -1, false);
    } else {
      cancelAnimation(denyut);
      denyut.value = withTiming(1, { duration: 120 });
    }
    centang.value = status === 'selesai' ? withDelay(40, withSpring(1, { damping: 7, stiffness: 220 })) : withTiming(0, { duration: 100 });
  }, [status, kurangiGerak, denyut, centang]);

  const animIkon = useAnimatedStyle(() => ({ opacity: denyut.value }));
  const animCentang = useAnimatedStyle(() => ({ transform: [{ scale: centang.value }], opacity: centang.value }));
  const selesai = status === 'selesai';
  const icon = status === 'memuat' ? 'hourglass-outline' : 'download-outline';

  return (
    <PressableScale
      onPress={onPress}
      disabled={status === 'memuat'}
      haptic="ringan"
      scaleTo={0.94}
      className="h-11 flex-row items-center rounded-2xl px-4"
      style={{ backgroundColor: selesai ? colors.green : warna }}
      accessibilityRole="button"
      accessibilityLabel={status === 'memuat' ? 'Menyiapkan file' : selesai ? 'File tersimpan' : 'Unduh tabel dalam format Excel'}
    >
      <View style={{ width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={[{ position: 'absolute' }, animIkon]}>{selesai ? null : <Ionicons name={icon} size={18} color="#fff" />}</Animated.View>
        <Animated.View style={[{ position: 'absolute' }, animCentang]}>
          <Ionicons name="checkmark-circle" size={20} color="#fff" />
        </Animated.View>
      </View>
      <Text className="ml-2 font-bold text-[13px] text-white">{status === 'memuat' ? 'Menyiapkan…' : selesai ? labelSelesai : label}</Text>
    </PressableScale>
  );
}
