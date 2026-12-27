// Tek bir şarkının denetimi ve seviyesi. Dışarıdan gelen (dosya, link, ortak kitaplık) her şarkı buradan geçer.
import { gruplar, parcaCoz, TONLAR } from './muzik.js';
import { ILK, SON } from './notalar.js';

export const SEVIYE = ['Kolay', 'Orta', 'Zor'];
export const ONERILEN = ['Klasik', 'Türkü', 'Halk ezgisi', 'Film', 'Dizi', 'Pop', 'Rock', 'Caz', 'Oyun', 'Çocuk', 'Sakin', 'Neşeli', 'Hüzünlü', 'Coşkulu'];
const kisalt = (x, n) => (typeof x === 'string' ? x.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '');
export const etiketTemizle = (l) => { const gor = new Set(); return (Array.isArray(l) ? l : []).map((e) => kisalt(e, 24)).filter((e) => { const k = e.toLocaleLowerCase('tr'); return e && !gor.has(k) && gor.add(k); }).slice(0, 12); };

export function sarkiTemizle(x) {
  if (!x || typeof x !== 'object' || !x.parca || typeof x.parca !== 'object') throw new Error('Bu bir şarkı değil.');
  const p = x.parca, parca = { ton: p.ton in TONLAR ? p.ton : 'Do', olcu: /^\d{1,2}\/(1|2|4|8|16)$/.test(p.olcu) ? p.olcu : '4/4', hiz: Math.max(20, Math.min(300, Number(p.hiz) || 90)) };
  for (const el of ['sag', 'sol']) if (typeof p[el] === 'string' && p[el].trim()) { if (p[el].length > 400000) throw new Error('Şarkı çok uzun.'); parca[el] = p[el]; }
  const m = parcaCoz(parca); if (Object.keys(m.eller).length === 2 && m.eller.sag.length !== m.eller.sol.length) throw new Error('Ellerin ölçü sayısı tutmuyor.');
  const g = gruplar(m); if (!g.length) throw new Error('Şarkıda nota yok.');
  if (g.some((k) => k.notalar.some((n) => n < ILK || n > SON))) throw new Error('Şarkı 61 tuşa sığmıyor.');
  return { id: typeof x.id === 'string' && /^[a-z0-9-]{4,40}$/.test(x.id) ? x.id : yeniId(), ad: kisalt(x.ad, 80) || 'Adsız şarkı', besteci: kisalt(x.besteci, 80), etiketler: etiketTemizle(x.etiketler), renk: Number.isInteger(x.renk) && x.renk >= 0 && x.renk < 8 ? x.renk : null,
    ekleyen: kisalt(x.ekleyen, 24), eklendi: Number(x.eklendi) || Date.now(), parca };
}
export const yeniId = () => `s-${crypto.randomUUID().slice(0, 13)}`;

// 0 kolay, 1 orta, 2 zor: saniyedeki basış, iki el, akor, siyah tuş ve en kısa nota
export function seviyeBul(parca) {
  const m = parcaCoz(parca), g = gruplar(m), sn = (g.toplam * 60) / m.hiz, olaylar = g.flatMap((x) => x.parcalar);
  const hiz = g.length / sn, akor = olaylar.filter((x) => x.olay.notalar.length > 1).length / olaylar.length, siyah = g.flatMap((x) => x.notalar).filter((n) => [1, 3, 6, 8, 10].includes(n % 12)).length / g.length;
  const birlikte = Object.keys(m.eller).length === 2 ? g.filter((x) => x.parcalar.length > 1).length / g.length : 0, hareket = Object.keys(m.eller).length === 2 ? Math.min(...['sag', 'sol'].map((e) => olaylar.filter((x) => x.olay.el === e).length)) / sn : 0;
  const tel = olaylar.flatMap((x) => x.olay.notalar.map((n) => [x.olay.el, n.midi])), genis = ['sag', 'sol'].map((e) => tel.filter(([a]) => a === e).map(([, n]) => n)).filter((l) => l.length).map((l) => Math.max(...l) - Math.min(...l));
  const puan = hiz * 0.8 + hareket * 1.3 + birlikte * 0.6 + akor * 1.1 + siyah * 2 + Math.max(...genis) / 14;
  return puan < 3.6 ? 0 : puan < 5.4 ? 1 : 2;
}
