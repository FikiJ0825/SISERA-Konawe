import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Card, Screen, ScreenHeader, StateView, asIcon } from '@/components/ui';
import { useTabelKategori } from '@/hooks/useData';
import { colors } from '@/theme';

export default function Tabel() {
  const { data, loading, error, reload } = useTabelKategori();
  const [open, setOpen] = useState<string | undefined>();

  return (
    <Screen header={<ScreenHeader title="Tabel Statistik" subtitle="Pilih kategori lalu subjek" />}>
      <View className="pt-5">
        <StateView loading={loading} error={error} empty={!loading && !error && !data?.length} onRetry={reload} />
        {(data ?? []).map((k) => {
          const isOpen = open === k.id;
          return (
            <Card key={k.id} className="mx-5 mb-3 overflow-hidden">
              <Pressable
                onPress={() => setOpen(isOpen ? undefined : k.id)}
                className="flex-row items-center p-4"
                style={({ pressed }) => ({ backgroundColor: isOpen || pressed ? k.warna : '#FFFFFF' })}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
              >
                <View
                  className="h-11 w-11 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: isOpen ? 'rgba(255,255,255,0.22)' : `${k.warna}26` }}
                >
                  <Ionicons name={asIcon(k.ikon, 'grid')} size={22} color={isOpen ? '#fff' : k.warna} />
                </View>
                <View className="ml-3.5 flex-1">
                  <Text className={`font-bold text-[14.5px] leading-5 ${isOpen ? 'text-white' : 'text-ink'}`}>{k.nama}</Text>
                  <Text className={`font-medium text-[12px] ${isOpen ? 'text-white/85' : 'text-muted'}`}>{k.subjek.length} subjek</Text>
                </View>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={20} color={isOpen ? '#fff' : k.warna} />
              </Pressable>
              {isOpen ? (
                <View className="px-2 pb-2 pt-1">
                  {k.subjek.map((s) => (
                    <Pressable
                      key={s.id}
                      onPress={() => router.push({ pathname: '/tabel-subjek/[id]', params: { id: s.id, warna: k.warna } })}
                      className="flex-row items-center rounded-2xl px-3 py-3 active:bg-surface"
                      accessibilityRole="button"
                    >
                      <View className="mr-3 h-2 w-2 rounded-full" style={{ backgroundColor: k.warna }} />
                      <Text className="flex-1 font-semibold text-[13.5px] leading-[19px] text-ink">{s.nama}</Text>
                      <View className="ml-2 rounded-full px-2 py-0.5" style={{ backgroundColor: `${k.warna}1F` }}>
                        <Text className="font-bold text-[11.5px]" style={{ color: k.warna }}>{s.jumlah}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={17} color={colors.muted} style={{ marginLeft: 6 }} />
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </Card>
          );
        })}
      </View>
    </Screen>
  );
}
