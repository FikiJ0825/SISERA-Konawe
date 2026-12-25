import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { PressableScale as Pressable } from '@/components/motion';
import { Muncul } from '@/components/motion';
import { Card, Screen, ScreenHeader, SearchBar, StateView, formatTanggal } from '@/components/ui';
import { useTabelBySubjek } from '@/hooks/useData';
import { colors } from '@/theme';

export default function TabelSubjek() {
  const { id, warna } = useLocalSearchParams<{ id: string; warna?: string }>();
  const aksen = warna || colors.primary600;
  const { data, loading, error, reload } = useTabelBySubjek(String(id));
  const [q, setQ] = useState('');
  const list = useMemo(
    () => (data?.tabel ?? []).filter((t) => t.judul.toLowerCase().includes(q.trim().toLowerCase())),
    [data, q],
  );

  return (
    <Screen
      header={
        <ScreenHeader title={data?.nama || 'Tabel Statistik'} subtitle={data ? `${data.tabel.length} tabel` : undefined} onBack>
          <View className="mt-4">
            <SearchBar value={q} onChangeText={setQ} placeholder="Cari tabel..." />
          </View>
        </ScreenHeader>
      }
    >
      <View className="pt-5">
        <StateView loading={loading} error={error} empty={!loading && !error && list.length === 0} onRetry={reload} />
        {list.map((t, i) => (
          <Muncul key={t.id} index={i}>
          <Pressable
            onPress={() => router.push({ pathname: '/tabel-detail/[id]', params: { id: t.id, warna: aksen } })}
            accessibilityRole="button"
          >
            <Card className="mx-5 mb-3 flex-row items-center p-4">
              <View className="h-11 w-11 items-center justify-center rounded-2xl" style={{ backgroundColor: `${aksen}26` }}>
                <Ionicons name="grid" size={20} color={aksen} />
              </View>
              <View className="ml-3.5 flex-1">
                <Text className="font-bold text-[13.5px] leading-5 text-ink" numberOfLines={4}>{t.judul}</Text>
                {t.periode ? (
                  <Text className="mt-1 font-bold text-[12px]" style={{ color: aksen }}>
                    {t.periode.startsWith('Data') ? t.periode : `Data ${t.periode}`}
                  </Text>
                ) : null}
                {t.diperbarui ? (
                  <Text className="mt-0.5 font-medium text-[12px] text-muted">Diperbarui {formatTanggal(t.diperbarui)}</Text>
                ) : null}
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.muted} />
            </Card>
          </Pressable>
          </Muncul>
        ))}
      </View>
    </Screen>
  );
}
