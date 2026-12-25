import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { colors } from '@/theme';

/**
 * iOS: saat app tidak aktif (berpindah aplikasi, daftar aplikasi terbuka) layar ditutup logo SI LAIKA di atas
 * gradasi biru BPS, supaya pratinjau di app switcher tidak memperlihatkan isi.
 * Android ditangani native lewat plugins/withLogoRecents.js (tema + FLAG_SECURE), jadi komponen ini tidak aktif di sana.
 */
export function LogoPrivasi() {
  const [tutup, setTutup] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const sub = AppState.addEventListener('change', (s) => setTutup(s !== 'active'));
    return () => sub.remove();
  }, []);

  if (!tutup) return null;
  return (
    <Animated.View
      pointerEvents="none"
      exiting={FadeOut.duration(220)}
      style={[StyleSheet.absoluteFill, { zIndex: 9999, alignItems: 'center', justifyContent: 'center' }]}
    >
      <LinearGradient
        colors={[colors.primary500, colors.primary700, colors.primary800]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={{ width: 132, height: 132, borderRadius: 38, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <Image source={require('../../assets/images/logo-silaika.png')} style={{ width: 82, height: 74 }} contentFit="contain" />
      </View>
    </Animated.View>
  );
}
