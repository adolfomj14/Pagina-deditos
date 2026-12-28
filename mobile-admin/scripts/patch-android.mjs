import fs from 'node:fs';
import path from 'node:path';

const resDir = path.resolve('android/app/src/main/res');
const icon192 = path.resolve('../assets/icon-192.png');
const icon512 = path.resolve('../assets/icon-512.png');

if (!fs.existsSync(resDir)) {
  console.error('No existe carpeta android/app/src/main/res');
  process.exit(1);
}

const buckets = [
  ['mipmap-mdpi', icon192],
  ['mipmap-hdpi', icon192],
  ['mipmap-xhdpi', icon192],
  ['mipmap-xxhdpi', icon512],
  ['mipmap-xxxhdpi', icon512]
];

for (const [dir, src] of buckets) {
  const full = path.join(resDir, dir);
  if (!fs.existsSync(src) || !fs.existsSync(full)) continue;
  fs.copyFileSync(src, path.join(full, 'ic_launcher.png'));
  fs.copyFileSync(src, path.join(full, 'ic_launcher_round.png'));
  const fg = path.join(full, 'ic_launcher_foreground.png');
  if (fs.existsSync(fg)) fs.copyFileSync(src, fg);
}

// Elimina XML adaptativos por defecto para que se muestre el logo real en el ícono Android
const anydpi = path.join(resDir, 'mipmap-anydpi-v26');
if (fs.existsSync(anydpi)) {
  fs.rmSync(anydpi, { recursive: true, force: true });
}

console.log('Android launcher icons patched.');
