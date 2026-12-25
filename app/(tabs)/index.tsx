import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Linking, RefreshControl, ScrollView, Text, View } from 'react-native';
import { Muncul, PressableScale as Pressable } from '@/components/motion';
import { BrsCard, IndicatorCard, InfografisCard, PublicationRow } from '@/components/cards';
import { Card, Container, HeaderDecor, HeaderGradient, IconBadge, SearchBar, SectionHeader, ShortcutTile, StateView, asIcon, keyboardScrollProps, type IconName } from '@/components/ui';
import { pesanDemo } from '@/components/PesanDemo';
import { env } from '@/config/env';
import { useBrs, useInfografis, useIndikator, useKontak, usePublikasi, useTabelKategori } from '@/hooks/useData';
import { useHindariFab } from '@/hooks/useHindariFab';
import { useLayout } from '@/hooks/useLayout';
import { useNotifikasi } from '@/hooks/useNotifikasi';
import { colors } from '@/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatTanggal } from '@/components/ui';

// tint = indeks aksen di theme.accents: 0 biru, 1 oranye, 2 hijau, 3 teal, 4 ungu, 5 kuning.
const SHORTCUTS: { label: string; icon: IconName; href: Href; tint: number }[] = [
  { label: 'Publikasi', icon: 'book', href: '/publikasi', tint: 2 },
  { label: 'Tabel', icon: 'grid', href: '/tabel', tint: 0 },
  { label: 'Infografis', icon: 'pie-chart', href: '/infografis', tint: 3 },
  { label: 'BRS', icon: 'megaphone', href: '/brs', tint: 1 },
  { label: 'Berita', icon: 'newspaper', href: '/berita', tint: 4 },
  { label: 'Jadwal Rilis', icon: 'calendar', href: '/jadwal-rilis', tint: 5 },
  { label: 'Konsultasi', icon: 'chatbubbles', href: '/konsultasi', tint: 2 },
  { label: 'Syantik', icon: 'sparkles', href: '/halaman/syantik', tint: 1 },
];

const INFO_TABS = ['Publikasi', 'Tabel', 'BRS'] as const;

