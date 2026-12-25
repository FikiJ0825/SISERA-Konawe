// Kirim push "data baru" SI LAIKA. Dipanggil terjadwal (pg_cron, tiap 3 jam) — lihat docs/notifikasi-push.md.
//
// Alur: ambil publikasi, BRS, dan infografis terbaru Kab. Konawe dari WebAPI BPS → bandingkan dengan tabel
// push_seen → item baru dicatat lalu dikirim ke semua token di device_tokens lewat Expo Push API.
// Pemanggilan pertama (push_seen kosong) hanya mencatat acuan tanpa mengirim, agar pengguna tidak dibanjiri.
//
// Secret yang dipakai (Supabase → Edge Functions → Secrets):
//   BPS_API_KEY          — sama dengan bps-proxy
//   NOTIFY_CRON_SECRET   — harus sama dengan header x-cron-secret dari pg_cron
//   EXPO_ACCESS_TOKEN    — opsional, bila "Enhanced push security" diaktifkan di akun Expo
// SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY disediakan otomatis oleh Supabase (tidak di app/repo).

import { createClient } from 'npm:@supabase/supabase-js@2';

const BPS_BASE = 'https://webapi.bps.go.id/v1/api';
const DOMAIN = Deno.env.get('BPS_DOMAIN_CODE') ?? '7403';
const EXPO_PUSH = 'https://exp.host/--/api/v2/push/send';
// Harus sama dengan CHANNEL_DATA dan nama file nada di src/lib/pushNotifikasi.ts.
const CHANNEL = 'data-baru';
const NADA = 'silaika_notif.wav';

type Sumber = { model: string; idField: string; prefix: string; label: string; href: string };
const SUMBER: Sumber[] = [
  { model: 'publication', idField: 'pub_id', prefix: 'pub', label: 'Publikasi', href: '/publikasi' },
  { model: 'pressrelease', idField: 'brs_id', prefix: 'brs', label: 'Berita Resmi Statistik', href: '/brs' },
  { model: 'infographic', idField: 'inf_id', prefix: 'info', label: 'Infografis', href: '/infografis' },
];

type Item = { id: string; judul: string; sumber: Sumber };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });

/** Judul infografis BPS sering berakhiran "(1)2026-10-01". */
const rapikan = (s: string) => s.replace(/\s*\(\d+\)\d{4}-\d{2}-\d{2}\s*$/, '').replace(/\s+/g, ' ').trim();

async function ambil(s: Sumber, key: string): Promise<Item[]> {
  const url = `${BPS_BASE}/list/model/${s.model}/domain/${DOMAIN}/key/${key}?lang=ind&page=1`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${s.model}: HTTP ${res.status}`);
  const j = await res.json();
  if (j['data-availability'] !== 'available' || !Array.isArray(j.data)) return [];
  const rows = (j.data[1] ?? []) as Record<string, unknown>[];
  return rows
    .slice(0, 20)
    .filter((r) => r[s.idField] != null)
    .map((r) => ({ id: `${s.prefix}:${r[s.idField]}`, judul: rapikan(String(r.title ?? '')), sumber: s }));
}

/** Satu pesan per jenis data agar tidak membanjiri. */
function susunPesan(baru: Item[]) {
  return SUMBER.flatMap((s) => {
    const xs = baru.filter((b) => b.sumber === s);
    if (xs.length === 0) return [];
    return [
      {
        title: xs.length === 1 ? `${s.label} baru` : `${xs.length} ${s.label} baru`,
        body: xs.length === 1 ? xs[0].judul : `${xs[0].judul} dan ${xs.length - 1} lainnya`,
        href: s.href,
      },
    ];
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ status: 'error', message: 'Method not allowed' }, 405);
  const secret = Deno.env.get('NOTIFY_CRON_SECRET');
  if (!secret || req.headers.get('x-cron-secret') !== secret) return json({ status: 'error', message: 'Unauthorized' }, 401);
  const key = Deno.env.get('BPS_API_KEY');
  if (!key) return json({ status: 'error', message: 'BPS_API_KEY belum diset' }, 500);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });

  // Sumber yang gagal dilewati (tidak dicatat), dicoba lagi di jadwal berikutnya.
  const hasil = await Promise.allSettled(SUMBER.map((s) => ambil(s, key)));
  const items = hasil.flatMap((h) => (h.status === 'fulfilled' ? h.value : []));
  const gagal = hasil.flatMap((h, i) => (h.status === 'rejected' ? [SUMBER[i].model] : []));
  if (items.length === 0) return json({ status: 'ok', baru: 0, dikirim: 0, gagal });

  const { count, error: eCount } = await db.from('push_seen').select('id', { count: 'exact', head: true });
  if (eCount) return json({ status: 'error', message: eCount.message }, 500);
  const pertama = (count ?? 0) === 0;

  const { data: seen, error: eSeen } = await db.from('push_seen').select('id').in('id', items.map((i) => i.id));
  if (eSeen) return json({ status: 'error', message: eSeen.message }, 500);
  const sudah = new Set((seen ?? []).map((r) => r.id as string));
  const baru = items.filter((i) => !sudah.has(i.id));
  if (baru.length === 0) return json({ status: 'ok', baru: 0, dikirim: 0, gagal });

  const { error: eIns } = await db.from('push_seen').upsert(baru.map((b) => ({ id: b.id })), { ignoreDuplicates: true });
  if (eIns) return json({ status: 'error', message: eIns.message }, 500);
  if (pertama) return json({ status: 'ok', pertama: true, dicatat: baru.length, dikirim: 0, gagal });

  const { data: tokens, error: eTok } = await db.from('device_tokens').select('token');
  if (eTok) return json({ status: 'error', message: eTok.message }, 500);
  const pesan = susunPesan(baru);
  const kiriman = (tokens ?? []).flatMap((t) =>
    pesan.map((p) => ({
      to: t.token as string,
      title: p.title,
      body: p.body,
      sound: NADA,
      channelId: CHANNEL,
      priority: 'high',
      data: { href: p.href },
    })),
  );

  const headers: Record<string, string> = { Accept: 'application/json', 'Content-Type': 'application/json' };
  const expoToken = Deno.env.get('EXPO_ACCESS_TOKEN');
  if (expoToken) headers.Authorization = `Bearer ${expoToken}`;

  let terkirim = 0;
  const tidakTerdaftar = new Set<string>();
  for (let i = 0; i < kiriman.length; i += 100) {
    const batch = kiriman.slice(i, i + 100);
    const res = await fetch(EXPO_PUSH, { method: 'POST', headers, body: JSON.stringify(batch) });
    const j = await res.json().catch(() => ({}));
    const tiket = (j.data ?? []) as { status: string; details?: { error?: string } }[];
    tiket.forEach((t, k) => {
      if (t.status === 'ok') terkirim++;
      else if (t.details?.error === 'DeviceNotRegistered') tidakTerdaftar.add(batch[k].to);
    });
  }
  // Token aplikasi yang sudah di-uninstall dibersihkan.
  if (tidakTerdaftar.size) await db.from('device_tokens').delete().in('token', [...tidakTerdaftar]);

  return json({ status: 'ok', baru: baru.length, perangkat: tokens?.length ?? 0, dikirim: terkirim, dihapus: tidakTerdaftar.size, gagal });
});
