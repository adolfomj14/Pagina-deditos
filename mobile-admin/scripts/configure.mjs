import fs from 'node:fs';
import path from 'node:path';

const cfgPath = path.resolve('capacitor.config.json');
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));

const rawEnv = (process.env.ADMIN_URL || '').trim();
let target = rawEnv || (cfg.server && cfg.server.url) || '';

if (!target || target.includes('tu-proyecto.vercel.app')) {
  const strict = process.env.REQUIRE_ADMIN_URL === '1';
  const msg = 'Falta configurar ADMIN_URL con tu enlace real de Vercel (ej: https://mi-tienda.vercel.app/admin.html).';
  if (strict) {
    console.error('ERROR:', msg);
    process.exit(1);
  }
  console.log('SKIP:', msg);
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, 'skip=true\n');
  }
  process.exit(0);
}

if (!/^https?:\/\//i.test(target)) target = 'https://' + target;
if (!/\.html([?#].*)?$/i.test(target)) {
  target = target.replace(/\/+$/, '') + '/admin.html';
}

const u = new URL(target);
cfg.server = {
  url: u.href,
  cleartext: u.protocol === 'http:',
  allowNavigation: [u.hostname, '*.supabase.co']
};

fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + '\n');
console.log('Configured Capacitor Admin URL:', u.href);

if (process.env.GITHUB_OUTPUT) {
  fs.appendFileSync(process.env.GITHUB_OUTPUT, 'skip=false\n');
}
