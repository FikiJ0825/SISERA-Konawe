import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { Chip, Field } from '@/components/form';
import { Card, IconBadge, Screen, ScreenHeader } from '@/components/ui';
import { bukaWhatsApp } from '@/lib/whatsapp';
import { colors } from '@/theme';

type Metode = 'offline' | 'daring';

const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const HARI_PENUH = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const JAM = ['08.30', '09.30', '10.30', '13.30', '14.30', '15.30'];

/** Hari kerja (Senin-Jumat) mulai besok, 10 hari ke depan. */
function hariKerja() {
  const out: { key: string; label: string; penuh: string }[] = [];
  const d = new Date();
  while (out.length < 10) {
    d.setDate(d.getDate() + 1);
    const w = d.getDay();
    if (w === 0 || w === 6) continue;
    out.push({
      key: `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`,
      label: `${HARI[w]}, ${d.getDate()} ${BULAN[d.getMonth()]}`,
      penuh: `${HARI_PENUH[w]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`,
    });
  }
  return out;
}

const METODE: { id: Metode; judul: string; ket: string; ikon: 'business' | 'videocam' }[] = [
  { id: 'offline', judul: 'Offline', ket: 'Datang ke kantor BPS Kabupaten Konawe', ikon: 'business' },
  { id: 'daring', judul: 'Zoom / Meet', ket: 'Daring; tautan dikirim admin setelah konfirmasi', ikon: 'videocam' },
];

