import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parcaCoz } from '../js/muzik.js';
import { SEVIYE, etiketTemizle, sarkiTemizle, seviyeBul } from '../js/sarki.js';
const oku = (y) => JSON.parse(readFileSync(new URL(`../icerik/${y}`, import.meta.url))), sarkilar = oku('sarkilar.json');
const parca = (s) => s.parca ?? oku(`uniteler/${s.ders.split('.')[0]}.json`)[s.ders].adimlar[s.adim].parca;
for (const s of sarkilar) test(`şarkı ${s.id} (${SEVIYE[seviyeBul(parca(s))]})`, () => {
  const p = parca(s), m = parcaCoz(p), e = Object.values(m.eller);
  if (e[1]) { assert.equal(e[0].length, e[1].length, 'ölçü sayısı'); e[0].forEach((o, i) => assert.equal(o.boy, e[1][i].boy, `${i + 1}. ölçü`)); }
  const b = m.boylar; b.slice(1, -1).forEach((x, i) => assert.equal(x, m.boy, `${i + 2}. ölçü ${x}`));
  assert.ok(b[0] === m.boy ? b.at(-1) === m.boy : b.at(-1) === m.boy || b[0] + b.at(-1) === m.boy, 'eksik ölçü');
  const t = sarkiTemizle({ ...s, parca: p }); assert.equal(t.id, s.id); assert.deepEqual(t.etiketler, s.etiketler);
});
test('şarkı kimlikleri tek', () => assert.equal(new Set(sarkilar.map((s) => s.id)).size, sarkilar.length));
test('dışarıdan gelen şarkı denetlenir', () => {
  assert.throws(() => sarkiTemizle(null)); assert.throws(() => sarkiTemizle({ parca: { sag: '<img>' } })); assert.throws(() => sarkiTemizle({ parca: { sag: 'Do1/4' } }), /61 tuş/); assert.throws(() => sarkiTemizle({ parca: { sag: '-/4' } }));
  const s = sarkiTemizle({ id: '../../x', ad: 'a'.repeat(200), renk: 99, etiketler: ['Pop', 'pop', 5, ''], parca: { sag: 'Do4/4', hiz: 9999, ton: 'yok' } });
  assert.match(s.id, /^s-/); assert.equal(s.ad.length, 80); assert.equal(s.renk, null); assert.deepEqual(s.etiketler, ['Pop']); assert.equal(s.parca.hiz, 300); assert.equal(s.parca.ton, 'Do');
  assert.equal(etiketTemizle(Array(30).fill(0).map((_, i) => `e${i}`)).length, 12);
});
test('kimliği olmayan şarkıya her seferinde yeni kimlik verilir', () => {
  const x = { ad: 'a', parca: { sag: 'Do4/4' } }, l = [x, { ...x, id: null }, { ...x, id: 7777 }, { ...x, id: '../kotu' }].map((y) => sarkiTemizle(y).id);
  l.forEach((id) => assert.match(id, /^s-[a-z0-9-]{8,}$/)); assert.equal(new Set(l).size, 4);
});
