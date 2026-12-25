import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { PressableScale as Pressable } from '@/components/motion';
import { namaLibur, TAHUN_TERSEDIA } from '@/data/hariLibur';
import { PanahPutar, PanelBuka } from '@/components/motion';
import { colors } from '@/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const HARI_PENUH = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
/** Kepala kolom kalender, minggu dimulai hari Senin. */
const KOLOM = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
/** Batas bulan ke depan yang bisa dipilih. */
const MAKS_BULAN = 12;
const MERAH = '#D9483B';
const MERAH_LEMBUT = '#FCE9E7';

export const formatTanggal = (d: Date) => `${HARI_PENUH[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;

const akhirPekan = (d: Date) => d.getDay() === 0 || d.getDay() === 6;
const libur = (d: Date) => akhirPekan(d) || !!namaLibur(d);

/** Hari kerja pertama yang bisa diajukan (paling cepat besok). */
function hariPertama() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  do d.setDate(d.getDate() + 1);
  while (libur(d));
  return d;
}

type DropdownProps = {
  label: string;
  icon: IconName;
  placeholder: string;
  value?: string;
  error?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
};

/** Kotak pilihan yang membuka panel di bawahnya. */
function Dropdown({ label, icon, placeholder, value, error, open, onToggle, children }: DropdownProps) {
  const garis = error ? colors.orange : open ? colors.primary600 : colors.line;
  return (
    <View className="mb-4">
      <Text className="mb-1.5 font-bold text-[13px] text-ink">
        {label}
        <Text className="text-orange"> *</Text>
      </Text>
      <View className="overflow-hidden rounded-2xl" style={{ borderWidth: 1, borderColor: garis, backgroundColor: open ? '#FFFFFF' : colors.surface }}>
        <Pressable onPress={onToggle} haptic="ringan" scaleTo={0.985} className="" accessibilityRole="button" accessibilityLabel={`${label}: ${value ?? placeholder}`} accessibilityState={{ expanded: open }}>
          <View className="flex-row items-center px-3" style={{ minHeight: 52 }}>
            <View className="h-8 w-8 items-center justify-center rounded-xl" style={{ backgroundColor: value ? colors.primary700 : colors.primary100 }}>
              <Ionicons name={icon} size={17} color={value ? '#FFFFFF' : colors.primary600} />
            </View>
            <Text numberOfLines={1} className="mx-3 flex-1 text-[14px]" style={{ color: value ? colors.ink : colors.muted }} maxFontSizeMultiplier={1.2}>
              <Text className={value ? 'font-bold' : 'font-medium'}>{value ?? placeholder}</Text>
            </Text>
            <PanahPutar open={open} size={18} color={colors.muted} />
          </View>
        </Pressable>
        {open ? <PanelBuka style={{ borderTopWidth: 1, borderTopColor: colors.line }}>{children}</PanelBuka> : null}
      </View>
      {error ? <Text className="mt-1 font-medium text-[12px] text-orange">{error}</Text> : null}
    </View>
  );
}

function TombolBulan({ icon, label, disabled, onPress }: { icon: IconName; label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} className="" accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }}>
      <View className="h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: colors.surface, opacity: disabled ? 0.35 : 1 }}>
        <Ionicons name={icon} size={18} color={colors.ink} />
      </View>
    </Pressable>
  );
}

/** Dropdown berisi kalender. Hanya hari kerja (bukan tanggal merah) mulai besok yang bisa dipilih. */
export function DatePicker({
  value,
  onChange,
  error,
  open,
  onToggle,
}: {
  value?: Date;
  onChange: (d: Date) => void;
  error?: string;
  open: boolean;
  onToggle: () => void;
}) {
  const min = hariPertama();
  // Bulan yang tampil, dihitung sebagai selisih dari bulan hari kerja pertama.
  const [geser, setGeser] = useState(0);
  const awal = new Date(min.getFullYear(), min.getMonth() + geser, 1);
  const kosong = (awal.getDay() + 6) % 7;
  const jumlah = new Date(awal.getFullYear(), awal.getMonth() + 1, 0).getDate();
  const sel: (Date | null)[] = [
    ...Array<null>(kosong).fill(null),
    ...Array.from({ length: jumlah }, (_, i) => new Date(awal.getFullYear(), awal.getMonth(), i + 1)),
  ];
  // Akhir pekan sudah jelas libur, jadi keterangan hanya untuk tanggal merah di hari kerja.
  const tanggalMerah = sel.filter((d): d is Date => !!d && !!namaLibur(d) && !akhirPekan(d));

  return (
    <Dropdown label="Tanggal usulan" icon="calendar" placeholder="Pilih tanggal" value={value && formatTanggal(value)} error={error} open={open} onToggle={onToggle}>
      <View className="p-3">
        <View className="mb-2 flex-row items-center justify-between">
          <TombolBulan icon="chevron-back" label="Bulan sebelumnya" disabled={geser === 0} onPress={() => setGeser(geser - 1)} />
          <Text className="font-extrabold text-[14px] text-ink" maxFontSizeMultiplier={1.2}>
            {BULAN[awal.getMonth()]} {awal.getFullYear()}
          </Text>
          <TombolBulan icon="chevron-forward" label="Bulan berikutnya" disabled={geser === MAKS_BULAN} onPress={() => setGeser(geser + 1)} />
        </View>

        <View className="flex-row">
          {KOLOM.map((k, i) => (
            <Text key={k} className="flex-1 py-1 text-center font-bold text-[11px]" style={{ color: i > 4 ? colors.orange : colors.muted }} maxFontSizeMultiplier={1.1}>
              {k}
            </Text>
          ))}
        </View>

        <View className="flex-row flex-wrap">
          {sel.map((d, i) => {
            if (!d) return <View key={`kosong-${i}`} style={{ width: `${100 / 7}%` }} />;
            const off = libur(d) || d < min;
            const on = value?.getTime() === d.getTime();
            const merah = namaLibur(d);
            return (
              <View key={d.getDate()} style={{ width: `${100 / 7}%` }}>
                <Pressable
                  onPress={() => onChange(d)}
                  haptic="ringan"
                  scaleTo={0.88}
                  disabled={off}
                  className="items-center py-0.5"
                  accessibilityRole="button"
                  accessibilityLabel={merah ? `${formatTanggal(d)}, libur ${merah}` : formatTanggal(d)}
                  accessibilityState={{ selected: on, disabled: off }}
                >
                  <View className="h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: on ? colors.primary700 : merah ? MERAH_LEMBUT : off ? 'transparent' : colors.primary50 }}>
                    <Text
                      className={off && !merah ? 'font-medium text-[13px]' : 'font-bold text-[13px]'}
                      style={{ color: on ? '#FFFFFF' : merah ? MERAH : akhirPekan(d) ? colors.orange : off ? colors.muted : colors.ink, opacity: off && !merah ? 0.45 : 1 }}
                      maxFontSizeMultiplier={1.1}
                    >
                      {d.getDate()}
                    </Text>
                  </View>
                </Pressable>
              </View>
            );
          })}
        </View>

        {tanggalMerah.length ? (
          <View className="mt-2 rounded-xl px-3 py-2" style={{ backgroundColor: MERAH_LEMBUT }}>
            {tanggalMerah.map((d) => (
              <View key={d.getDate()} className="flex-row py-0.5">
                <Text className="w-6 font-extrabold text-[11.5px]" style={{ color: MERAH }} maxFontSizeMultiplier={1.2}>
                  {d.getDate()}
                </Text>
                <Text className="flex-1 font-medium text-[11.5px] text-ink" maxFontSizeMultiplier={1.2}>
                  {namaLibur(d)}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <View className="mt-2 flex-row items-center justify-center">
          <Ionicons name="information-circle" size={14} color={colors.muted} />
          <Text className="ml-1 shrink font-medium text-[11.5px] text-muted">
            {TAHUN_TERSEDIA.has(awal.getFullYear()) ? 'Sabtu, Minggu, dan tanggal merah libur.' : `Tanggal merah ${awal.getFullYear()} belum tersedia.`}
          </Text>
        </View>
      </View>
    </Dropdown>
  );
}

/** Dropdown jam, dikelompokkan pagi dan siang. */
export function TimePicker({
  options,
  value,
  onChange,
  error,
  open,
  onToggle,
}: {
  options: string[];
  value?: string;
  onChange: (jam: string) => void;
  error?: string;
  open: boolean;
  onToggle: () => void;
}) {
  const grup = [
    { judul: 'Pagi', ikon: 'partly-sunny' as const, isi: options.filter((j) => Number(j.slice(0, 2)) < 12) },
    { judul: 'Siang', ikon: 'sunny' as const, isi: options.filter((j) => Number(j.slice(0, 2)) >= 12) },
  ].filter((g) => g.isi.length);

  return (
    <Dropdown label="Jam (WITA)" icon="time" placeholder="Pilih jam" value={value && `${value} WITA`} error={error} open={open} onToggle={onToggle}>
      <View className="py-1.5">
        {grup.map((g) => (
          <View key={g.judul}>
            <View className="flex-row items-center px-4 pb-1 pt-2">
              <Ionicons name={g.ikon} size={13} color={colors.orange} />
              <Text className="ml-1.5 font-extrabold text-[11px] uppercase tracking-wider text-muted">{g.judul}</Text>
            </View>
            {g.isi.map((j) => {
              const on = value === j;
              return (
                <Pressable key={j} onPress={() => onChange(j)} haptic="ringan" scaleTo={0.985} className="" accessibilityRole="button" accessibilityState={{ selected: on }}>
                  <View className="mx-1.5 flex-row items-center justify-between rounded-xl px-2.5" style={{ minHeight: 42, backgroundColor: on ? colors.primary100 : 'transparent' }}>
                    <Text className={on ? 'font-bold text-[14px]' : 'font-medium text-[14px]'} style={{ color: on ? colors.primary800 : colors.ink }} maxFontSizeMultiplier={1.2}>
                      {j} WITA
                    </Text>
                    {on ? <Ionicons name="checkmark-circle" size={19} color={colors.primary700} /> : null}
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </Dropdown>
  );
}
