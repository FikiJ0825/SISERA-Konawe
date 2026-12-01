# HANDOFF — status terakhir

Perbarui file ini di akhir setiap sesi kerja, lalu commit dan push.

**Terakhir diperbarui:** 2026-12-01 (laptop)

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

## Langkah berikutnya
- Proxy sudah di-deploy. Di perangkat lain, isi `.env`: `EXPO_PUBLIC_API_BASE_URL=https://<ref>.supabase.co/functions/v1/bps-proxy`, `EXPO_PUBLIC_DATA_SOURCE=api`, `EXPO_PUBLIC_BPS_DOMAIN_CODE=7403`, `EXPO_PUBLIC_SUPABASE_ANON_KEY` (kunci anon JWT `eyJ...`, bukan `service_role`)
- Uji tiap tab dengan data asli di Expo Go (`npx expo start --clear`)
- Redeploy proxy bila whitelist berubah: `npx supabase functions deploy bps-proxy`
- Tidak ada di WebAPI Konawe: TPT (diganti TPAK per jenis kelamin, var 235) dan NTP (hanya tingkat provinsi) — disembunyikan. Tren penduduk tahun lama berpresisi ribuan (SIMDASI mencatat dalam ribu jiwa).
- Jadwal rilis dan kontak masih dari mock (tidak ada di WebAPI)
- Batas WebAPI: parameter `th` maksimal 3 tahun per permintaan; endpoint `indicators` tidak mendukung kabupaten
- Inflasi di app = month-to-month (var 196); inflasi y-on-y ada di judul BRS

## Catatan
- File docx/pptx laporan berada di folder proyek laptop dan belum masuk git; pindahkan manual (Drive/flashdisk) bila perlu di PC.
- Setup PC: `npm install`, salin `.env.example` ke `.env`, samakan Node v24. `BPS_API_KEY` hanya untuk skrip lokal; jangan beri prefix `EXPO_PUBLIC_`.
