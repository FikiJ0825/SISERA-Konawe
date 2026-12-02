# Notifikasi SI LAIKA: panduan pemasangan

Ada tiga jenis notifikasi:

| Jenis | Cara kerja | Expo Go | APK (Android) | iOS build |
|---|---|---|---|---|
| Daftar di dalam app | Dicek saat app dibuka (sudah ada sebelumnya) | Ya | Ya | Ya |
| **Pengingat harian** (lokal) | Dijadwalkan di HP, pukul 09.00, tanpa server | Ya (nada bawaan) | Ya (nada khas) | Ya |
| **Data baru BPS** (push) | Server cek WebAPI BPS tiap 3 jam, kirim lewat Expo Push | **Tidak** | Ya | Butuh Apple Developer Program |

Pengguna mengaktifkan keduanya sendiri lewat saklar di layar **Notifikasi** (opt-in).

## File terkait
- App: `src/lib/pushNotifikasi.ts`, `src/hooks/useNotifikasi.tsx`, `app/notifikasi.tsx`
- Nada: `assets/sounds/silaika_notif.wav` (didaftarkan di plugin `expo-notifications`, `app.json`)
- Konfigurasi Firebase opsional: `app.config.js`
- Server: `supabase/migrations/20261202000000_push_notifikasi.sql`, `supabase/functions/notify-new-data/index.ts`

## Langkah 1 — Firebase (sekali, sebaiknya dengan akun resmi BPS)
1. Buka console.firebase.google.com → buat proyek (mis. "SI LAIKA").
2. Tambah aplikasi **Android** dengan package `id.go.bps.konawekab.silaika` → unduh `google-services.json`.
3. Project settings → **Service accounts** → *Generate new private key*. File JSON ini **RAHASIA**: simpan di luar repo (sudah di-.gitignore dengan pola `*firebase-adminsdk*.json`).

## Langkah 2 — EAS
1. Simpan `google-services.json` sebagai environment variable bertipe file (tidak masuk git, karena push protection GitHub akan memblokir API key Google di dalamnya):
   ```powershell
   eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --environment preview --environment production --visibility secret
   ```
   Untuk uji lokal (mis. `npx expo prebuild`), cukup taruh file di root proyek; `app.config.js` memakainya otomatis.
2. Unggah kunci service account untuk FCM V1:
   ```powershell
   eas credentials -p android
   ```
   Pilih profil → *Google Service Account* → *Manage your Google Service Account Key for Push Notifications (FCM V1)* → unggah file JSON dari langkah 1.3.

## Langkah 3 — Supabase
1. Terapkan migrasi (tabel `device_tokens`, `push_seen`, fungsi `register_device`/`unregister_device`):
   ```powershell
   npx supabase db push
   ```
2. Buat secret acak untuk pemanggilan terjadwal, lalu set:
   ```powershell
   npx supabase secrets set NOTIFY_CRON_SECRET=<string-acak-panjang>
   ```
   (`BPS_API_KEY` sudah ada dari `bps-proxy`. `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` disediakan otomatis oleh Supabase.)
3. Deploy function:
   ```powershell
   npx supabase functions deploy notify-new-data
   ```
4. Dashboard Supabase → Database → **Extensions**: aktifkan `pg_cron` dan `pg_net`.
5. SQL Editor: simpan nilai di Vault (bukan di kode), lalu jadwalkan tiap 3 jam:
   ```sql
   select vault.create_secret('https://<ref>.supabase.co', 'silaika_project_url');
   select vault.create_secret('<kunci anon>', 'silaika_anon_key');
   select vault.create_secret('<NOTIFY_CRON_SECRET yang sama>', 'silaika_cron_secret');

   select cron.schedule(
     'silaika-notify-new-data',
     '0 */3 * * *',
     $$
     select net.http_post(
       url := (select decrypted_secret from vault.decrypted_secrets where name = 'silaika_project_url')
              || '/functions/v1/notify-new-data',
       headers := jsonb_build_object(
         'Content-Type', 'application/json',
         'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'silaika_anon_key'),
         'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'silaika_cron_secret')
       ),
       body := '{}'::jsonb,
       timeout_milliseconds := 30000
     );
     $$
   );
   ```
   Pemanggilan pertama hanya mencatat data yang sudah ada (tanpa kirim), agar pengguna tidak dibanjiri.

## Langkah 4 — Uji
1. `npm run build:android`, pasang APK di HP Android.
2. Layar Notifikasi → aktifkan **Data baru BPS** dan **Pengingat harian** → izinkan notifikasi.
3. Supabase → Table editor → `device_tokens`: token HP muncul.
4. Uji kirim tanpa menunggu data baru: hapus satu baris di `push_seen` (mis. publikasi terbaru), lalu panggil function langsung (PowerShell):
   ```powershell
   curl.exe -X POST "https://<ref>.supabase.co/functions/v1/notify-new-data" -H "Authorization: Bearer <kunci anon>" -H "x-cron-secret: <NOTIFY_CRON_SECRET>"
   ```
   Tutup app dulu: notifikasi harus muncul dengan nada khas, dan mengetuknya membuka halaman terkait.
5. Pengingat harian di Expo Go/iOS: aktifkan saklar, tutup app, tunggu pukul 09.00.

## Mengganti nada
- Ganti file `assets/sounds/silaika_notif.wav` (format `.wav`, 1–3 detik, ≤30 detik untuk iOS, nama huruf kecil tanpa spasi). Pakai suara buatan sendiri atau berlisensi bebas; jangan potongan lagu.
- Android menyimpan nada di channel yang sudah dibuat di HP dan **tidak bisa diubah**. Bila nada diganti, ubah id channel (mis. `data-baru` → `data-baru-v2`) di `src/lib/pushNotifikasi.ts` **dan** `supabase/functions/notify-new-data/index.ts`, lalu build ulang.
- Nada bawaan saat ini disintesis (dua nada "chime", bebas hak cipta).

## iOS nanti
Push jarak jauh iOS butuh Apple Developer Program dan kunci APNs (diatur lewat `eas credentials -p ios`). Kode app dan server sudah siap; tidak ada perubahan kode selain build iOS.

## Privasi
Token push adalah data perangkat. Privacy policy dan form Data Safety Play Store harus menyebutkan: token disimpan di Supabase hanya untuk mengirim notifikasi, dihapus saat saklar dimatikan atau app di-uninstall.
