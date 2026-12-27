// .mid dosyasını okur. Zamanlar vuruş (dörtlük) cinsinden.
export function midiOku(tampon) {
  const v = new DataView(tampon.buffer ?? tampon, tampon.byteOffset ?? 0, tampon.byteLength);
  const yazi = (p, n) => String.fromCharCode(...Array.from({ length: n }, (_, i) => v.getUint8(p + i)));
  if (v.byteLength < 14 || yazi(0, 4) !== 'MThd') throw new Error('Bu bir MIDI dosyası değil.');
  const bolum = v.getUint16(12);
  if (bolum & 0x8000 || !bolum) throw new Error('Bu MIDI dosyasının zaman biçimi desteklenmiyor.');
  const izler = [], hizlar = [], olculer = [], tonlar = []; let son = 0;
  let p = 8 + v.getUint32(4);
  const cozAd = (a, n) => { const b = new Uint8Array(v.buffer, v.byteOffset + a, n); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1254').decode(b); } };
  while (p + 8 <= v.byteLength) {
    const ad = yazi(p, 4), boy = v.getUint32(p + 4); let q = p + 8; const bit = Math.min(q + boy, v.byteLength); p = q + boy;
    if (ad !== 'MTrk') continue;
    const iz = { ad: '', kanallar: new Map() }; let tik = 0, durum = 0; const acik = new Map();
    const sayi = () => { let x = 0, b; do { b = v.getUint8(q++); x = x * 128 + (b & 127); } while (b & 128); return x; };
    const kapat = (k, n) => { const a = acik.get(k * 128 + n)?.shift(); if (a) a.sure = tik / bolum - a.t; };
    while (q < bit) {
      tik += sayi(); let b = v.getUint8(q);
      if (b & 128) { q++; if (b < 0xf0) durum = b; } else b = durum;
      if (b === 0xff) {
        const tur = v.getUint8(q++), n = sayi(), t = tik / bolum;
        if (tur === 3 && !iz.ad) iz.ad = cozAd(q, n).trim();
        if (tur === 0x51) hizlar.push({ t, hiz: 6e7 / ((v.getUint8(q) << 16) | v.getUint16(q + 1)) });
        if (tur === 0x58) olculer.push({ t, ust: v.getUint8(q), alt: 2 ** v.getUint8(q + 1) });
        if (tur === 0x59) tonlar.push({ t, besli: v.getInt8(q), minor: v.getUint8(q + 1) === 1 });
        q += n; continue;
      }
      if (b >= 0xf0) { q += sayi(); continue; }
      const kanal = b & 15, komut = b & 0xf0;
      if (komut === 0xc0 || komut === 0xd0) { q++; continue; }
      const x = v.getUint8(q++), y = v.getUint8(q++);
      if (komut === 0x90 && y) {
        const n = { t: tik / bolum, sure: 0, midi: x, siddet: y }, k = kanal * 128 + x;
        if (!iz.kanallar.has(kanal)) iz.kanallar.set(kanal, []);
        iz.kanallar.get(kanal).push(n); if (!acik.has(k)) acik.set(k, []); acik.get(k).push(n);
      } else if (komut === 0x80 || komut === 0x90) kapat(kanal, x);
    }
    son = Math.max(son, tik / bolum);
    acik.forEach((l) => l.forEach((a) => { a.sure = Math.max(0.25, tik / bolum - a.t); }));
    for (const [kanal, notalar] of iz.kanallar) if (kanal !== 9) izler.push({ ad: iz.ad, kanal, notalar });   // 10. kanal davul
  }
  if (!izler.length) throw new Error('Bu dosyada çalınacak nota yok.');
  return { izler, hizlar, olculer, tonlar, son };
}
