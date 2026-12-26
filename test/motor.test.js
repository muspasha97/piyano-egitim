import test from 'node:test';
import assert from 'node:assert/strict';
import { gruplar, parcaCoz } from '../js/muzik.js';
import { RitimHakemi, SessizTakip, yanlisTarifi } from '../js/degerlendirme.js';
import { SEVIYELER, uret } from '../js/uretec.js';
import { ILK, SON, yaziAdi } from '../js/notalar.js';

test('muzik: süre, akor, parmak, sus ve bağ', () => {
  const m = parcaCoz({ sag: 'Do4 Re4/2~ Re4 | -/2 Do4+Mi4/2', sol: 'Do3/4 | Do3/4', konum: { sag: 'Do4', sol: 'Do3' } });
  const g = gruplar(m);
  assert.deepEqual(g.map((x) => x.t), [0, 1, 4, 6]); assert.deepEqual(g[0].notalar.sort(), [48, 60]);
  assert.equal(g[1].parcalar[0].sure, 3); assert.deepEqual(g[3].notalar, [60, 64]);
  assert.deepEqual(m.eller.sag[1].olaylar[1].parmak, [1, 3]); assert.deepEqual(m.eller.sol[0].olaylar[0].parmak, [5]);
  assert.equal(g.toplam, 8); assert.throws(() => parcaCoz({ sag: 'Do4/7' }));
});
test('muzik: tekrar iki kez çalınır, ölçü aralığı seçilir', () => {
  const m = parcaCoz({ sag: 'Do4/4 | Re4/4 :| Mi4/4' });
  assert.deepEqual(gruplar(m).map((g) => g.notalar[0]), [60, 62, 60, 62, 64]);
  const b = parcaCoz({ sag: 'Do4/4 | : Re4/4 :| Mi4/4' });
  assert.deepEqual(gruplar(b).map((g) => g.notalar[0]), [60, 62, 62, 64]);
  assert.deepEqual(gruplar(parcaCoz({ sag: 'Do4/4 | Re4/4 | Mi4/4' }), { bas: 1, son: 1 }).map((g) => [g.t, g.notalar[0]]), [[0, 62]]);
});
const liste = () => gruplar(parcaCoz({ sag: 'Do4 Re4 Mi4+Sol4 Fa4' }));
test('ritim: tam, erken, geç, yanlış, kaçan', () => {
  const h = new RitimHakemi(liste(), 1000);
  assert.equal(h.bas(60, 20).tur, 'tam'); assert.equal(h.bas(62, 700).tur, 'erken'); assert.equal(h.bas(61, 1500).tur, 'yanlis');
  assert.equal(h.bas(64, 2000).tur, 'kismi'); assert.equal(h.bas(67, 2010).tur, 'tam');
  assert.equal(h.gecen(3100).length, 0); assert.equal(h.gecen(3600).length, 1);
  const z = h.ozet(); assert.deepEqual([z.tam, z.erken, z.kacti, z.yanlis, z.toplam], [2, 1, 1, 1, 4]);
});
test('ritim: aynı nota art arda, her basış kendi vuruşuna gider', () => {
  const h = new RitimHakemi(gruplar(parcaCoz({ sag: 'Do4 Do4 Do4 Do4' })), 600);
  [0, 600, 1200, 1800].forEach((t) => assert.equal(h.bas(60, t + 30).tur, 'tam')); assert.equal(h.ozet().oran, 1);
});
test('ritim: herhangi bir tuş (x)', () => {
  const h = new RitimHakemi(gruplar(parcaCoz({ sag: 'x x x -' })), 800);
  assert.equal(h.bas(50, 0).tur, 'tam'); assert.equal(h.bas(72, 800).tur, 'tam'); assert.equal(h.bas(50, 2400).tur, 'yanlis');
});
test('kâğıttan takip: atlanan notadan sonra yetişir', () => {
  const t = new SessizTakip(liste()); t.bas(60); t.bas(64); t.bas(67); t.bas(65);
  assert.equal(t.bitti, true); assert.equal(t.atlanan.length, 1); assert.equal(t.yanlis.length, 0);
  const y = new SessizTakip(liste()); y.bas(72); assert.equal(y.yanlis.length, 1); y.bitir(); assert.equal(y.atlanan.length, 4);
});
test('bemol kâğıttaki adıyla söylenir', () => {
  assert.equal(yaziAdi('Sib4'), 'Si bemol'); assert.match(yanlisTarifi(70, 71, yaziAdi('Sib4')), /Si bemol onun solunda/);
});
test('üreteç: her seviye çalınabilir parça yazar', () => {
  for (let s = 1; s <= SEVIYELER.length; s++) for (let k = 0; k < 400; k++) {
    const p = uret(s), m = parcaCoz(p);
    assert.ok(m.boylar.every((b) => b === m.boy), JSON.stringify(p));
    const e = Object.values(m.eller); if (e[1]) e[0].forEach((o, i) => assert.equal(o.boy, e[1][i].boy));
    for (const g of gruplar(m)) for (const n of g.notalar) assert.ok(n >= ILK && n <= SON);
    for (const o of e.flat().flatMap((x) => x.olaylar)) if (o.notalar.length > 1) assert.ok(o.notalar.at(-1).midi - o.notalar[0].midi <= 12);
  }
});
