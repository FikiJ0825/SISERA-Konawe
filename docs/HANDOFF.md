# HANDOFF — status terakhir

Perbarui file ini di akhir setiap sesi kerja, lalu commit dan push.

**Terakhir diperbarui:** 2026-12-25 (laptop)

## Status
Integrasi WebAPI BPS (domain Kab. Konawe `7403`) selesai di kode dan proxy Supabase sudah di-deploy serta lolos uji (publikasi, indikator, SIMDASI = 200; domain lain dan path liar = 400; tanpa kunci anon = 401). Tinggal uji tiap tab di Expo Go dengan `EXPO_PUBLIC_DATA_SOURCE=api`. Default app tetap `mock`.

## Sudah selesai
- UI SI LAIKA v2 (5 tab, detail indikator, halaman menu), responsif untuk Android
- Splash logo SI LAIKA, setup Expo + EAS
- `src/services/apiSource.ts` lengkap: publikasi, BRS, infografis, berita, tabel (subcat + subject), indikator (jumlah penduduk dari SIMDASI, IPM, kemiskinan, pertumbuhan ekonomi, TPAK laki-laki/perempuan, inflasi bulanan). Diuji terhadap API asli lewat proxy lokal tiruan.
- Edge Function `supabase/functions/bps-proxy`: key BPS di secret Supabase, path di-whitelist, hanya domain 7403. **Sudah di-deploy** (butuh kunci anon di header; `verify_jwt` aktif).
- `scripts/bps-explore.mjs`: eksplorasi endpoint (key dari `.env`, sampel ke `.bps-samples/`, gitignored)
- Keep-alive Supabase via GitHub Actions (PR #1, #2)
- Laporan progres bulan 1 dan bahan presentasi (docx/pptx lokal, belum di-commit)

## Sesi 2026-12-01 (lanjutan): tabel, gambar, BRS, kontak
- **Tab Tabel** kini mengikuti web BPS: 3 kategori CSA berwarna (Demografi dan Sosial = biru, Ekonomi = oranye, Lingkungan Hidup dan Multi-domain = hijau; kartu terisi penuh warna saat dibuka) → subjek → `app/tabel-subjek/[id].tsx` (daftar tabel + cari) → `app/tabel-detail/[id].tsx` (tabel native geser horizontal + tombol Excel).
- **Penyebab tabel kosong:** endpoint `subject`/`subcat` adalah taksonomi lama dan tidak terhubung ke tabel (mis. "Agama" tidak punya tabel). Tabel (`statictable`, 280 tabel) memakai `subj_id` CSA (519–565). Peta `subj_id → kategori` ada di `KATEGORI_TABEL` (`src/services/apiSource.ts`); subjek baru yang belum terpetakan masuk kategori terakhir. Semua tabel dimuat sekali (28 halaman) lalu di-cache.
- `src/services/tabelParser.ts`: parser HTML tabel BPS (format baru dan format lama hasil ekspor Excel; colspan/rowspan). Diuji pada ±10 tabel asli.
- **Gambar:** API sudah memberi `cover`/`img`/`thumbnail`, hanya sebelumnya tidak dirender. `CoverArt` kini memakai `expo-image` (prop `uri`). Publikasi dan BRS membuka PDF saat diketuk.
- BRS, publikasi, infografis memuat sampai 5 halaman (bukan hanya 10 pertama).
- Kontak BPS Konawe: Jl. Inolobunggadue Unaaha, (0408) 2421019, bps7403@bps.go.id (telepon/email bisa diketuk).
- Belum diuji di Expo Go setelah perubahan ini.

## Sesi 2026-12-01 (tahap 2): palet, ikon, pratinjau infografis
- **Bug kartu kategori Tabel** (header putih, ikon/teks hilang): `style` berbentuk fungsi pada `Pressable` ber-`className` tidak diterapkan NativeWind. Latar kini lewat `View` statis. Hindari pola itu di tempat lain.
- **Palet baru** (`src/theme.ts` + `tailwind.config.js`, harus sinkron): biru BPS `#1E73BE`, oranye `#F28C28`, hijau `#4CAF50`, teal, ungu, kuning. `theme.accents`/`accent(i)`/`accentFor(seed)` untuk warna ikon. Header memakai `HeaderGradient` + lingkaran dekor oranye/hijau; chip aktif dan tombol utama oranye; gelembung tab bar berganti warna per tab.
- `IconBadge` (ui.tsx): wadah ikon berwarna dengan bentuk circle/squircle/rounded/pill. Dipakai di Beranda, Lainnya, indikator, Tab Tabel (ikon tematik per subjek, `IKON_SUBJEK` di apiSource). `IndicatorCard` kini prop `index` (biru/oranye/hijau/teal/ungu).
- **Pratinjau infografis:** `src/components/ImagePreview.tsx` (Modal, cubit/ketuk dua kali untuk zoom, tombol Buka asli). Ketuk kartu infografis di Beranda dan halaman Infografis.
- Belum diuji di Expo Go.

## Sesi 2026-12-02: konsultasi, Walistik, wadah ikon seragam
- **Wadah ikon seragam:** `IconBadge` kini selalu squircle 44px (prop `shape` dan bentuk pill/circle/rounded dihapus); `ShortcutTile` radius tetap. Hanya warna yang bervariasi.
- **Tombol WhatsApp Walistik melayang** (`src/components/WalistikFab.tsx`, dipasang di `app/(tabs)/_layout.tsx`, tampil di 5 tab, sembunyi saat keyboard muncul). Ikon dipotong dari logo Walistik (`assets/images/walistik-icon.png`; asli `walistik-logo.jpeg`).
- **Konsultasi Statistik** (`app/konsultasi.tsx`, menu Lainnya + pintasan Beranda): konsultasi tatap muka terjadwal, metode Offline atau Zoom/Meet (tautan dikirim admin setelah konfirmasi), tanggal/jam usulan (Senin-Jumat, slot 08.30-14.30 WITA, asumsi, belum dikonfirmasi BPS), Nama, Profesi, Topik, No. HP, Email opsional; kirim -> WhatsApp admin dengan pesan terisi (`src/lib/whatsapp.ts`). Data tidak disimpan di server.
- Nomor WhatsApp Walistik = admin: `EXPO_PUBLIC_WA_NUMBER` (default 6282211117403 di `src/config/env.ts`).
- Jalankan `npx expo start` sekali agar tipe rute `/konsultasi` ter-generate (tsc sebelum itu mengeluh soal href).
- **Notifikasi** (`src/hooks/useNotifikasi.tsx`, layar `app/notifikasi.tsx`, titik oranye di lonceng Beranda): pusat notifikasi di dalam app, tersimpan di AsyncStorage. Saat app dibuka/kembali aktif (jeda 30 menit) membandingkan publikasi, BRS, infografis terbaru dengan yang pernah dilihat (hanya sumber data api; pemakaian pertama jadi acuan tanpa notifikasi) dan memeriksa update OTA lewat expo-updates (hanya build rilis, bukan Expo Go) dengan tombol Perbarui sekarang. Belum ada push OS saat app tertutup: itu butuh development build + expo-notifications + token di Supabase. APK baru (bukan OTA) tidak terdeteksi expo-updates.
- Belum diuji di Expo Go.

## Sesi 2026-12-02 (lanjutan): persiapan keamanan & Play Store
- Audit keamanan dilakukan. Kunci BPS dan `.env` aman (tidak di git, tidak di riwayat, tidak di bundle). Repo GitHub PUBLIC, jadi jangan commit secret.
- **Package name Android:** `id.go.bps.konawekab.silaika` (`app.json`). Permanen setelah upload pertama ke Play Console.
- **`android.allowBackup: false`** di `app.json`.
- **Env build EAS:** blok `env` di profil `preview` dan `production` (`eas.json`). Isinya nilai publik (anon key, URL proxy, nomor WA), bukan `BPS_API_KEY`. Tanpa ini build cloud memakai data mock.
- `urlOrUndef` (`src/services/apiSource.ts`) hanya menerima `https://`.
- Owner EAS: `maf_logic` (`@maf_logic/sisera-konawe`), dikoreksi di `CLAUDE.md` dan `README.md`.
- **Belum dikerjakan (tahap berikutnya):**
  - Keystore belum ada; dibuat EAS saat build production pertama. Backup: `eas credentials` (Android, production), simpan di luar repo.
  - Daftar Google Play Console dan aktifkan Play App Signing (dilakukan user).
  - Privacy policy (perlu URL publik) dan form Data Safety.
  - Rate limit proxy BPS (setelah ada traffic).
  - Code signing expo-updates (setelah rilis pertama).
  - Aktifkan secret scanning di GitHub (Settings → Code security).
- Typecheck: error `/konsultasi` di `app/(tabs)/index.tsx` dan `lainnya.tsx` karena cache tipe rute belum ter-generate. Jalankan `npx expo start` sekali.

## Sesi 2026-12-02 (lanjutan): notifikasi OS
- Rencana Play Store ditunda menunggu konfirmasi bagian keuangan (PKK) BPS Konawe. Sementara build **preview** (APK) saja.
- **Notifikasi OS** (`expo-notifications`): saklar di layar Notifikasi (opt-in).
  - **Pengingat harian** lokal pukul 09.00 (jalan juga di Expo Go/iOS).
  - **Push data baru**: Edge Function `supabase/functions/notify-new-data` (tiap 3 jam via pg_cron) cek publikasi/BRS/infografis, kirim lewat Expo Push. Hanya APK/build sendiri, tidak di Expo Go; iOS butuh Apple Developer Program.
  - Nada khas `assets/sounds/silaika_notif.wav` (disintesis). Nada Android terikat channel `data-baru`/`pengingat`; ganti nada = ganti id channel.
  - Ketuk notifikasi membuka `/publikasi`, `/brs`, `/infografis`, atau `/notifikasi` (rute di-whitelist).
- `app.config.js`: `google-services.json` opsional (EAS file env `GOOGLE_SERVICES_JSON`); tanpa itu build tetap jalan, hanya push mati.
- `eas.json`: profil kini menyebut `environment` (preview/production) secara eksplisit.
- `app.json` `android.blockedPermissions`: buang izin bawaan template Expo yang tidak dipakai (baca/tulis storage, SYSTEM_ALERT_WINDOW). Izin akhir: INTERNET, VIBRATE (+ POST_NOTIFICATIONS dari expo-notifications). Dicek lewat `expo prebuild`.
- **Belum dikerjakan (oleh user, lihat `docs/notifikasi-push.md`):** proyek Firebase + `google-services.json`, kunci FCM V1 ke EAS, `npx supabase db push`, secret `NOTIFY_CRON_SECRET`, deploy `notify-new-data`, aktifkan pg_cron/pg_net + jadwal. Function belum diuji live (Deno tidak terpasang di laptop; hanya cek sintaks).

## Sesi 2026-12-14: dropdown jadwal Konsultasi
- Chip tanggal/jam diganti dropdown (`src/components/pickers.tsx`): `DatePicker` (kalender, mulai besok sampai 12 bulan ke depan, Sabtu/Minggu nonaktif) dan `TimePicker` (kelompok Pagi/Siang). Slot jam tetap 08.30, 09.30, 10.30, 13.30, 14.30, 15.30 WITA. `Chip` dihapus karena tidak terpakai.
- Libur nasional dan cuti bersama (SKB 3 Menteri) juga nonaktif: `src/data/hariLibur.ts` berisi Natal 2026 dan seluruh 2027. **Tambahkan 2028 saat SKB terbit** (sekitar September 2027); perubahan data ini bisa dikirim lewat EAS Update.
- Diuji di web (viewport 375px) dan `tsc`; belum di Expo Go/APK.

## Sesi 2026-12-18: data terbaru (tabel dinamis, jadwal rilis)
- **Temuan:** tabel statis (`statictable`, 280 tabel) BPS Konawe memang berhenti di 2018-2019 (20 tabel 2024), bukan bug app. Publikasi, BRS, berita, infografis, indikator sudah menampilkan data terbaru (2026-12-01 s.d. 2026-12-04).
- **Kategori baru "Data Terbaru (Tabel Dinamis)"** di tab Tabel (paling atas): variabel data dinamis (`model/var`, 137 variabel, 20 subjek) disusun jadi tabel di `getTabelDinamisDetail` (`apiSource.ts`): baris = wilayah/kategori, kolom = tahun (maks 12 periode) dikelompokkan per variabel turunan; kolom kosong dibuang. Id subjek `d<sub_id>`, id tabel `d<var_id>`. Data sampai 2025/2026 (PDRB triwulanan, inflasi, IPM, kependudukan, dll.). Tabel statis kini diberi label rentang tahun.
- `src/data/tahunVariabel.ts`: cuplikan tahun terakhir tiap variabel (0 = kosong, disembunyikan). Regenerasi bila perlu (cek `model/th` per variabel); variabel baru yang belum tercatat tetap tampil.
- **Jadwal Rilis** kini dari model `schedule` (kegiatan rilis BRS di kantor), bukan mock. Endpoint hanya mengembalikan 10 terbaru (halaman lain mengulang).
- Berita memuat 3 halaman (30 berita). `request()` kini mengenali `status: "Error"` (huruf besar) dan `RATE_LIMITED` dari BPS, dan membatasi 6 permintaan serempak.
- **Proxy** (`supabase/functions/bps-proxy`): whitelist `schedule`, cache memori 10 menit (key BPS dipakai bersama dan kena batas laju). **WAJIB redeploy:** `npx supabase functions deploy bps-proxy` (tanpa itu Jadwal Rilis menampilkan galat "Path tidak diizinkan").
- Diuji di web lewat proxy lokal tiruan; belum di Expo Go/APK.

## Sesi 2026-12-18 (lanjutan): unduh Excel, motion, logo di recents
- **Unduh Excel** (`src/lib/unduh.ts`, `TombolUnduh` di `src/components/motion.tsx`, layar `app/tabel-detail/[id].tsx`): tombol meminta konfirmasi ("Unduh file Excel? Batal/Unduh") sebelum apa pun dibuat. Tabel dinamis disusun jadi .xlsx di perangkat (`write-excel-file/universal-single-thread`; header bertingkat digabung, angka asli, satuan, sumber). Tabel statis mengunduh berkas Excel BPS. Simpan di cache lalu lembar bagikan (`expo-file-system` + `expo-sharing`); di web unduhan langsung. Dependensi baru: `expo-file-system`, `expo-sharing`, `write-excel-file` (**butuh APK baru**; Expo Go sudah mendukung).
- **Motion** (`src/components/motion.tsx`, hanya Reanimated, tanpa modul native baru): `PressableScale` (mengecil + pantul + haptic opsional; tidak boleh `style` berbentuk fungsi) menggantikan `Pressable` hampir di semua layar; `Muncul` (daftar muncul bergantian), `PanahPutar`/`PanelBuka` (kategori Tabel, dropdown Konsultasi), `AngkaNaik` (indikator), garis `TrendChart` tergambar, `DaftarSkeleton` menggantikan spinner di `StateView`. Mengikuti pengaturan "kurangi gerakan".
- **Logo di daftar aplikasi terbuka** (gradasi biru BPS + logo di tile putih): Android lewat config plugin `plugins/withLogoRecents.js` (windowBackground tema = `silaika_recents_bg`, `setRecentsScreenshotEnabled(false)` di Android 13+, `FLAG_SECURE` hanya selama onPause). iOS lewat `src/components/LogoPrivasi.tsx` (AppState). Screenshot saat app dipakai tetap boleh. **Belum diuji di perangkat**: plugin sudah dicek lewat `expo prebuild` (kode terbentuk benar) tapi tampilan recents nyata hanya bisa dilihat di APK; bila di HP tertentu pratinjau tampil hitam/kosong, itu perilaku FLAG_SECURE tanpa snapshot tema.
- Kembalikan `package.json` scripts `android`/`ios` bila `expo prebuild` mengubahnya menjadi `expo run:*`.

## Sesi 2026-12-25: versi web portofolio (branch `feature/web-demo`, belum di-push/deploy)
- Mode demo hanya aktif bila `EXPO_PUBLIC_DEMO=true`: dipaksa `mock`, tanpa URL/kunci Supabase dan nomor WA; label "data contoh" di semua layar; WhatsApp, telepon, email, PDF, dan gambar infografis menampilkan "Fitur ini aktif di aplikasi resmi"; tombol Walistik disembunyikan saat menutupi menu Beranda.
- `npm run build:demo` -> `dist/` (`scripts/build-demo.js` tidak membaca `.env`; `scripts/siapkan-web.js` mengganti folder `node_modules` di `dist/assets` menjadi `vendor` agar ikut ter-upload ke Cloudflare).
- Deploy (izin sudah ada, dijalankan user sendiri): Cloudflare **Workers** memakai `wrangler.jsonc` -> `npm run build:demo`, `npx wrangler login`, `npx wrangler deploy`.
- Belum diuji di HP fisik/Safari dan di Cloudflare.

## Langkah berikutnya
- Proxy sudah di-deploy. Di perangkat lain, isi `.env`: `EXPO_PUBLIC_API_BASE_URL=https://<ref>.supabase.co/functions/v1/bps-proxy`, `EXPO_PUBLIC_DATA_SOURCE=api`, `EXPO_PUBLIC_BPS_DOMAIN_CODE=7403`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (kunci anon JWT `eyJ...`, bukan `service_role`)
- Uji tiap tab dengan data asli di Expo Go (`npx expo start --clear`)
- Redeploy proxy bila whitelist berubah: `npx supabase functions deploy bps-proxy`
- Tidak ada di WebAPI Konawe: TPT (diganti TPAK per jenis kelamin, var 235) dan NTP (hanya tingkat provinsi) — disembunyikan. Tren penduduk tahun lama berpresisi ribuan (SIMDASI mencatat dalam ribu jiwa).
- Kontak masih dari mock (tidak ada di WebAPI); jadwal rilis kini dari WebAPI
- Batas WebAPI: parameter `th` maksimal 3 tahun per permintaan; endpoint `indicators` tidak mendukung kabupaten
- Inflasi di app = month-to-month (var 196); inflasi y-on-y ada di judul BRS

## Catatan
- File docx/pptx laporan berada di folder proyek laptop dan belum masuk git; pindahkan manual (Drive/flashdisk) bila perlu di PC.
- Setup PC: `npm install`, salin `.env.example` ke `.env`, samakan Node v24. `BPS_API_KEY` hanya untuk skrip lokal; jangan beri prefix `EXPO_PUBLIC_`.