export default function Konsultasi() {
  const hari = useMemo(hariKerja, []);
  const [metode, setMetode] = useState<Metode>('offline');
  const [tanggal, setTanggal] = useState<string>();
  const [jam, setJam] = useState<string>();
  const [nama, setNama] = useState('');
  const [profesi, setProfesi] = useState('');
  const [topik, setTopik] = useState('');
  const [hp, setHp] = useState('');
  const [email, setEmail] = useState('');
  const [err, setErr] = useState<Record<string, string>>({});

  function kirim() {
    const e: Record<string, string> = {};
    if (!nama.trim()) e.nama = 'Nama wajib diisi.';
    if (!profesi.trim()) e.profesi = 'Profesi atau instansi wajib diisi.';
    if (!topik.trim()) e.topik = 'Topik konsultasi wajib diisi.';
    const digit = hp.replace(/\D/g, '');
    if (digit.length < 9 || digit.length > 14) e.hp = 'Nomor HP tidak valid (9-14 digit).';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = 'Format email tidak valid.';
    if (!tanggal) e.tanggal = 'Pilih tanggal.';
    if (!jam) e.jam = 'Pilih jam.';
    setErr(e);
    if (Object.keys(e).length) {
      Alert.alert('Data belum lengkap', 'Periksa kembali isian yang ditandai.');
      return;
    }
    const tgl = hari.find((h) => h.key === tanggal)?.penuh ?? '';
    const pesan = [
      'Halo Admin BPS Kabupaten Konawe, saya ingin mengajukan konsultasi statistik tatap muka.',
      '',
      `Metode: ${metode === 'offline' ? 'Offline (datang ke kantor)' : 'Daring (Zoom/Meet)'}`,
      `Jadwal usulan: ${tgl}, pukul ${jam} WITA`,
      `Nama: ${nama.trim()}`,
      `Profesi/Instansi: ${profesi.trim()}`,
      `Topik konsultasi: ${topik.trim()}`,
      `No. HP: ${digit}`,
      email.trim() ? `Email: ${email.trim()}` : null,
      '',
      'Mohon konfirmasi ketersediaan jadwal. Terima kasih.',
    ]
      .filter((l) => l !== null)
      .join('\n');
    bukaWhatsApp(pesan);
  }

  return (
    <Screen header={<ScreenHeader title="Konsultasi Statistik" subtitle="Ajukan jadwal konsultasi tatap muka" onBack />}>
      <View className="px-5 pt-5">
        <Card className="flex-row items-center p-4">
          <IconBadge icon="logo-whatsapp" accent={2} />
          <Text className="ml-3.5 flex-1 font-medium text-[12.5px] leading-[18px] text-muted">
            Butuh jawaban cepat? Chat langsung lewat <Text className="font-bold text-ink">Walistik</Text> (tombol WhatsApp hijau di layar utama). Formulir ini untuk konsultasi terjadwal.
          </Text>
        </Card>

        <Text className="mb-2.5 mt-6 font-extrabold text-[13px] uppercase tracking-wider text-muted">Metode tatap muka</Text>
        <View className="flex-row" style={{ gap: 12 }}>
          {METODE.map((m) => {
            const on = metode === m.id;
            return (
              <Pressable key={m.id} onPress={() => setMetode(m.id)} className="flex-1 active:opacity-85" accessibilityRole="radio" accessibilityState={{ selected: on }}>
                <View className="rounded-3xl p-4" style={{ backgroundColor: on ? colors.primary700 : '#FFFFFF', minHeight: 132, borderWidth: 1, borderColor: on ? colors.primary700 : colors.line }}>
                  <IconBadge icon={m.ikon} accent={on ? { fg: '#FFFFFF', bg: 'rgba(255,255,255,0.22)' } : 0} />
                  <Text className="mt-3 font-bold text-[14px]" style={{ color: on ? '#FFFFFF' : colors.ink }}>{m.judul}</Text>
                  <Text className="mt-0.5 font-medium text-[11.5px] leading-4" style={{ color: on ? 'rgba(255,255,255,0.85)' : colors.muted }}>{m.ket}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <Card className="mt-6 p-5">
          <Text className="mb-2 font-bold text-[13px] text-ink">Tanggal usulan <Text className="text-orange">*</Text></Text>
          <View className="flex-row flex-wrap">
            {hari.map((h) => (
              <Chip key={h.key} label={h.label} selected={tanggal === h.key} onPress={() => setTanggal(h.key)} />
            ))}
          </View>
          {err.tanggal ? <Text className="mb-2 font-medium text-[12px] text-orange">{err.tanggal}</Text> : null}

          <Text className="mb-2 mt-2 font-bold text-[13px] text-ink">Jam (WITA) <Text className="text-orange">*</Text></Text>
          <View className="flex-row flex-wrap">
            {JAM.map((j) => (
              <Chip key={j} label={j} selected={jam === j} onPress={() => setJam(j)} />
            ))}
          </View>
          {err.jam ? <Text className="mb-2 font-medium text-[12px] text-orange">{err.jam}</Text> : null}

          <View className="mt-4">
            <Field label="Nama" required value={nama} onChangeText={setNama} error={err.nama} placeholder="Nama lengkap" autoCapitalize="words" />
            <Field label="Profesi / Instansi" required value={profesi} onChangeText={setProfesi} error={err.profesi} placeholder="Mis. Mahasiswa, Dinas Pertanian" autoCapitalize="words" />
            <Field label="Topik konsultasi" required value={topik} onChangeText={setTopik} error={err.topik} placeholder="Data atau hal yang ingin dikonsultasikan" multiline />
            <Field label="No. HP (WhatsApp)" required value={hp} onChangeText={setHp} error={err.hp} placeholder="08xxxxxxxxxx" keyboardType="phone-pad" />
            <Field label="Email" value={email} onChangeText={setEmail} error={err.email} placeholder="nama@email.com" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} />
          </View>

          <Pressable onPress={kirim} className="h-12 flex-row items-center justify-center rounded-2xl bg-orange active:opacity-85" accessibilityRole="button">
            <Ionicons name="logo-whatsapp" size={20} color="#fff" />
            <Text className="ml-2 font-bold text-[14px] text-white">Kirim ke WhatsApp Admin</Text>
          </Pressable>
          <Text className="mt-3 text-center font-medium text-[11.5px] leading-4 text-muted">
            Anda akan diarahkan ke WhatsApp admin dengan pesan terisi. Data tidak disimpan di aplikasi.
          </Text>
        </Card>
      </View>
    </Screen>
  );
}
