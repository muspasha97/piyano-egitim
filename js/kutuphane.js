// Şarkı kütüphanesi: hazır şarkılar, eklediklerin, etiketler, listeler ve çalma sırası.
import { depoListe, depoOku, depoSil, depoYaz, kisi, kisiYaz, profil } from './ilerleme.js';
import { dersBul } from './mufredat.js';
import { SEVIYE, etiketTemizle, sarkiTemizle, seviyeBul, yeniId } from './sarki.js';

let hazir = [], benim = [], ek = {}, sevKayit = new Map();
const degisti = () => dispatchEvent(new Event('kutuphane'));
const izleyen = new Set();                                    // ortak kitaplık yerel değişiklikleri buradan duyar
export const degisince = (f) => izleyen.add(f);
const haber = (tur, id) => izleyen.forEach((f) => f(tur, id));

export async function kutuphaneYukle() {
  const y = await fetch('icerik/sarkilar.json'); if (!y.ok) throw new Error(`sarkilar.json: ${y.status}`);
  hazir = (await y.json()).map((s) => { const a = s.ders && dersBul(s.ders).icerik.adimlar[s.adim]; return { besteci: '', renk: null, ...s, hazir: true, parca: s.parca ?? a.parca }; });
  ek = (await depoOku('etiketler')) ?? {}; benim = await depoListe('sarki:');
}
const seviye = (s) => { if (!sevKayit.has(s.parca)) sevKayit.set(s.parca, s.seviye ?? seviyeBul(s.parca)); return sevKayit.get(s.parca); };
const tamamla = (s) => ({ ...s, ...(s.hazir && ek[s.id]), seviye: seviye(s) });
export const sarkilar = () => [...benim, ...hazir].map(tamamla);
export const sarkiBul = (id) => { const s = benim.find((x) => x.id === id) ?? hazir.find((x) => x.id === id); return s && tamamla(s); };
export const benimkiler = () => benim;

export async function sarkiKaydet(ham, { uzaktan = false } = {}) {
  const s = sarkiTemizle(ham), i = benim.findIndex((x) => x.id === s.id);
  if (hazir.some((x) => x.id === s.id)) s.id = yeniId();
  if (!uzaktan && i < 0) s.ekleyen ||= profil()?.ad ?? '';
  await depoYaz(`sarki:${s.id}`, s);
  benim = i < 0 ? [s, ...benim] : benim.map((x) => (x.id === s.id ? s : x));
  if (!uzaktan) haber('yaz', s.id); degisti(); return s;
}
// Aynı notalar zaten varsa o şarkıyı verir.
export const ayniVar = (parca) => sarkilar().find((s) => s.parca.sag === parca.sag && s.parca.sol === parca.sol);
export function sarkiSil(id, { uzaktan = false } = {}) { benim = benim.filter((x) => x.id !== id); depoSil(`sarki:${id}`); if (!uzaktan) haber('sil', id); degisti(); }
export async function sarkiDuzenle(id, d) {
  const s = benim.find((x) => x.id === id); if (s) return sarkiKaydet({ ...s, ...d });
  ek = { ...ek, [id]: { ...ek[id], ...(d.etiketler && { etiketler: etiketTemizle(d.etiketler) }), ...('renk' in d && { renk: d.renk }) } };
  await depoYaz('etiketler', ek); degisti();
}

// Etiketler: seviye ve el sayısı kendiliğinden gelir, gerisini kişi verir.
export const etiketleri = (s) => [SEVIYE[s.seviye], ...s.etiketler];
export function etiketSayilari(liste = sarkilar()) {
  const m = new Map(); liste.forEach((s) => s.etiketler.forEach((e) => m.set(e, (m.get(e) ?? 0) + 1)));
  return [...m].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'tr'));
}
const duz = (x) => x.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
export function suz({ ara = '', etiketler = [], sirala = 'yeni' } = {}) {
  const a = duz(ara).split(/\s+/).filter(Boolean);
  const l = sarkilar().filter((s) => etiketler.every((e) => etiketleri(s).includes(e)) && a.every((k) => duz([s.ad, s.besteci, ...etiketleri(s)].join(' ')).includes(k)));
  if (sirala === 'ad') l.sort((x, y) => x.ad.localeCompare(y.ad, 'tr'));
  if (sirala === 'kolay') l.sort((x, y) => x.seviye - y.seviye);
  if (sirala === 'yeni') l.sort((x, y) => (y.eklendi ?? 0) - (x.eklendi ?? 0));
  return l;
}

// Beğeni ve listeler kişiye özeldir.
export const begenildi = (id) => kisi().begeni.includes(id);
export function begen(id) { const b = kisi().begeni; kisiYaz({ begeni: b.includes(id) ? b.filter((x) => x !== id) : [id, ...b] }); degisti(); }
export const listeler = () => kisi().listeler;
export const listeBul = (id) => (id === 'begeni' ? { id, ad: 'Beğendiklerin', sarkilar: kisi().begeni } : listeler().find((l) => l.id === id));
export function listeEkle(ad, ilk = []) { const l = { id: yeniId(), ad: ad.trim().slice(0, 40), sarkilar: ilk }; kisiYaz({ listeler: [...listeler(), l] }); degisti(); return l; }
export function listeDegistir(id, d) { kisiYaz({ listeler: listeler().map((l) => (l.id === id ? { ...l, ...d } : l)) }); degisti(); }
export function listeSil(id) { kisiYaz({ listeler: listeler().filter((l) => l.id !== id) }); degisti(); }
export const listeSarkilari = (l) => l.sarkilar.map(sarkiBul).filter(Boolean);

// Çalınanlar
export function calindi(id, d) { const c = kisi().calinan, e = c[id] ?? { kac: 0 }; kisiYaz({ calinan: { ...c, [id]: { ...e, son: Date.now(), ...d, kac: e.kac + (d.bitti ? 1 : 0), iyi: Math.max(e.iyi ?? 0, d.iyi ?? 0) } } }); }
export const calinma = (id) => kisi().calinan[id];
export const sonCalinanlar = () => Object.entries(kisi().calinan).sort((a, b) => b[1].son - a[1].son).map(([id]) => sarkiBul(id)).filter(Boolean);

// Çalma sırası
let sira = null;
export function siraKur(liste, ad, { karisik = false, bas = 0 } = {}) {
  const l = liste.map((s) => s.id);
  if (karisik) for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; }
  sira = { l, ad, i: karisik ? 0 : bas }; return l[sira.i];
}
export function siraBilgi(id) { if (!sira || sira.l[sira.i] !== id) { const i = sira?.l.indexOf(id) ?? -1; if (i < 0) return null; sira.i = i; } return { ad: sira.ad, no: sira.i, toplam: sira.l.length, onceki: sira.l[sira.i - 1], sonraki: sira.l[sira.i + 1] }; }
