import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { AngkaNaik, PressableScale as Pressable } from '@/components/motion';
import { env } from '@/config/env';
import { useBookmarks } from '@/hooks/useBookmarks';
import { useLayout } from '@/hooks/useLayout';
import { accentFor, colors } from '@/theme';
import type { Brs, Indikator, Infografis, Publikasi } from '@/types';
import { ImagePreview } from './ImagePreview';
import { pesanDemo } from './PesanDemo';
import { Card, CoverArt, IconBadge, asIcon, formatTanggal } from './ui';

// Warna latar kartu indikator di carousel Beranda (bergantian; semua cukup gelap untuk teks putih).
const KARTU_WARNA = ['#1E73BE', '#E8801F', '#3E9B43', '#0E9F8F', '#7C5CBF'];

/** Kartu besar membulat (gaya UI 2): warna latar bergantian per `index` (biru, oranye, hijau, teal, ungu); tanpa index = putih. */
export function IndicatorCard({ item, index, width }: { item: Indikator; index?: number; width?: number }) {
  const { cardWidth } = useLayout();
  const solid = index === undefined ? undefined : KARTU_WARNA[index % KARTU_WARNA.length];
  const ac = accentFor(item.id);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/indikator/[id]', params: { id: item.id } })}
      className=''
      style={{ width: width ?? cardWidth }}
      accessibilityRole='button'
    >
      <View
        className='overflow-hidden rounded-[28px] p-5'
        style={{ minHeight: 196, backgroundColor: solid ?? '#FFFFFF', shadowColor: colors.primary900, shadowOpacity: solid ? 0.2 : 0.08, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 4 }}
      >
        <View className='absolute -right-10 -top-10 h-40 w-40 rounded-full' style={{ backgroundColor: solid ? 'rgba(255,255,255,0.16)' : ac.bg }} />
        <View className='absolute -bottom-12 -left-8 h-28 w-28 rounded-full' style={{ backgroundColor: solid ? 'rgba(0,0,0,0.07)' : 'transparent' }} />
        <IconBadge icon={asIcon(item.ikon, 'stats-chart')} accent={solid ? { fg: solid, bg: '#FFFFFF' } : ac} solid={!solid} />
        <Text className={`mt-3 font-bold text-[14px] leading-5 ${solid ? 'text-white' : 'text-ink'}`} numberOfLines={2}>
          {item.judul}
        </Text>
        <View className='flex-1 justify-end pt-3'>
          <View className='flex-row items-end justify-between'>
            <View>
              <AngkaNaik teks={item.nilai} className={`font-extrabold text-[26px] ${solid ? 'text-white' : 'text-primary-700'}`} maxFontSizeMultiplier={1.2} />
              <Text className={`font-medium text-[12px] ${solid ? 'text-white/85' : 'text-muted'}`}>
                {item.satuan} · {item.periode}
              </Text>
            </View>
            <View className='h-9 w-9 items-center justify-center rounded-full' style={{ backgroundColor: solid ? '#FFFFFF' : ac.fg }}>
              <Ionicons name='arrow-forward' size={18} color={solid ?? '#fff'} />
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

/** Baris indikator untuk daftar (dengan tombol bookmark). */
export function IndicatorRow({ item }: { item: Indikator }) {
  const { isBookmarked, toggle } = useBookmarks();
  const saved = isBookmarked(item.id);
  return (
    <Card className="mx-5 mb-3 p-4">
      <Pressable onPress={() => router.push({ pathname: '/indikator/[id]', params: { id: item.id } })} className="flex-row items-center">
        <IconBadge icon={asIcon(item.ikon, 'stats-chart')} accent={accentFor(item.id)} />
        <View className="ml-3.5 flex-1">
          <Text className="font-bold text-[14px] leading-5 text-ink" numberOfLines={2}>
            {item.judul}
          </Text>
          <Text className="mt-0.5 font-medium text-[12px] text-muted">{item.kategori}</Text>
          <View className="mt-1.5 flex-row items-baseline">
            <AngkaNaik teks={item.nilai} className="font-extrabold text-[20px] text-primary-700" />
            <Text className="ml-1.5 font-medium text-[12px] text-muted">
              {item.satuan} · {item.periode}
            </Text>
          </View>
        </View>
        <Pressable onPress={() => toggle(item.id)} hitSlop={10} accessibilityLabel={saved ? 'Hapus dari tersimpan' : 'Simpan indikator'} className="ml-2 h-10 w-10 items-center justify-center rounded-full bg-surface">
          <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={19} color={saved ? colors.orange : colors.muted} />
        </Pressable>
      </Pressable>
    </Card>
  );
}

/** Buka berkas PDF; di versi demo berkasnya tidak ada, jadi tampilkan penjelasan. */
function bukaPdf(url?: string) {
  if (env.demo) pesanDemo('Berkas PDF diambil dari server BPS dan tidak disertakan di versi demo.');
  else if (url) Linking.openURL(url);
}

export function PublicationRow({ item }: { item: Publikasi }) {
  return (
    <Pressable
      onPress={() => bukaPdf(item.pdfUrl)}
      disabled={!env.demo && !item.pdfUrl}
      className=""
      accessibilityRole="button"
      accessibilityLabel={`Buka publikasi ${item.judul}`}
    >
      <Card className="mx-5 mb-3 flex-row items-center p-3">
        <CoverArt color={item.warna} size={72} uri={item.sampulUrl} />
        <View className="ml-3.5 flex-1">
          <Text className="font-bold text-[13.5px] leading-5 text-ink" numberOfLines={3}>
            {item.judul}
          </Text>
          <View className="mt-1.5 flex-row items-center">
            <Ionicons name="calendar-outline" size={13} color={colors.muted} />
            <Text className="ml-1 font-medium text-[12px] text-muted">{formatTanggal(item.tanggalRilis)}</Text>
          </View>
        </View>
        {env.demo || item.pdfUrl ? (
          <View className="ml-2 h-9 w-9 items-center justify-center rounded-full bg-primary-100">
            <Ionicons name="download-outline" size={18} color={colors.primary700} />
          </View>
        ) : null}
      </Card>
    </Pressable>
  );
}

/** Kartu BRS seperti di web: thumbnail, tanggal, judul. Ketuk membuka PDF. */
export function BrsCard({ item }: { item: Brs }) {
  return (
    <Pressable
      onPress={() => bukaPdf(item.pdfUrl)}
      disabled={!env.demo && !item.pdfUrl}
      className=""
      accessibilityRole="button"
      accessibilityLabel={`Buka BRS ${item.judul}`}
    >
      <Card className="mx-5 mb-3 flex-row p-3">
        <CoverArt color={colors.orange} icon="megaphone" size={76} uri={item.thumbnailUrl} className="rounded-xl" />
        <View className="ml-3.5 flex-1 justify-center">
          <Text className="font-medium text-[12px] text-muted">{formatTanggal(item.tanggal)}</Text>
          <Text className="mt-1 font-bold text-[13.5px] leading-5 text-ink" numberOfLines={4}>
            {item.judul}
          </Text>
        </View>
      </Card>
    </Pressable>
  );
}

export function InfografisCard({ item, fluid }: { item: Infografis; fluid?: boolean }) {
  const { cardWidth } = useLayout();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        className={` ${fluid ? 'w-full' : 'mr-3.5'}`}
        style={fluid ? undefined : { width: cardWidth * 0.88 }}
        accessibilityRole='button'
        accessibilityLabel={`Pratinjau infografis ${item.judul}`}
      >
        <CoverArt color={item.warna} icon='image' className='w-full rounded-[24px]' ratio={0.82} uri={item.gambarUrl} />
        <View className='absolute right-2.5 top-2.5 h-8 w-8 items-center justify-center rounded-full' style={{ backgroundColor: 'rgba(0,0,0,0.45)' }}>
          <Ionicons name='expand' size={16} color='#fff' />
        </View>
        <Text className='mt-2.5 font-bold text-[13px] leading-[18px] text-ink' numberOfLines={2}>
          {item.judul}
        </Text>
        <Text className='mt-0.5 font-medium text-[11.5px] text-muted'>{formatTanggal(item.tanggal)}</Text>
      </Pressable>
      <ImagePreview
        visible={open}
        onClose={() => setOpen(false)}
        uri={item.gambarUrl}
        judul={item.judul}
        tanggal={item.tanggal}
        asliUrl={item.unduhUrl ?? item.gambarUrl}
      />
    </>
  );
}
