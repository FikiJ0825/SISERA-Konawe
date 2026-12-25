import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { PressableScale as Pressable } from '@/components/motion';
import { Muncul, PanahPutar, PanelBuka } from '@/components/motion';
import { Card, IconBadge, Screen, ScreenHeader, StateView, asIcon } from '@/components/ui';
import { useTabelKategori } from '@/hooks/useData';
import { colors } from '@/theme';

export default function Tabel() {
  const { data, loading, error, reload } = useTabelKategori();
  const [open, setOpen] = useState<string | undefined>();

  return (
    <Screen header={<ScreenHeader title="Tabel Statistik" subtitle="Pilih kategori lalu subjek" />}>
      <View className="pt-5">
        <StateView loading={loading} error={error} empty={!loading && !error && !data?.length} onRetry={reload} />
        {(data ?? []).map((k, ki) => {
          const isOpen = open === k.id;
          return (
            <Muncul key={k.id} index={ki}>
            <Card className="mx-5 mb-3 overflow-hidden">
              {/* Latar diberi lewat View statis: style berbentuk fungsi pada Pressable ber-className tidak diterapkan NativeWind. */}
              <View style={{ backgroundColor: isOpen ? k.warna : '#FFFFFF' }}>
                <Pressable
                  onPress={() => setOpen(isOpen ? undefined : k.id)}
                  className="flex-row items-center p-4"
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                >
                  <IconBadge
                    icon={asIcon(k.ikon, 'grid')}
                    accent={{ fg: isOpen ? '#FFFFFF' : k.warna, bg: isOpen ? 'rgba(255,255,255,0.22)' : `${k.warna}26` }}
                  />
                  <View className="ml-3.5 flex-1">
                    <Text className="font-bold text-[14.5px] leading-5" style={{ color: isOpen ? '#FFFFFF' : colors.ink }}>{k.nama}</Text>
                    <Text className="font-medium text-[12px]" style={{ color: isOpen ? 'rgba(255,255,255,0.85)' : colors.muted }}>{k.subjek.length} subjek</Text>
                  </View>
                  <PanahPutar open={isOpen} color={isOpen ? '#fff' : k.warna} />
                </Pressable>
              </View>
              {isOpen ? (
                <PanelBuka style={{ paddingHorizontal: 8, paddingBottom: 8, paddingTop: 4 }}>
                  {k.subjek.map((s) => (
                    <Pressable
                      key={s.id}
                      onPress={() => router.push({ pathname: '/tabel-subjek/[id]', params: { id: s.id, warna: k.warna } })}
                      className="flex-row items-center rounded-2xl px-3 py-3"
                      accessibilityRole="button"
                    >
                      <View className='mr-3'>
                        <IconBadge icon={asIcon(s.ikon, 'grid')} accent={{ fg: k.warna, bg: `${k.warna}1F` }} />
                      </View>
                      <Text className="flex-1 font-semibold text-[13.5px] leading-[19px] text-ink">{s.nama}</Text>
                      <View className="ml-2 rounded-full px-2 py-0.5" style={{ backgroundColor: `${k.warna}1F` }}>
                        <Text className="font-bold text-[11.5px]" style={{ color: k.warna }}>{s.jumlah}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={17} color={colors.muted} style={{ marginLeft: 6 }} />
                    </Pressable>
                  ))}
                </PanelBuka>
              ) : null}
            </Card>
            </Muncul>
          );
        })}
      </View>
    </Screen>
  );
}
