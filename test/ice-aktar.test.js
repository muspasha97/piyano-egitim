import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gruplar, parcaCoz, vuruslar } from '../js/muzik.js';
import { midiOku } from '../js/midi-oku.js';
import { elAyir, izOner, midiKaynagi, notayaCevir, tonBul } from '../js/notaya-cevir.js';
import { calmaSirasi } from '../js/musicxml-oku.js';

// Sınama için küçük MIDI yazıcı
export function midiYaz(izler, { hiz = 100, olculer = [[0, 4, 4]], bolum = 480 } = {}) {
  const sayi = (x) => { const b = [x & 127]; while ((x >>= 7)) b.unshift((x & 127) | 128); return b; };
  const kutu = (olaylar) => { let son = 0; const b = []; olaylar.sort((x, y) => x[0] - y[0] || x[1][0] - y[1][0]).forEach(([t, d]) => { b.push(...sayi(t - son), ...d); son = t; }); b.push(0, 0xff, 0x2f, 0); return [77, 84, 114, 107, b.length >>> 24, (b.length >> 16) & 255, (b.length >> 8) & 255, b.length & 255, ...b]; };
  const mk = Math.round(6e7 / hiz), tik = (t) => Math.round(t * bolum);
  const bas = kutu([[0, [0xff, 0x51, 3, mk >> 16, (mk >> 8) & 255, mk & 255]], ...olculer.map(([t, u, a]) => [tik(t), [0xff, 0x58, 4, u, Math.log2(a), 24, 8]])]);
  const parcalar = izler.map((l, k) => kutu(l.flatMap((n) => [[tik(n.t), [0x90 | k, n.midi, 80]], [tik(n.t + n.sure) - 1, [0x80 | k, n.midi, 0]]])));
  return new Uint8Array([77, 84, 104, 100, 0, 0, 0, 6, 0, 1, 0, izler.length + 1, bolum >> 8, bolum & 255, ...bas, ...parcalar.flat()]);
}
const duz = (p) => { const m = parcaCoz(p), l = { sag: [], sol: [] }; for (const g of gruplar(m)) for (const k of g.parcalar) for (const n of k.olay.notalar) l[k.olay.el].push({ t: g.t, sure: k.sure, midi: n.midi }); return [m, l]; };
const vuruslu = (l) => l.map((n) => `${n.t.toFixed(3)}:${n.midi}`).sort();

const oku = (y) => JSON.parse(readFileSync(new URL(`../icerik/${y}`, import.meta.url)));
const eserler = [...Array(11)].flatMap((_, i) => Object.entries(oku(`uniteler/${i + 1}.json`)).flatMap(([id, d]) => d.adimlar.filter((a) => a.eser).map((a) => [id, a.parca])));

