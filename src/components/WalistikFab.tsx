import { Image } from 'expo-image';
import { View } from 'react-native';
import { PressableScale as Pressable } from '@/components/motion';
import { jarakBawahFab, UKURAN_FAB as SIZE, useFabMenutupi } from '@/hooks/useHindariFab';
import { MAX_CONTENT_WIDTH, useLayout } from '@/hooks/useLayout';
import { useKeyboardVisible } from '@/hooks/useKeyboardVisible';
import { bukaWhatsApp } from '@/lib/whatsapp';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Tombol WhatsApp Walistik (chat langsung) yang melayang di atas tab bar. */
export function WalistikFab() {
  const insets = useSafeAreaInsets();
  const { width } = useLayout();
  const keyboard = useKeyboardVisible();
  const menutupi = useFabMenutupi();
  if (keyboard || menutupi) return null;
  const sisi = Math.max(16, (width - MAX_CONTENT_WIDTH) / 2 + 16);
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', right: sisi, bottom: jarakBawahFab(insets.bottom) }}>
      <Pressable
        onPress={() => bukaWhatsApp('Halo Walistik BPS Kabupaten Konawe, saya ingin bertanya tentang data statistik.')}
        accessibilityRole="button"
        accessibilityLabel="Chat WhatsApp Walistik"
        className="items-center justify-center rounded-full bg-white"
        style={{ width: SIZE, height: SIZE, shadowColor: '#0B3250', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 8 }}
      >
        <Image source={require('../../assets/images/walistik-icon.png')} style={{ width: SIZE - 10, height: SIZE - 10 }} contentFit="contain" />
      </Pressable>
    </View>
  );
}
