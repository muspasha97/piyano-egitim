import test from 'node:test';
import assert from 'node:assert/strict';
import { BekleyenCalisma, Arama, yanlisTarifi, agirlik, satirSec, okumaKaydet } from '../js/degerlendirme.js';
import { mesajCoz } from '../js/midi.js';
import { midi, ad, sira } from '../js/notalar.js';

test('nota adları', () => {
  assert.equal(midi('Do4'), 60); assert.equal(midi('Sib3'), 58); assert.equal(midi('Fa#2'), 42);
  assert.equal(ad(61), 'Do diyez'); assert.equal(sira(60), 28); assert.equal(sira(77), 38);
  assert.throws(() => midi('H4'));
});
test('bekleyen mod yanlışta ilerlemez', () => {
  const c = new BekleyenCalisma([60, 62]);
  assert.deepEqual(c.bas(64), { tur: 'yanlis', hedef: 60, konum: 0 });
  assert.equal(c.bas(60).tur, 'dogru'); assert.equal(c.bas(62).tur, 'bitti');
  assert.equal(c.bas(62).tur, 'bos'); assert.equal(c.hatalar.length, 1);
});
test('akor: bütün notalar birlikte tutulmalı', () => {
  const c = new BekleyenCalisma([[60, 64, 67]]);
  assert.equal(c.bas(60).tur, 'kismi'); c.birak(60);
  assert.equal(c.bas(64).tur, 'kismi'); assert.equal(c.bas(67).tur, 'kismi');
  assert.equal(c.bas(60).tur, 'bitti');
});
test('arama: gruplar, tekrar ve yeter sayısı', () => {
  const a = new Arama([[37, 39], [49, 51], [61, 63]], 2);
  assert.equal(a.bas(36).tur, 'yanlis'); assert.equal(a.bas(37).tur, 'dogru'); assert.equal(a.bas(37).tur, 'tekrar');
  assert.equal(a.tamam, 0); a.bas(39); a.bas(49); assert.equal(a.bas(51).tur, 'bitti');
});
test('yanlış tarifi doğru yönü söyler', () => {
  assert.equal(yanlisTarifi(64, 65), "Fa'ya bastın. Mi onun hemen solunda.");
  assert.equal(yanlisTarifi(67, 60), "Do'ya bastın. Sol dört tuş sağda.");
  assert.equal(yanlisTarifi(60, 72), 'Bu da Do, ama aranan daha solda.');
  assert.match(yanlisTarifi(62, 61), /Siyah tuşa.*sağında/);
});
test('velocity 0 bırakma sayılır, saat iletileri yok sayılır', () => {
  assert.equal(mesajCoz([0x90, 60, 90]).tur, 'bas'); assert.equal(mesajCoz([0x90, 60, 0]).tur, 'birak');
  assert.equal(mesajCoz([0x80, 60, 40]).tur, 'birak'); assert.equal(mesajCoz([0xfe]), null); assert.equal(mesajCoz([0xf8]), null);
});
test('okuma: zorlanılan nota daha ağır, art arda aynı nota yok', () => {
  let g = {};
  for (let i = 0; i < 4; i++) { g = okumaKaydet(g, 60, true, 800); g = okumaKaydet(g, 65, false, 4000); }
  assert.ok(agirlik(g[65]) > 3 * agirlik(g[60]));
  const s = satirSec([60, 62, 64, 65, 67], g, 400);
  assert.equal(s.length, 400); assert.ok(s.every((n, i) => n !== s[i - 1]));
  assert.ok(s.filter((n) => n === 65).length > s.filter((n) => n === 60).length);
});
