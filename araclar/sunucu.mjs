// Yalnızca bilgisayarda denemek için: http://localhost:4173
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const kok = normalize(join(fileURLToPath(import.meta.url), '..', '..'));
const tur = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const kapi = Number(process.env.PORT) || 4173;

createServer(async (istek, yanit) => {
  const yol = decodeURIComponent(new URL(istek.url, 'http://x').pathname);
  const dosya = normalize(join(kok, yol.endsWith('/') ? yol + 'index.html' : yol));
  if (!dosya.startsWith(kok + sep) && !dosya.startsWith(kok)) { yanit.writeHead(403).end(); return; }
  try {
    const govde = await readFile(dosya);
    yanit.writeHead(200, { 'content-type': (tur[extname(dosya)] ?? 'application/octet-stream') + '; charset=utf-8', 'cache-control': 'no-store' }).end(govde);
  } catch { yanit.writeHead(404).end('Yok'); }
}).listen(kapi, '127.0.0.1', () => console.log(`http://localhost:${kapi}`));
