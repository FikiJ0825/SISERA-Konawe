// Menyiapkan dist/ untuk Cloudflare Pages. Pages melewati folder bernama node_modules,
// padahal Expo menaruh font ikon di dist/assets/node_modules/. Semua folder itu (termasuk
// yang bersarang) diganti nama jadi "vendor", lalu path di file js, css, dan html diperbarui.
const fs = require('fs');
const path = require('path');

const dist = path.resolve(__dirname, '..', 'dist');
const assets = path.join(dist, 'assets');

if (!fs.existsSync(assets)) {
  console.error('dist/assets tidak ada. Jalankan expo export dulu.');
  process.exit(1);
}

let folder = 0;
function gantiNama(dir) {
  for (const isi of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!isi.isDirectory()) continue;
    const lama = path.join(dir, isi.name);
    gantiNama(lama); // yang terdalam dulu
    if (isi.name !== 'node_modules') continue;
    const baru = path.join(dir, 'vendor');
    if (fs.existsSync(baru)) throw new Error(`Folder ${baru} sudah ada, tidak bisa menimpa.`);
    fs.renameSync(lama, baru);
    folder++;
  }
}
gantiNama(assets);

const semuaFile = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? semuaFile(p) : [p];
  });

// Hanya path aset: "node_modules" lain di dalam bundle tidak disentuh.
const POLA = /\/assets\/(?:[^"'()\s\\?#]*\/)?node_modules\/[^"'()\s\\?#]*/g;
let file = 0;
for (const p of semuaFile(dist).filter((f) => /\.(js|css|html)$/.test(f))) {
  const teks = fs.readFileSync(p, 'utf8');
  const hasil = teks.replace(POLA, (m) => m.replace(/\/node_modules(?=\/)/g, '/vendor'));
  if (hasil !== teks) {
    fs.writeFileSync(p, hasil);
    file++;
  }
}

const sisa = semuaFile(assets).filter((f) => f.split(path.sep).includes('node_modules'));
if (sisa.length) throw new Error(`Masih ada ${sisa.length} file di folder node_modules.`);
console.log(`siapkan-web: ${folder} folder node_modules menjadi vendor, ${file} file diperbarui.`);
