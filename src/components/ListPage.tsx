import { Text, View } from 'react-native';
import { Muncul } from '@/components/motion';
import { Card, IconBadge, Screen, ScreenHeader, StateView, formatTanggal, type IconName } from '@/components/ui';

export type ListEntry = { id: string; judul: string; tanggal?: string; keterangan?: string };

/** Halaman daftar sederhana (BRS, Berita, Jadwal Rilis, dst.) dengan header dan state data. */
export function ListPage({
  title,
  subtitle,
  icon,
  accentIndex = 1,
  entries,
  loading,
  error,
  reload,
}: {
  title: string;
  subtitle?: string;
  icon: IconName;
  /** Indeks aksen warna ikon (theme.accents). */
  accentIndex?: number;
  entries: ListEntry[] | undefined;
  loading: boolean;
  error?: string;
  reload: () => void;
}) {
  return (
    <Screen header={<ScreenHeader title={title} subtitle={subtitle} onBack />}>
      <View className="pt-5">
        <StateView loading={loading} error={error} empty={!loading && !error && !entries?.length} onRetry={reload} />
        {(entries ?? []).map((e, i) => (
          <Muncul key={e.id} index={i}>
          <Card className="mx-5 mb-3 flex-row items-center p-4">
            <IconBadge icon={icon} accent={accentIndex} />
            <View className="ml-3.5 flex-1">
              <Text className="font-bold text-[13.5px] leading-5 text-ink">{e.judul}</Text>
              {e.keterangan ? <Text className="mt-0.5 font-medium text-[12px] text-muted">{e.keterangan}</Text> : null}
              {e.tanggal ? <Text className="mt-1 font-medium text-[12px] text-primary-600">{formatTanggal(e.tanggal)}</Text> : null}
            </View>
          </Card>
          </Muncul>
        ))}
      </View>
    </Screen>
  );
}
