import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Card, Screen, ScreenHeader, StateView, formatTanggal } from '@/components/ui';
import { useTabelDetail } from '@/hooks/useData';
import { colors } from '@/theme';

export default function TabelDetail() {
  const { id, warna } = useLocalSearchParams<{ id: string; warna?: string }>();
  const aksen = warna || colors.primary700;
  const { data, loading, error, reload } = useTabelDetail(String(id));

  return (
    <Screen header={<ScreenHeader title={data?.judul ?? 'Tabel Statistik'} subtitle={data?.subjek || undefined} onBack />}>
      <View className="px-5 pt-5">
        <StateView loading={loading} error={error} empty={!loading && !error && !data} onRetry={reload} />
        {data ? (
          <>
            <View className="mb-4 flex-row items-center">
              <View className="flex-1 pr-3">
                {data.periode ? <Text className="font-bold text-[12px]" style={{ color: aksen }}>{data.periode}</Text> : null}
                {data.satuan ? <Text className="font-medium text-[12px] text-muted">Satuan: {data.satuan}</Text> : null}
                {data.diperbarui ? (
                  <Text className="font-medium text-[12px] text-muted">Diperbarui {formatTanggal(data.diperbarui)}</Text>
                ) : null}
                <Text className="mt-0.5 font-medium text-[11.5px] text-muted">Geser ke samping untuk melihat seluruh kolom</Text>
              </View>
              {data.excelUrl ? (
                <Pressable
                  onPress={() => Linking.openURL(data.excelUrl!)}
                  className="h-11 flex-row items-center rounded-2xl px-4 active:opacity-80"
                  style={{ backgroundColor: aksen }}
                  accessibilityRole="button"
                  accessibilityLabel="Unduh tabel dalam format Excel"
                >
                  <Ionicons name="download-outline" size={18} color="#fff" />
                  <Text className="ml-2 font-bold text-[13px] text-white">Excel</Text>
                </Pressable>
              ) : null}
            </View>

            <Card className="overflow-hidden">
              <ScrollView horizontal showsHorizontalScrollIndicator nestedScrollEnabled>
                <View>
                  {data.baris.map((b, i) => {
                    let kol = 0;
                    return (
                      <View
                        key={i}
                        className="flex-row"
                        style={{ backgroundColor: b.header ? aksen : i % 2 === 0 ? '#FFFFFF' : colors.surface }}
                      >
                        {b.sel.map((s, j) => {
                          const lebar = data.lebar.slice(kol, kol + s.span).reduce((a, w) => a + w, 0);
                          kol += s.span;
                          return (
                            <View
                              key={j}
                              className="justify-center border-b border-line px-2.5 py-2"
                              style={{ width: lebar || 80 }}
                            >
                              <Text
                                className={`text-[12px] leading-[17px] ${b.header ? 'font-bold text-white' : 'font-medium text-ink'}`}
                                style={{ textAlign: b.header ? 'center' : s.angka ? 'right' : 'left' }}
                                maxFontSizeMultiplier={1.2}
                              >
                                {s.teks}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </Card>
            {data.catatan ? <Text className="mt-3 font-regular text-[11.5px] leading-4 text-muted">{data.catatan}</Text> : null}
            <Text className="mt-3 font-regular text-[11.5px] text-muted">Sumber: BPS Kabupaten Konawe</Text>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
