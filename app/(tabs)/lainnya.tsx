import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { Card, IconBadge, Screen, ScreenHeader, type BadgeShape, type IconName } from '@/components/ui';
import { env } from '@/config/env';
import { colors } from '@/theme';

// accent = indeks aksen di theme.accents: 0 biru, 1 oranye, 2 hijau, 3 teal, 4 ungu, 5 kuning.
type Item = { label: string; icon: IconName; href: Href; accent: number; shape: BadgeShape };

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: 'Konten',
    items: [
      { label: 'Infografis', icon: 'pie-chart', href: '/infografis', accent: 3, shape: 'circle' },
      { label: 'Berita Resmi Statistik (BRS)', icon: 'megaphone', href: '/brs', accent: 1, shape: 'squircle' },
      { label: 'Berita', icon: 'newspaper', href: '/berita', accent: 4, shape: 'rounded' },
      { label: 'Jadwal Rilis', icon: 'calendar', href: '/jadwal-rilis', accent: 5, shape: 'pill' },
    ],
  },
  {
    title: 'Layanan',
    items: [
      { label: 'Konsultasi Statistik', icon: 'chatbubbles', href: '/halaman/konsultasi', accent: 2, shape: 'squircle' },
      { label: 'Syantik', icon: 'sparkles', href: '/halaman/syantik', accent: 1, shape: 'circle' },
      { label: 'PPID', icon: 'shield-checkmark', href: '/halaman/ppid', accent: 0, shape: 'rounded' },
      { label: 'Survei Kepuasan Pelanggan', icon: 'happy', href: '/halaman/survei', accent: 5, shape: 'squircle' },
      { label: 'Standar dan Maklumat Pelayanan', icon: 'ribbon', href: '/halaman/standar-pelayanan', accent: 4, shape: 'circle' },
      { label: 'Hasil Survei Kepuasan Masyarakat', icon: 'bar-chart', href: '/halaman/hasil-survei', accent: 3, shape: 'rounded' },
    ],
  },
];

export default function Lainnya() {
  return (
    <Screen header={<ScreenHeader title="Lainnya" subtitle="Menu dan layanan" />}>
      <View className="px-5 pt-5">
        {GROUPS.map((g) => (
          <View key={g.title} className="mb-5">
            <Text className="mb-2.5 font-extrabold text-[13px] uppercase tracking-wider text-muted">{g.title}</Text>
            <Card className="overflow-hidden">
              {g.items.map((it, i) => (
                <Pressable key={it.label} onPress={() => router.push(it.href)} className={`flex-row items-center px-4 py-3.5 active:bg-surface ${i > 0 ? 'border-t border-line' : ''}`}>
                  <IconBadge icon={it.icon} accent={it.accent} shape={it.shape} size={42} />
                  <Text className="ml-3.5 flex-1 font-semibold text-[14px] text-ink">{it.label}</Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.muted} />
                </Pressable>
              ))}
            </Card>
          </View>
        ))}
        <View className="items-center py-4">
          <Image source={require('../../assets/images/logo-silaika.png')} style={{ width: 54, height: 49 }} contentFit="contain" />
          <Text className="mt-2.5 font-extrabold text-[15px] text-primary-700">{env.namaApp}</Text>
          <Text className="mt-0.5 text-center font-medium text-[11.5px] text-muted">Sistem Informasi dan Layanan Statistik{'\n'}Konawe Terintegrasi · v1.0.0</Text>
        </View>
      </View>
    </Screen>
  );
}
