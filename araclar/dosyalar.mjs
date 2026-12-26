// Çevrimdışı saklanacak dosyaların listesini yazar: npm run dosyalar
import { readdirSync, writeFileSync } from 'node:fs';
const kok = new URL('../', import.meta.url);
export const listele = () => ['./', 'manifest.webmanifest', ...['css', 'js', 'icerik', 'kutuphane', 'simge'].flatMap((k) => readdirSync(new URL(k, kok), { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile()).map((d) => `${d.parentPath ?? d.path}/${d.name}`.replaceAll('\\', '/').split(`/${k}/`).at(-1)).map((y) => `${k}/${y}`))].sort();
if (process.argv[1]?.endsWith('dosyalar.mjs')) writeFileSync(new URL('dosyalar.json', kok), JSON.stringify(listele(), null, 1) + '\n');
