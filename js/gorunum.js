// Kişiye göre görünüm: renk, kâğıt, nota adları, ana sayfanın düzeni.
import { kisi, kisiYaz } from './ilerleme.js';
import { ad, yaziAdi } from './notalar.js';

export const RENKLER = [['kece', 'Keçe kırmızısı', '#b5121b', '#9c0c14'], ['lacivert', 'Lacivert', '#1f4a8a', '#183b70'], ['sise', 'Şişe yeşili', '#156b4c', '#10573d'], ['bakir', 'Bakır', '#b24a12', '#963d0d'], ['murdum', 'Mürdüm', '#7c2a66', '#672154'], ['petrol', 'Petrol', '#0f6676', '#0b5361']];
export const KAGITLAR = [['beyaz', 'Beyaz'], ['saman', 'Saman'], ['gece', 'Gece']];
export const BOLUMLER = { devam: 'Kaldığın yerden', seviye: 'Seviyene uygun', benim: 'Son eklenenler', begeni: 'Beğendiklerin', listeler: 'Listelerin', etiketler: 'Etiketler' };
const VARSAYILAN = { renk: 'kece', kagit: 'beyaz', notaAdi: 'do', tusAdi: 'yok', boy: 1, sarki: 'nota', klavye: true, eslik: true, hedef: 20, bolumler: Object.keys(BOLUMLER), gizli: [], sabit: [] };

export const gorunum = () => ({ ...VARSAYILAN, ...kisi().gorunum });
export function gorunumYaz(d) { kisiYaz({ gorunum: { ...kisi().gorunum, ...d } }); uygula(); }
// Koyu kâğıtta okunacak kadar açığı
const acik = (k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(k.slice(i, i + 2), 16) * 0.5 + 255 * 0.5).toString(16).padStart(2, '0')).join('')}`;
export function uygula() {
  const g = gorunum(), r = RENKLER.find(([k]) => k === g.renk) ?? RENKLER[0], s = document.documentElement;
  s.style.setProperty('--kece', r[2]); s.style.setProperty('--kece-koyu', r[3]); s.dataset.kagit = g.kagit; s.style.setProperty('--vurgu', g.kagit === 'gece' ? acik(r[2]) : r[2]);
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', g.kagit === 'gece' ? '#161412' : g.kagit === 'saman' ? '#f5eedf' : '#ffffff');
}
// Ana sayfadaki bölümlerin sırası; sabitlenen etiket karmaları "s:Ad" diye geçer.
export function bolumSirasi() {
  const g = gorunum(), hepsi = [...Object.keys(BOLUMLER), ...g.sabit.map((s) => `s:${s.ad}`)];
  return [...g.bolumler.filter((b) => hepsi.includes(b)), ...hepsi.filter((b) => !g.bolumler.includes(b))];
}

const HARF = { Do: 'C', Re: 'D', Mi: 'E', Fa: 'F', Sol: 'G', La: 'A', Si: 'B' };
export const harfli = () => gorunum().notaAdi === 'harf';
const cevir = (y) => y.replace(/^(Do|Re|Mi|Fa|Sol|La|Si)( diyez| bemol)?/, (_, n, i) => HARF[n] + (i === ' diyez' ? '#' : i ? 'b' : ''));
export const notaAdi = (n) => { const y = typeof n === 'number' ? ad(n) : yaziAdi(n); return harfli() ? cevir(y) : y; };
// "Fa'ya bastın. Mi onun..." cümlesini harflerle yazar.
export const cumle = (y) => (!harfli() ? y : y.replace(/\b(Do|Re|Mi|Fa|Sol|La|Si)( diyeze|'(?:ya|ye|e)) bastın/g, (_, n, e) => `${HARF[n]}${e === ' diyeze' ? '#' : ''}'${n === 'La' ? 'ya' : 'ye'} bastın`).replace(/\b(Do|Re|Mi|Fa|Sol|La|Si)\b( diyez| bemol)?/g, (x) => cevir(x)));
