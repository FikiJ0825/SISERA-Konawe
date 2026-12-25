// Build web portofolio (npm run build:demo). Env diset dari sini supaya jalan di Windows juga.
const { execSync } = require('child_process');
const path = require('path');

const env = {
  ...process.env,
  EXPO_PUBLIC_DEMO: 'true',
  EXPO_PUBLIC_DATA_SOURCE: 'mock',
  // .env tidak dibaca: URL Supabase, kunci anon, dan nomor WA tidak boleh ikut ke bundle publik.
  EXPO_NO_DOTENV: '1',
};
for (const nama of Object.keys(env)) {
  if (nama.startsWith('EXPO_PUBLIC_') && !['EXPO_PUBLIC_DEMO', 'EXPO_PUBLIC_DATA_SOURCE'].includes(nama)) delete env[nama];
}

const opsi = { stdio: 'inherit', env, cwd: path.resolve(__dirname, '..') };
execSync('npx expo export -p web --clear', opsi);
execSync('node scripts/siapkan-web.js', opsi);
