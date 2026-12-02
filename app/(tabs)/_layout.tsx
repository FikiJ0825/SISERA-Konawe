import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { AnimatedTabBar } from '@/components/AnimatedTabBar';
import { WalistikFab } from '@/components/WalistikFab';

export default function TabsLayout() {
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => <AnimatedTabBar {...props} />}
        screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: '#F3F7FB' } }}
      >
        <Tabs.Screen name="index" options={{ title: 'Beranda' }} />
        <Tabs.Screen name="publikasi" options={{ title: 'Publikasi' }} />
        <Tabs.Screen name="indikator" options={{ title: 'Indikator Strategis' }} />
        <Tabs.Screen name="tabel" options={{ title: 'Tabel' }} />
        <Tabs.Screen name="lainnya" options={{ title: 'Lainnya' }} />
      </Tabs>
      <WalistikFab />
    </View>
  );
}
