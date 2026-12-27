// Şarkıyı linkin içine sığdırır: sunucu gerekmez, link kimdeyse şarkı ondadır.
const b64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, ''); };
const b64coz = (s) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
const SINIR = 2e6;
async function akit(bayt, donusum) {
  const okur = new Blob([bayt]).stream().pipeThrough(donusum).getReader(), l = []; let n = 0;
  for (;;) { const { done, value } = await okur.read(); if (done) break; n += value.length; if (n > SINIR) { okur.cancel(); throw new Error('Link çok büyük.'); } l.push(value); }
  return new Uint8Array(await new Blob(l).arrayBuffer());
}
export const paketle = async (x) => b64(await akit(new TextEncoder().encode(JSON.stringify(x)), new CompressionStream('deflate-raw')));
export const paketAc = async (s) => JSON.parse(new TextDecoder().decode(await akit(b64coz(s), new DecompressionStream('deflate-raw'))));
export const linkYap = async (tur, x) => `${location.origin}${location.pathname}#${tur}=${await paketle(x)}`;

// Android'in paylaş menüsü; yoksa panoya kopyalar.
export async function gonderLink(baslik, link) {
  if (navigator.share) { try { await navigator.share({ title: baslik, url: link }); return 'gonderildi'; } catch (e) { if (e.name === 'AbortError') return 'vazgecti'; } }
  await navigator.clipboard.writeText(link); return 'kopyalandi';
}
