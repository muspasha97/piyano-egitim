import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { coz, midi, ILK, SON } from '../js/notalar.js';
import { gruplar, parcaCoz } from '../js/muzik.js';
import { asamaCoz } from '../js/parca.js';
import { CIZIMLER } from '../js/cizimler.js';

const oku = (y) => JSON.parse(readFileSync(new URL(`../icerik/${y}`, import.meta.url)));
const plan = oku('mufredat.json').uniteler;
const dersler = plan.flatMap((u) => { const d = oku(`uniteler/${u.no}.json`); assert.deepEqual(Object.keys(d), u.dersler.map((_, i) => `${u.no}.${i + 1}`)); return Object.entries(d); });
const TUR = ['anlat', 'cal', 'ara', 'kulak', 'soru', 'okuma', 'parca'];
const DONANIM = { Do: '', Sol: 'Fa#', Re: 'Fa# Do#', Fa: 'Sib', Sib: 'Sib Mib', 'La minör': '', 'Mi minör': 'Fa#', 'Re minör': 'Sib', 'Sol minör': 'Sib Mib' };

const klavyede = (n) => assert.ok(midi(n) >= ILK && midi(n) <= SON, `${n} klavyede yok`);

// Bir parçada kullanılan her şey: öğretilmiş olması gereken etiketler
function kullanilan(p, cizim = {}) {
  const e = new Set(), m = parcaCoz(p), tum = Object.entries(m.eller);
  if (cizim.olcuCizgisi !== false) e.add('olcu');
  if (cizim.zamanIsareti !== false) e.add(p.olcu ?? '4/4');
  if (tum.length === 2) e.add('cift');
  if (m.ton !== 'Do') e.add(`key:${m.ton}`);
  for (const [el, olculer] of tum) {
    olculer.forEach((o, i) => {
      if (o.tekrarBas || o.tekrarSon) e.add('tekrar');
      if (i === 0 && olculer.length > 1 && o.boy < m.boy) e.add('eksik');
      const durum = Object.fromEntries((DONANIM[m.ton] || '').split(' ').filter(Boolean).map((x) => [x.replace(/[#b]/, ''), x.at(-1)]));
      const olcuIci = {};
      for (const x of o.olaylar) {
        if (x.bos) continue;
        const tamOlcu = x.sus && o.olaylar.length === 1 && o.boy === m.boy && cizim.olcuCizgisi !== false;
        e.add(tamOlcu ? 'r4' : `${x.sus ? 'r' : 's'}${x.sure}`);
        for (const n of x.notalar) {
          if (n.ad === 'x') continue;
          klavyede(n.yazi);
          e.add(`${el}:${n.ad}${n.oktav}`);
          const su = n.isaret > 0 ? '#' : n.isaret < 0 ? 'b' : '', anahtar = `${n.ad}${n.oktav}`;
          const once = olcuIci[anahtar] ?? durum[n.ad] ?? '';
          if (su !== once) e.add(su || 'n');
          olcuIci[anahtar] = su;
        }
        if (x.notalar.length > 1) e.add('akor');
        if (x.bag) { e.add('bag'); }
        if (x.kesik) e.add('stac');
        if (x.yayBas || x.yaySon) e.add('yay');
        for (const s of x.isaret) e.add(/^[pmf]+$/.test(s) ? 'dyn' : /^c[<>!]$/.test(s) ? 'sac' : /^(ped|\*)$/.test(s) ? 'ped' : /^[A-G]([m7])*$/.test(s) ? 'harf' : 'soz');
      }
    });
  }
  return { e, m };
}
const bilinen = new Set();

function parcaDenetle(p, nerede) {
  const m = parcaCoz(p), eller = Object.values(m.eller);
  if (eller.length === 2) {
    assert.equal(eller[0].length, eller[1].length, `${nerede}: ellerin ölçü sayısı farklı (${eller[0].length}/${eller[1].length})`);
    eller[0].forEach((o, i) => assert.equal(o.boy, eller[1][i].boy, `${nerede}: ${i + 1}. ölçü iki elde farklı uzunlukta`));
  }
  const b = m.boylar;
  b.forEach((x, i) => { if (i && i < b.length - 1) assert.equal(x, m.boy, `${nerede}: ${i + 1}. ölçü ${x} vuruş`); });
  if (b.length > 1 && b[0] !== m.boy) assert.ok(b[0] + b.at(-1) === m.boy || b.at(-1) === m.boy, `${nerede}: eksik ölçü tamamlanmıyor`);
  else if (b.length > 1) assert.equal(b.at(-1), m.boy, `${nerede}: son ölçü ${b.at(-1)} vuruş`);
  assert.ok(gruplar(m).length > 0);
  for (const [el, ol] of Object.entries(m.eller)) {
    const dizi = ol.flatMap((o) => o.olaylar);
    dizi.forEach((o, i) => {
      if (o.parmak) { assert.equal(o.parmak.length, o.notalar.length, `${nerede}: parmak sayısı`); assert.ok(o.parmak.every((x) => x >= 1 && x <= 5)); assert.deepEqual([...o.parmak].sort((a, b2) => (el === 'sag' ? a - b2 : b2 - a)), o.parmak, `${nerede}: akorun parmak sırası`); }
      if (o.notalar.length > 1) assert.ok(o.notalar.at(-1).midi - o.notalar[0].midi <= 12, `${nerede}: akor ele sığmıyor`);
      if (o.bag) assert.deepEqual(dizi[i + 1]?.notalar.map((n) => n.midi), o.notalar.map((n) => n.midi), `${nerede}: uzatma bağı farklı notaya gidiyor`);
    });
    assert.equal(dizi.filter((o) => o.yayBas).length, dizi.filter((o) => o.yaySon).length, `${nerede}: açık kalan yay`);
  }
  return m;
}

for (const [id, ders] of dersler) test(`ders ${id}`, () => {
  assert.ok(ders.sure > 0 && ders.ozet && ders.adimlar.length);
  const { sag = [], sol = [], im = [] } = ders.ogretir ?? {};
  sag.forEach((n) => bilinen.add(`sag:${n}`)); sol.forEach((n) => bilinen.add(`sol:${n}`)); im.forEach((x) => bilinen.add(x));
  const eksik = new Set(), gor = (p, cizim) => kullanilan(p, cizim).e.forEach((x) => { if (!bilinen.has(x)) eksik.add(x); });
  ders.adimlar.forEach((a, no) => {
    const nerede = `${id} adım ${no + 1}`;
    assert.ok(TUR.includes(a.tur), nerede);
    if (a.tur !== 'okuma' && a.tur !== 'soru') assert.ok(a.baslik, `${nerede}: başlık yok`);
    if (a.resim) assert.ok(a.resim === 'teller' || CIZIMLER[a.resim], `${nerede}: çizim yok`);
    [...(a.ezgi ?? []), ...(a.dinlet ?? [])].forEach(([n]) => klavyede(n));
    [...(a.gruplar ?? []).flat(), ...(a.isaret ?? []), ...(a.adlar ?? []), ...(a.alan ?? []), ...(a.ciftler ?? []).flat(), ...(a.yakin ?? []), ...(a.etiket ?? []).flatMap(([x, y]) => [x, y])].forEach(klavyede);
    if (a.parmaklar) assert.equal(a.parmaklar.length, a.ezgi.length, `${nerede}: parmak sayısı`);
    if (a.gruplar) assert.ok((a.yeter ?? 1) <= a.gruplar.length);
    if (a.parca) {
      const m = parcaDenetle(a.parca, nerede); gor(a.parca, a.cizim);
      if (a.altyazi) assert.ok(a.altyazi.length <= Object.values(m.eller).flat().flatMap((o) => o.olaylar).filter((x) => x.notalar.length || x.sus).length, `${nerede}: altyazı fazla`);
      for (const s of a.asamalar ?? []) { const z = asamaCoz(s, m); assert.ok(z.yazi && z.eller.every((e) => m.eller[e]), `${nerede}: ${s}`); }
      if (a.olculer) assert.ok(a.olculer[0] <= a.olculer[1] && a.olculer[1] < m.olcuSayisi);
    }
    if (a.tur === 'okuma') for (const [el, l] of Object.entries(Array.isArray(a.notalar) ? { sag: a.notalar } : a.notalar)) for (const n of l) { klavyede(n); const c = coz(n); const t = `${el}:${c.ad}${c.oktav}`; if (!bilinen.has(t)) eksik.add(t); if (c.isaret) { const x = c.isaret > 0 ? '#' : 'b'; if (!bilinen.has(x)) eksik.add(x); } }
    for (const [soru, sec, neden, p] of a.sorular ?? []) { assert.ok(soru && neden && sec.length >= 2 && new Set(sec).size === sec.length, nerede); if (p) gor(p, a.cizim); }
  });
  assert.deepEqual([...eksik], [], 'öğretilmeden kullanılan');
});
