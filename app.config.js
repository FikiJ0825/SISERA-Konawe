// Konfigurasi dinamis di atas app.json.
// google-services.json (Firebase, untuk push Android) TIDAK ikut git karena memuat API key Google
// yang akan diblokir push protection GitHub. Sumbernya:
//   - EAS Build: environment variable bertipe file GOOGLE_SERVICES_JSON (lihat docs/notifikasi-push.md)
//   - Lokal: file ./google-services.json bila ada
// Bila keduanya tidak ada, app tetap bisa di-build; hanya push jarak jauh Android yang tidak aktif.
const fs = require('fs');

module.exports = ({ config }) => {
  const googleServicesFile =
    process.env.GOOGLE_SERVICES_JSON ?? (fs.existsSync('./google-services.json') ? './google-services.json' : undefined);

  return {
    ...config,
    android: {
      ...config.android,
      ...(googleServicesFile ? { googleServicesFile } : {}),
    },
  };
};
