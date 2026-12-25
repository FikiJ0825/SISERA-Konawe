import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { TombolUnduh, type StatusUnduh } from '@/components/motion';
import { buatXlsx, konfirmasiUnduh, namaBerkasAman, simpanDanBagikan } from '@/lib/unduh';
import { Card, Screen, ScreenHeader, StateView, formatTanggal } from '@/components/ui';
import { env } from '@/config/env';
import { useTabelDetail } from '@/hooks/useData';
import { colors } from '@/theme';

export default function TabelDetail() {
  const { id, warna } = useLocalSearchParams<{ id: string; warna?: string }>();
  const aksen = warna || colors.primary700;
  const { data, loading, error, reload } = useTabelDetail(String(id));
  const [status, setStatus] = useState<StatusUnduh>('diam');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function unduh() {
    if (!data) return;
    const nama = namaBerkasAman(data.judul);
    if (!(await konfirmasiUnduh(nama))) return;
    setStatus('memuat');
    try {
      // Tabel statis punya berkas Excel dari BPS; tabel dinamis disusun di perangkat dari datanya.
      await simpanDanBagikan(nama, data.excelUrl ?? (await buatXlsx(data)));
      setStatus('selesai');
      timer.current = setTimeout(() => setStatus('diam'), 2200);
    } catch {
      setStatus('diam');
      Alert.alert('Gagal mengunduh', 'File Excel belum bisa disiapkan. Periksa koneksi lalu coba lagi.');
    }
  }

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
              <TombolUnduh status={status} onPress={unduh} warna={aksen} />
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
            <Text className="mt-3 font-regular text-[11.5px] text-muted">{env.demo ? 'Data contoh untuk demo, bukan data resmi BPS' : 'Sumber: BPS Kabupaten Konawe'}</Text>
          </>
        ) : null}
      </View>
    </Screen>
  );
}
