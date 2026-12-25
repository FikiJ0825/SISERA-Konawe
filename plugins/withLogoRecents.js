// Config plugin Android: saat SI LAIKA ada di daftar aplikasi terbuka (recent apps), yang tampil hanya logo
// di atas gradasi biru BPS, bukan isi layar.
//
// Cara kerja: Android menggambar "snapshot tema" (memakai android:windowBackground milik tema aplikasi)
// sebagai pengganti pratinjau bila jendela diberi FLAG_SECURE / setRecentsScreenshotEnabled(false).
//  1. windowBackground tema AppTheme diganti drawable gradasi + logo (res/drawable/silaika_recents_bg.xml).
//  2. MainActivity: setRecentsScreenshotEnabled(false) (Android 13+), dan FLAG_SECURE hanya selama onPause
//     (semua versi) lalu dilepas di onResume, jadi screenshot saat app dipakai tetap bisa.
// Tidak bisa diuji di Expo Go; hanya berlaku di APK/AAB hasil build.
const fs = require('fs');
const path = require('path');
const { withAndroidStyles, withDangerousMod, withMainActivity, AndroidConfig } = require('expo/config-plugins');

const LOGO_SUMBER = 'assets/images/logo-silaika.png';
const NAMA_LOGO = 'silaika_recents_logo';
const NAMA_LATAR = 'silaika_recents_bg';

const LATAR_XML = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
  <item>
    <shape android:shape="rectangle">
      <gradient android:angle="315" android:startColor="#2A84CC" android:centerColor="#1C6DB5" android:endColor="#12497F" android:type="linear" />
    </shape>
  </item>
  <item android:gravity="center" android:width="132dp" android:height="132dp">
    <shape android:shape="rectangle">
      <solid android:color="#FFFFFF" />
      <corners android:radius="38dp" />
    </shape>
  </item>
  <item android:gravity="center" android:width="82dp" android:height="74dp">
    <bitmap android:src="@drawable/${NAMA_LOGO}" android:gravity="fill" />
  </item>
</layer-list>
`;

function withDrawable(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const resDrawable = path.join(cfg.modRequest.platformProjectRoot, 'app/src/main/res/drawable');
      fs.mkdirSync(resDrawable, { recursive: true });
      fs.copyFileSync(path.join(cfg.modRequest.projectRoot, LOGO_SUMBER), path.join(resDrawable, `${NAMA_LOGO}.png`));
      fs.writeFileSync(path.join(resDrawable, `${NAMA_LATAR}.xml`), LATAR_XML);
      return cfg;
    },
  ]);
}

function withTema(config) {
  return withAndroidStyles(config, (cfg) => {
    cfg.modResults = AndroidConfig.Styles.assignStylesValue(cfg.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'android:windowBackground',
      value: `@drawable/${NAMA_LATAR}`,
    });
    return cfg;
  });
}

function withActivity(config) {
  return withMainActivity(config, (cfg) => {
    if (cfg.modResults.language !== 'kt') throw new Error('withLogoRecents: MainActivity harus Kotlin.');
    let src = cfg.modResults.contents;
    if (src.includes('silaikaRecents')) return cfg; // sudah diterapkan

    const impor = ['import android.os.Build', 'import android.view.WindowManager'];
    for (const i of impor) if (!src.includes(i)) src = src.replace(/(package [^\n]+\n)/, `$1\n${i}`);

    // Setelah super.onCreate(...) matikan screenshot recents (Android 13+).
    const reCreate = /(super\.onCreate\([^)]*\)\s*\n)/;
    if (!reCreate.test(src)) throw new Error('withLogoRecents: super.onCreate tidak ditemukan di MainActivity.');
    src = src.replace(
      reCreate,
      `$1    // silaikaRecents: pratinjau daftar aplikasi diganti snapshot tema (gradasi + logo)\n    if (Build.VERSION.SDK_INT >= 33) setRecentsScreenshotEnabled(false)\n`,
    );

    // FLAG_SECURE hanya selama activity di-pause (dilepas saat kembali), disisipkan sebelum kurung tutup kelas.
    const metode = `
  override fun onPause() {
    window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
    super.onPause()
  }

  override fun onResume() {
    super.onResume()
    window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
  }
`;
    const akhir = src.lastIndexOf('}');
    src = `${src.slice(0, akhir)}${metode}${src.slice(akhir)}`;
    cfg.modResults.contents = src;
    return cfg;
  });
}

module.exports = (config) => withActivity(withTema(withDrawable(config)));
