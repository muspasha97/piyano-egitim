// Ders dışı çalışmalar: ısınma, nota kartları, ilk kez görülen parça, parça listesi.
import { h } from './yap.js';
import { dersEkrani } from './ders.js';
import { dersBul, ogrenilen, parcalar } from './mufredat.js';
import { biten, okumaSeviyesi, okumaSeviyesiYaz, takilanlar } from './ilerleme.js';
import { SEVIYELER, uret } from './uretec.js';

const kart = (n, satir = 2) => ({ tur: 'okuma', baslik: 'Nota kartları', notalar: n, satir });
const dolu = (n) => n.sag.length + n.sol.length >= 2;

export function isinmaAdimlari() {
  const n = ogrenilen(), var_ = (el, ...l) => l.every((x) => n[el].includes(x)), adimlar = [];
  const sag = 'Do4 Re4 Mi4 Fa4 | Sol4 Fa4 Mi4 Re4 | Do4/4', sol = 'Do3 Re3 Mi3 Fa3 | Sol3 Fa3 Mi3 Re3 | Do3/4';
  const s = var_('sag', 'Do4', 'Re4', 'Mi4', 'Fa4', 'Sol4'), l = var_('sol', 'Do3', 'Re3', 'Mi3', 'Fa3', 'Sol3');
  if (s || l) adimlar.push({ tur: 'parca', baslik: 'Parmakları uyandır', metin: 'Omuzların düşük, bileğin gevşek. Her nota aynı güçte.', parca: { ...(s && { sag }), ...(l && { sol }), konum: { sag: 'Do4', sol: 'Do3' }, hiz: 72 }, parmak: 'ilk', anahtar: 'isinma', asamalar: s && l && biten('6.4') ? ['bekle:iki', 'ritim:iki'] : [s && 'ritim:sag', l && 'ritim:sol'].filter(Boolean) });
  if (dolu(n)) adimlar.push(kart(n));
  for (const t of takilanlar().slice(0, 2)) {
    const d = dersBul(t.ders), a = d?.icerik.adimlar[t.adim];
    if (a?.parca) adimlar.push({ ...a, tur: 'parca', metin: undefined, baslik: `Takıldığın yer: ${d.ad}, ${t.olcu + 1}. ölçü`, olculer: [t.olcu, t.olcu], asamalar: ['bekle'], anahtar: `${t.ders}:${t.adim}` });
  }
  return adimlar;
}
export const isinmaVar = () => isinmaAdimlari().length > 0;

export function isinma(sahne, klavye) { return dersEkrani(sahne, klavye, { icerik: { adimlar: isinmaAdimlari(), ozet: 'Isındın. Şimdi derse geç.' } }); }
export function kartlar(sahne, klavye) { return dersEkrani(sahne, klavye, { icerik: { adimlar: [kart(ogrenilen(), 3)], ozet: 'Kartlar bitti.' } }); }
export const kartlarVar = () => dolu(ogrenilen());

export function ilkBakis(sahne, klavye) {
  let kapat = () => {};
  const sec = () => sahne.replaceChildren(h('section.liste-sayfa', {},
    h('header', {}, h('button', { onclick: () => { location.hash = ''; } }, 'Derslere dön')),
    h('h1', {}, 'İlk kez gördüğün parça'),
    h('p', {}, 'Her seferinde yeni bir parça yazılır. Yarım dakika bakarsın, sonra durmadan bir kez çalarsın. Nota okumayı en çok bu geliştirir.'),
    h('ol', {}, SEVIYELER.map((s, i) => h(i + 1 === okumaSeviyesi() ? 'li.siradaki' : 'li', {}, h('button', { onclick: () => cal(i + 1) }, h('span.no', {}, String(i + 1)), h('span', {}, s.ad), h('span.nokta'), h('small', {}, i + 1 === okumaSeviyesi() ? 'senin seviyen' : `${s.uzunluk} ölçü`)))))));
  function cal(seviye) {
    const adim = { tur: 'parca', baslik: SEVIYELER[seviye - 1].ad, parca: uret(seviye), parmak: 'ilk', asamalar: ['bak:30', 'ritim:iki:1'], anahtar: null };
    const icerik = { adimlar: [adim], ozet: 'Bir parçayı ilk görüşte çaldın.' };
    kapat = dersEkrani(sahne, klavye, { icerik, yeni: () => { adim.parca = uret(seviye); }, sonuc: (z) => {
      if (z.oran >= 0.85 && seviye === okumaSeviyesi() && seviye < SEVIYELER.length) { okumaSeviyesiYaz(seviye + 1); icerik.ozet = `${seviye + 1}. seviyeye geçtin: ${SEVIYELER[seviye].ad.toLocaleLowerCase('tr')}.`; }
    } });
  }
  sec();
  return () => kapat();
}

export function parcaListesi(sahne, klavye) {
  let kapat = () => {};
  const ac = (p) => { kapat = dersEkrani(sahne, klavye, { icerik: { adimlar: [{ ...p.adim, anahtar: `${p.ders.id}:${p.no}` }], ozet: `${p.adim.parca.baslik} bitti.` } }); };
  sahne.replaceChildren(h('section.liste-sayfa', {},
    h('header', {}, h('button', { onclick: () => { location.hash = ''; } }, 'Derslere dön')),
    h('h1', {}, 'Parçalar'),
    h('ol', {}, parcalar().map((p) => h(biten(p.ders.id) ? 'li' : 'li.yok', {}, h('button', { onclick: () => ac(p) }, h('span', {}, p.adim.parca.baslik), h('span.nokta'), h('small', {}, biten(p.ders.id) ? 'çalıştın' : `${p.ders.id}. derste`)))))));
  return () => kapat();
}