export default function Beranda() {
  const insets = useSafeAreaInsets();
  const { cardWidth, shortcutColumns, tabBarSpace } = useLayout();
  const indikator = useIndikator();
  const publikasi = usePublikasi();
  const tabel = useTabelKategori();
  const brs = useBrs();
  const infografis = useInfografis();
  const kontak = useKontak();
  const { belumDibaca } = useNotifikasi();
  const fab = useHindariFab();
  const [tab, setTab] = useState<(typeof INFO_TABS)[number]>('Publikasi');
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    [indikator, publikasi, tabel, brs, infografis, kontak].forEach((q) => q.reload());
    setTimeout(() => setRefreshing(false), 700);
  };

  return (
    <ScrollView className="flex-1 bg-surface" {...keyboardScrollProps} onScroll={env.demo ? fab.periksa : undefined} scrollEventThrottle={32} onContentSizeChange={env.demo ? fab.periksa : undefined} contentContainerStyle={{ paddingBottom: tabBarSpace }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary700} colors={[colors.primary700]} />}>
      {/* Hero */}
      <View className="overflow-hidden rounded-b-[36px] bg-primary-700 px-5 pb-7" style={{ paddingTop: insets.top + 14 }}>
        <HeaderGradient />
        <HeaderDecor />
        <Container>
        <View className="flex-row items-center">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-white">
            <Image source={require('../../assets/images/logo-bps.png')} style={{ width: 34, height: 28 }} contentFit="contain" />
          </View>
          <View className="ml-3 flex-1">
            <Text className="font-medium text-[12.5px] text-primary-200">Selamat datang di</Text>
            <Text className="font-extrabold text-[19px] text-white">{env.namaApp}</Text>
          </View>
          <Pressable onPress={() => router.push('/notifikasi')} hitSlop={8} className="h-11 w-11 items-center justify-center rounded-full bg-white/15" accessibilityLabel="Notifikasi">
            <Ionicons name="notifications-outline" size={22} color="#fff" />
            {belumDibaca > 0 ? <View className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full border-2 border-primary-700 bg-orange" /> : null}
          </Pressable>
        </View>

        <Text className="mt-6 font-extrabold text-[27px] leading-[34px] text-white">Data Konawe{'\n'}dalam genggaman</Text>
        <Text className="mt-1.5 font-medium text-[13px] text-primary-200">Sistem Informasi dan Layanan Statistik Konawe Terintegrasi</Text>

        <View className="mt-5 flex-row items-center">
          <View className="min-w-0 flex-1">
            <SearchBar onPress={() => router.push('/pencarian')} />
          </View>
          <Pressable onPress={() => router.push('/pencarian')} className="ml-3 h-12 w-12 items-center justify-center rounded-2xl bg-orange" accessibilityLabel="Filter">
            <Ionicons name="options" size={21} color="#fff" />
          </Pressable>
        </View>

        <View className="mt-4 flex-row items-center self-start rounded-full bg-white/15 py-1.5 pl-2.5 pr-3.5">
          <Ionicons name="location" size={14} color="#fff" />
          <Text className="ml-1.5 font-semibold text-[12px] text-white">Wilayah: {env.namaWilayah}</Text>
        </View>
        {env.dataSource === 'mock' && !env.demo ? (
          <Text className="mt-3 font-medium text-[11px] text-primary-200">Mode data contoh · bukan data resmi</Text>
        ) : null}
        </Container>
      </View>

      <Container>

      {/* Indikator strategis */}
      <SectionHeader title="Indikator Strategis" onAction={() => router.push('/indikator')} />
      {indikator.loading || indikator.error ? (
        <StateView loading={indikator.loading} error={indikator.error} onRetry={indikator.reload} />
      ) : (
        <ScrollView horizontal nestedScrollEnabled directionalLockEnabled showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 14, gap: 14 }} decelerationRate="fast" snapToInterval={cardWidth + 14} snapToAlignment="start">
          {(indikator.data ?? []).slice(0, 6).map((it, i) => (
            <Muncul key={it.id} index={i}><IndicatorCard item={it} index={i} /></Muncul>
          ))}
        </ScrollView>
      )}

      {/* Pintasan */}
      <View ref={fab.ref(0)} className="mt-3 px-3.5">
        <Card className="flex-row flex-wrap gap-y-4 px-1.5 py-5">
          {SHORTCUTS.map((s) => (
            <ShortcutTile key={s.label} label={s.label} icon={s.icon} tint={s.tint} columns={shortcutColumns} onPress={() => router.push(s.href)} />
          ))}
        </Card>
      </View>

      {/* Informasi terbaru */}
      <SectionHeader title="Informasi Terbaru" />
      <View ref={fab.ref(1)} className="mx-5 mb-4 flex-row rounded-full bg-white p-1" style={{ shadowColor: colors.primary900, shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1 }}>
        {INFO_TABS.map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} className={`h-10 flex-1 items-center justify-center rounded-full ${tab === t ? 'bg-orange' : ''}`}>
            <Text className={`font-bold text-[13px] ${tab === t ? 'text-white' : 'text-muted'}`}>{t}</Text>
          </Pressable>
        ))}
      </View>
      {tab === 'Publikasi' ? (
        publikasi.loading ? <StateView loading /> : (publikasi.data ?? []).slice(0, 3).map((p, i) => <Muncul key={p.id} index={i}><PublicationRow item={p} /></Muncul>)
      ) : null}
      {tab === 'Tabel'
        ? (tabel.data ?? []).slice(0, 3).map((k, i) => (
            <Muncul key={k.id} index={i}>
            <Pressable onPress={() => router.push('/tabel')} className="">
              <Card className="mx-5 mb-3 flex-row items-center p-4">
                <IconBadge icon={asIcon(k.ikon, 'grid')} accent={{ fg: k.warna, bg: `${k.warna}22` }} />
                <View className="ml-3.5 flex-1">
                  <Text className="font-bold text-[14px] text-ink">{k.nama}</Text>
                  <Text className="font-medium text-[12px] text-muted">{k.subjek.length} subjek</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={colors.muted} />
              </Card>
            </Pressable>
            </Muncul>
          ))
        : null}
      {tab === 'BRS'
        ? (brs.data ?? []).slice(0, 3).map((b, i) => <Muncul key={b.id} index={i}><BrsCard item={b} /></Muncul>)
        : null}

      {/* Infografis */}
      <SectionHeader title="Infografis" onAction={() => router.push('/infografis')} />
      <ScrollView horizontal nestedScrollEnabled directionalLockEnabled showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 20 }}>
        {(infografis.data ?? []).map((i) => (
          <InfografisCard key={i.id} item={i} />
        ))}
      </ScrollView>

      {/* Hubungi kami */}
      <SectionHeader title="Hubungi Kami" />
      <Card className="mx-5 p-5">
        <Text className="font-bold text-[15px] text-ink">{kontak.data?.nama ?? 'BPS Kabupaten Konawe'}</Text>
        <ContactLine icon="location-outline" text={kontak.data?.alamat} />
        <ContactLine icon="call-outline" text={kontak.data?.telepon} href={kontak.data?.telepon && kontak.data.telepon !== '-' ? `tel:${kontak.data.telepon.replace(/[^\d+]/g, '')}` : undefined} />
        <ContactLine icon="mail-outline" text={kontak.data?.email} href={kontak.data?.email && kontak.data.email !== '-' ? `mailto:${kontak.data.email}` : undefined} />
        <Pressable onPress={() => kontak.data?.website && Linking.openURL(kontak.data.website)} className="mt-4 min-h-11 flex-row items-center justify-center rounded-2xl bg-orange px-4 py-2.5">
          <Ionicons name="globe-outline" size={18} color="#fff" />
          <Text className="ml-2 shrink font-bold text-[13.5px] text-white">Kunjungi konawekab.bps.go.id</Text>
        </Pressable>
      </Card>

      <Text className="mt-6 text-center font-medium text-[11.5px] text-muted">© BPS Kabupaten Konawe · {env.namaApp} v1.0.0</Text>
      </Container>
    </ScrollView>
  );
}

function ContactLine({ icon, text, href }: { icon: IconName; text?: string; href?: string }) {
  const body = (
    <>
      <Ionicons name={icon} size={17} color={colors.primary600} />
      <Text className={`ml-2.5 flex-1 font-medium text-[13px] leading-[19px] ${href ? 'text-primary-600' : 'text-muted'}`}>{text ?? '-'}</Text>
    </>
  );
  return href ? (
    <Pressable
      onPress={() => (env.demo ? pesanDemo('Di versi demo, telepon dan email layanan BPS tidak dibuka.') : Linking.openURL(href))}
      className="mt-3 flex-row items-start" accessibilityRole="link">
      {body}
    </Pressable>
  ) : (
    <View className="mt-3 flex-row items-start">{body}</View>
  );
}
