import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { env } from '@/config/env';
import { LabelDemo } from './PesanDemo';
import { formatTanggal } from './ui';

/**
 * Pratinjau gambar layar penuh (popup): gambar di tengah, bisa dicubit untuk memperbesar (iOS dan Android),
 * ketuk dua kali untuk memperbesar/mengecilkan, tombol tutup, dan tombol buka gambar asli.
 */
export function ImagePreview({
  visible,
  onClose,
  uri,
  judul,
  tanggal,
  asliUrl,
}: {
  visible: boolean;
  onClose: () => void;
  uri?: string;
  judul: string;
  tanggal?: string;
  asliUrl?: string;
}) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scroll = useRef<any>(null);
  const [zoomed, setZoomed] = useState(false);
  const [loading, setLoading] = useState(true);

  // Di versi demo, label di atas pratinjau memakan sedikit tinggi.
  const areaTinggi = height - insets.top - insets.bottom - (env.demo ? 190 : 150);

  const toggleZoom = () => {
    // zoomToRect hanya ada di iOS; Android memakai pembesaran lewat pinch bawaan ScrollView.
    if (Platform.OS === 'ios') {
      scroll.current?.scrollResponderZoomTo?.(
        zoomed ? { x: 0, y: 0, width, height: areaTinggi, animated: true } : { x: width / 4, y: areaTinggi / 4, width: width / 2, height: areaTinggi / 2, animated: true },
      );
    }
    setZoomed(!zoomed);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1" style={{ backgroundColor: 'rgba(8,20,32,0.94)' }}>
        <LabelDemo />
        <View className="flex-row items-center px-4" style={{ paddingTop: insets.top + 8, height: insets.top + 60 }}>
          <Text className="flex-1 pr-3 font-bold text-[14px] leading-5 text-white" numberOfLines={2}>
            {judul}
          </Text>
          <Pressable
            onPress={onClose}
            hitSlop={10}
            className="h-10 w-10 items-center justify-center rounded-full bg-white/15"
            accessibilityRole="button"
            accessibilityLabel="Tutup pratinjau"
          >
            <Ionicons name="close" size={22} color="#fff" />
          </Pressable>
        </View>

        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={{ width, height: areaTinggi, alignItems: 'center', justifyContent: 'center' }}
          maximumZoomScale={4}
          minimumZoomScale={1}
          bouncesZoom
          centerContent
          showsHorizontalScrollIndicator={false}
          showsVerticalScrollIndicator={false}
          onScrollEndDrag={(e) => setZoomed((e.nativeEvent.zoomScale ?? 1) > 1.05)}
        >
          <Pressable onPress={toggleZoom} style={{ width, height: areaTinggi }}>
            {uri ? (
              <Image
                source={{ uri }}
                style={{ width, height: areaTinggi }}
                contentFit="contain"
                transition={150}
                onLoadEnd={() => setLoading(false)}
                accessibilityLabel={judul}
              />
            ) : env.demo ? (
              <View className="flex-1 items-center justify-center px-8">
                <Ionicons name="image-outline" size={40} color="#fff" />
                <Text className="mt-3 text-center font-bold text-[14px] text-white">Fitur ini aktif di aplikasi resmi</Text>
                <Text className="mt-1 text-center font-medium text-[12.5px] text-white/70">Gambar infografis diambil dari server BPS dan tidak disertakan di versi demo.</Text>
              </View>
            ) : null}
            {loading && uri ? (
              <View className="absolute inset-0 items-center justify-center" pointerEvents="none">
                <ActivityIndicator color="#fff" />
              </View>
            ) : null}
          </Pressable>
        </ScrollView>

        <View className="flex-row items-center px-4" style={{ paddingBottom: insets.bottom + 14, paddingTop: 10 }}>
          <View className="flex-1 pr-3">
            {tanggal ? <Text className="font-medium text-[12px] text-white/75">{formatTanggal(tanggal)}</Text> : null}
            {env.demo && !uri ? null : <Text className="mt-0.5 font-regular text-[11.5px] text-white/55">Cubit atau ketuk dua kali untuk memperbesar</Text>}
          </View>
          {asliUrl ? (
            <Pressable
              onPress={() => Linking.openURL(asliUrl)}
              className="h-11 flex-row items-center rounded-2xl bg-orange px-4 active:opacity-85"
              accessibilityRole="button"
              accessibilityLabel="Buka gambar asli"
            >
              <Ionicons name="open-outline" size={18} color="#fff" />
              <Text className="ml-2 font-bold text-[13px] text-white">Buka asli</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}
