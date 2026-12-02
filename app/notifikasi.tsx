import { router } from 'expo-router';
import { Alert, Pressable, Text, View } from 'react-native';
import { Card, IconBadge, Screen, ScreenHeader, type IconName } from '@/components/ui';
import { useNotifikasi, type Notif } from '@/hooks/useNotifikasi';

const IKON: Record<Notif['jenis'], { icon: IconName; accent: number }> = {
  data: { icon: 'document-text', accent: 0 },
  aplikasi: { icon: 'cloud-download', accent: 1 },
  info: { icon: 'notifications', accent: 2 },
};

function waktuRelatif(ms: number) {
  const m = Math.floor((Date.now() - ms) / 60000);
  if (m < 1) return 'Baru saja';
  if (m < 60) return `${m} menit lalu`;
  const j = Math.floor(m / 60);
  if (j < 24) return `${j} jam lalu`;
  const h = Math.floor(j / 24);
  return h < 30 ? `${h} hari lalu` : new Date(ms).toLocaleDateString('id-ID');
}

export default function Notifikasi() {
  const { items, belumDibaca, tandaiDibaca, hapusSemua, perbaruiAplikasi } = useNotifikasi();

  const perbarui = () =>
    perbaruiAplikasi().catch(() => Alert.alert('Gagal memperbarui', 'Periksa koneksi internet lalu coba lagi.'));

  return (
    <Screen header={<ScreenHeader title="Notifikasi" subtitle={belumDibaca ? `${belumDibaca} belum dibaca` : 'Semua sudah dibaca'} onBack />}>
      <View className="pt-5">
        {items.length > 0 ? (
          <View className="mx-5 mb-3 flex-row justify-end" style={{ gap: 16 }}>
            {belumDibaca > 0 ? (
              <Pressable onPress={() => tandaiDibaca()} hitSlop={8}>
                <Text className="font-semibold text-[13px] text-primary-600">Tandai semua dibaca</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={hapusSemua} hitSlop={8}>
              <Text className="font-semibold text-[13px] text-muted">Hapus semua</Text>
            </Pressable>
          </View>
        ) : (
          <View className="items-center py-14">
            <Text className="font-medium text-[13px] text-muted">Belum ada notifikasi</Text>
          </View>
        )}
        {items.map((n) => (
          <Pressable
            key={n.id}
            onPress={() => {
              tandaiDibaca(n.id);
              if (n.href) router.push(n.href);
            }}
            className="active:opacity-85"
          >
            <Card className="mx-5 mb-3 p-4">
              <View className="flex-row items-center">
                <IconBadge icon={IKON[n.jenis].icon} accent={IKON[n.jenis].accent} />
                <View className="ml-3.5 flex-1">
                  <Text className="font-bold text-[13.5px] leading-5 text-ink">{n.judul}</Text>
                  {n.isi ? (
                    <Text className="mt-0.5 font-medium text-[12.5px] leading-[18px] text-muted" numberOfLines={3}>{n.isi}</Text>
                  ) : null}
                  <Text className="mt-1 font-medium text-[11.5px] text-muted">{waktuRelatif(n.waktu)}</Text>
                </View>
                {!n.dibaca ? <View className="ml-2 h-2.5 w-2.5 rounded-full bg-orange" /> : null}
              </View>
              {n.jenis === 'aplikasi' ? (
                <Pressable onPress={perbarui} className="mt-3 h-10 items-center justify-center rounded-2xl bg-orange active:opacity-85" accessibilityRole="button">
                  <Text className="font-bold text-[13px] text-white">Perbarui sekarang</Text>
                </Pressable>
              ) : null}
            </Card>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}