test('MIDI gidiş dönüş: hazır parçaların notaları ve zamanları aynı kalır', () => {
  let kay = 0; const r = () => ((kay = (kay * 16807 + 11) % 2147483647) / 2147483647 - 0.5) * 0.05;
  for (const [id, p] of eserler) for (const titrek of [false, true]) {
    const [m, l] = duz(p), eksik = m.boylar[0] < m.boy ? m.boy - m.boylar[0] : 0;
    const izler = Object.values(l).filter((x) => x.length).map((x) => x.map((n) => ({ ...n, t: Math.max(0, n.t + eksik + (titrek ? r() : 0)) })));
    const k = midiKaynagi(midiOku(midiYaz(izler, { hiz: p.hiz, olculer: [[0, ...(p.olcu ?? '4/4').split('/').map(Number)]] }))), s = notayaCevir(k, izOner(k.izler));
    const [m2, l2] = duz(s.parca);
    assert.ok(m2.boylar.every((b, i) => b === m2.olculer[i].boy), `${id}: ölçüler dolu`);
    for (const el of ['sag', 'sol']) if (l.sag.length && l.sol.length) assert.deepEqual(vuruslu(l2[el]), vuruslu(l[el].map((n) => ({ ...n, t: n.t + eksik }))), `${id} ${el}`);
    if (!(l.sag.length && l.sol.length)) assert.deepEqual(vuruslu([...l2.sag, ...l2.sol]), vuruslu([...l.sag, ...l.sol].map((n) => ({ ...n, t: n.t + eksik }))), id);
  }
});
test('üçlemeler, otuz ikilikler ve ölçü değişimi', () => {
  const l = [...[0, 1 / 3, 2 / 3].map((t) => ({ t, sure: 1 / 3, midi: 72 })), { t: 1, sure: 1, midi: 74 }, ...[2, 2.125, 2.25, 2.375].map((t, i) => ({ t, sure: 0.125, midi: 76 + (i % 2) })), { t: 3, sure: 1, midi: 72 }, { t: 4, sure: 3, midi: 71 }, { t: 7, sure: 3, midi: 72 }];
  const k = midiKaynagi(midiOku(midiYaz([l], { olculer: [[0, 4, 4], [4, 3, 4]] }))), { parca } = notayaCevir(k, ['sag']), [m, d] = duz(parca);
  assert.match(parca.sag, /^Do5\/u Do5\/u Do5\/u Re5 /); assert.match(parca.sag, /\[olcu:3\/4\] Si4\/3/);
  assert.deepEqual(m.boylar, [4, 3, 3]); assert.deepEqual(vuruslu(d.sag), vuruslu(l));
  const v = vuruslar(m, gruplar(m)); assert.equal(v.hazir, 4); assert.deepEqual(v.vuruslar.filter((x) => x.guclu).map((x) => x.t), [-4, 0, 4, 7]);
});
test('ölçü çizgisini aşan nota bağla yazılır, bir kez basılır', () => {
  const l = [{ t: 0, sure: 3, midi: 60 }, { t: 3, sure: 2.5, midi: 64 }, { t: 5.5, sure: 0.5, midi: 65 }, { t: 6, sure: 2, midi: 67 }];
  const { parca } = notayaCevir(midiKaynagi(midiOku(midiYaz([l]))), ['sag']), [, d] = duz(parca);
  assert.match(parca.sag, /Mi4~ \| Mi4/); assert.deepEqual(d.sag.map((n) => n.sure), [3, 2.5, 0.5, 2]);
});
test('61 tuşa sığdırma, oktav taşma ve kaydırma', () => {
  const l = [{ t: 0, sure: 1, midi: 24 }, { t: 1, sure: 1, midi: 60 }, { t: 2, sure: 2, midi: 105 }], k = midiKaynagi(midiOku(midiYaz([l])));
  const s = notayaCevir(k, ['sag']); assert.ok(s.uyari.length); assert.ok(duz(s.parca)[1].sag.every((n) => n.midi >= 36 && n.midi <= 96));
  assert.equal(duz(notayaCevir(midiKaynagi(midiOku(midiYaz([[{ t: 0, sure: 4, midi: 60 }]]))), ['sag'], { kaydir: 2 }).parca)[1].sag[0].midi, 62);
});
test('ton tahmini, el ayırma, tekrar sırası', () => {
  assert.deepEqual(tonBul([67, 69, 71, 72, 74, 76, 78, 79, 67, 71, 74].map((midi) => ({ midi, sure: 1 }))), { besli: 1, minor: false });
  const l = elAyir([0, 1, 2, 3].flatMap((t) => [48, 52, 55, 72 + t].map((midi) => ({ t, sure: 1, midi })))); assert.ok(l.every((n) => (n.midi > 60) === (n.el === 'sag')));
  assert.deepEqual(calmaSirasi([{ ileri: true }, { dolap: [1], geri: 2 }, { dolap: [2] }, {}]), [0, 1, 0, 2, 3]);
  assert.deepEqual(calmaSirasi([{}, { geri: 2 }, { ileri: true }, { geri: 2 }]), [0, 1, 0, 1, 2, 3, 2, 3]);
});
test('bozuk dosyalar anlaşılır hata verir', () => {
  assert.throws(() => midiOku(new Uint8Array(20)), /MIDI dosyası değil/); assert.throws(() => midiOku(midiYaz([[]])), /nota yok/);
});
