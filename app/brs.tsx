import { View } from 'react-native';
import { BrsCard } from '@/components/cards';
import { Screen, ScreenHeader, StateView } from '@/components/ui';
import { useBrs } from '@/hooks/useData';

export default function Brs() {
  const { data, loading, error, reload } = useBrs();
  return (
    <Screen header={<ScreenHeader title="Berita Resmi Statistik" subtitle="Rilis resmi BPS Kabupaten Konawe" onBack />}>
      <View className="pt-5">
        <StateView loading={loading} error={error} empty={!loading && !error && !data?.length} onRetry={reload} />
        {(data ?? []).map((b) => (
          <BrsCard key={b.id} item={b} />
        ))}
      </View>
    </Screen>
  );
}
