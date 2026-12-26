import { biten } from './ilerleme.js';
let uniteler = [], icerik = {};

export async function mufredatYukle() {
  const al = async (yol) => { const y = await fetch(yol); if (!y.ok) throw new Error(`${yol}: ${y.status}`); return y.json(); };
  uniteler = (await al('icerik/mufredat.json')).uniteler;
  icerik = Object.assign({}, ...await Promise.all(uniteler.map((u) => al(`icerik/uniteler/${u.no}.json`))));
}
export const tumDersler = () => uniteler.flatMap((u) => u.dersler.map((ad, i) => {
  const id = `${u.no}.${i + 1}`;
  return { id, ad, no: i + 1, unite: u, icerik: icerik[id] };
}));
export const uniteListesi = () => uniteler;
export const dersBul = (id) => tumDersler().find((d) => d.id === id);
export const siradaki = () => tumDersler().find((d) => !biten(d.id));
export const dersAdresi = (d) => `#ders-${d.id.replace('.', '-')}`;

// Bitirilen derslerin öğrettiği notalar: { sag: [...], sol: [...] }
export function ogrenilen() {
  const s = { sag: [], sol: [] };
  for (const d of tumDersler()) if (biten(d.id)) for (const el of ['sag', 'sol']) s[el].push(...(d.icerik.ogretir?.[el] ?? []));
  return s;
}
export const parcalar = () => tumDersler().flatMap((d) => d.icerik.adimlar.map((a, i) => ({ ders: d, adim: a, no: i })).filter((x) => x.adim.eser));
