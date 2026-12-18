import { View } from 'react-native';
import { BrsCard } from '@/components/cards';
import { Muncul } from '@/components/motion';
import { Screen, ScreenHeader, StateView } from '@/components/ui';
import { useBrs } from '@/hooks/useData';

export default function Brs() {
  const { data, loading, error, reload } = useBrs();
  return (
    <Screen header={<ScreenHeader title="Berita Resmi Statistik" subtitle="Rilis resmi BPS Kabupaten Konawe" onBack />}>
      <View className="pt-5">
        <StateView loading={loading} error={error} empty={!loading && !error && !data?.length} onRetry={reload} />
        {(data ?? []).map((b, i) => (
          <Muncul key={b.id} index={i}><BrsCard item={b} /></Muncul>
        ))}
      </View>
    </Screen>
  );
}
