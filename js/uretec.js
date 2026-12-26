// Hiç görmediğin kısa parçalar üretir. Seviyelerin sırası ABRSM'nin (Initial, Grade 1, Grade 2) okuma ölçütlerine dayanır.
import { ADLAR, coz } from './notalar.js';

export const SEVIYELER = [
  { ad: 'Sağ el, beş nota', eller: ['sag'], tonlar: ['Do'], olculer: ['4/4'], uzunluk: 4, ritim: [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [2, 2]], hiz: 60 },
  { ad: 'Sol el, beş nota', eller: ['sol'], tonlar: ['Do'], olculer: ['4/4'], uzunluk: 4, ritim: [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [2, 2]], hiz: 60 },
  { ad: 'Eller sırayla', eller: ['sag', 'sol'], sirayla: true, tonlar: ['Do'], olculer: ['4/4', '3/4'], uzunluk: 4, ritim: [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [2, 2]], hiz: 60 },
  { ad: 'İki el, uzun ses üstüne', eller: ['sag', 'sol'], tonlar: ['Do', 'Sol', 'Fa'], olculer: ['4/4', '3/4'], uzunluk: 4, ritim: [[1, 1, 1, 1], [2, 1, 1], [1, 1, 2], [1, 1, 0.5, 0.5, 1]], hiz: 60 },
  { ad: 'İki el, hareketli', eller: ['sag', 'sol'], solHareketli: true, tonlar: ['Do', 'Sol', 'Fa', 'Re'], olculer: ['4/4', '3/4'], uzunluk: 6, ritim: [[1, 1, 1, 1], [1.5, 0.5, 1, 1], [0.5, 0.5, 1, 2], [1, 0.5, 0.5, 2], [2, 0.5, 0.5, 1]], hiz: 66 },
  { ad: 'Akorlu eşlik, minör tonlar', eller: ['sag', 'sol'], akor: true, tonlar: ['Do', 'Sol', 'Fa', 'Re', 'La minör', 'Mi minör'], olculer: ['4/4', '3/4'], uzunluk: 8, ritim: [[1, 1, 1, 1], [1.5, 0.5, 1, 1], [0.5, 0.5, 0.5, 0.5, 2], [1, 0.5, 0.5, 2]], hiz: 66 }
];
const UC = [[1, 1, 1], [2, 1], [1, 2], [3]], UC_SEKIZ = [[1, 1, 1], [2, 1], [1, 0.5, 0.5, 1], [0.5, 0.5, 1, 1]];
const KOK = { Do: 'Do', Sol: 'Sol', Fa: 'Fa', Re: 'Re', 'La minör': 'La', 'Mi minör': 'Mi' };
const DONANIM = { Sol: { Fa: '#' }, Re: { Fa: '#', Do: '#' }, Fa: { Si: 'b' }, 'Mi minör': { Fa: '#' } };

export function uret(seviye, rastgele = Math.random) {
  const s = SEVIYELER[seviye - 1], sec = (l) => l[Math.floor(rastgele() * l.length)];
  const ton = sec(s.tonlar), olcu = sec(s.olculer), boy = Number(olcu[0]), kok = KOK[ton];
  const ad = (sira) => { const d = ADLAR[((sira % 7) + 7) % 7]; return `${d}${DONANIM[ton]?.[d] ?? ''}${Math.floor(sira / 7)}`; };
  const sagTaban = coz(`${kok}4`).sira, solTaban = coz(`${kok}${['Do', 'Re', 'Mi', 'Fa'].includes(kok) ? 3 : 2}`).sira;
  const kaliplar = boy === 3 ? (seviye >= 4 ? UC_SEKIZ : UC) : s.ritim;
  const sure = (x) => (x === 1 ? '' : `/${x}`);
  const ezgi = (taban, sonda) => {
    let d = sec([0, 2, 4]);
    return Array.from({ length: s.uzunluk }, (_, m) => {
      const son = m === s.uzunluk - 1 && sonda, kalip = son ? [boy] : sec(kaliplar);
      return kalip.map((r) => {
        if (son) d = 0;
        const y = `${ad(taban + d)}${sure(r)}`;
        const adim = rastgele() < 0.72 ? 1 : 2;           // çoğunlukla yan yana, bazen atlayarak
        let yon = rastgele() < 0.5 ? -1 : 1;
        if (d + yon * adim < 0 || d + yon * adim > 4) yon = -yon;
        d = m === s.uzunluk - 2 ? Math.max(0, d - (d > 1 ? 1 : 0)) || 1 : d + yon * adim;
        return y;
      }).join(' ');
    });
  };
  const p = { ton, olcu, hiz: s.hiz, konum: {} };
  const sus = `-/${boy}`;
  if (s.sirayla) {
    const a = ezgi(sagTaban, true), b = ezgi(solTaban, true), yari = s.uzunluk / 2;
    p.sag = a.map((m, i) => (i < yari ? m : sus)).join(' | '); p.sol = b.map((m, i) => (i < yari ? sus : m)).join(' | ');
  } else {
    if (s.eller.includes('sag')) p.sag = ezgi(sagTaban, true).join(' | ');
    if (s.eller.includes('sol')) p.sol = s.eller.length === 1 || s.solHareketli
      ? (s.solHareketli ? Array.from({ length: s.uzunluk }, (_, m) => (m === s.uzunluk - 1 ? `${ad(solTaban)}/${boy}` : boy === 3 ? `${ad(solTaban + sec([0, 4]))}/2 ${ad(solTaban + 2)}` : `${ad(solTaban + sec([0, 2]))}/2 ${ad(solTaban + sec([3, 4]))}/2`)) : ezgi(solTaban, true)).join(' | ')
      : Array.from({ length: s.uzunluk }, (_, m) => {
        const k = m === 0 || m === s.uzunluk - 1 ? 0 : m === s.uzunluk - 2 ? 4 : sec([0, 3, 4]);
        if (!s.akor) return `${ad(solTaban + k)}/${boy}`;
        const ust = { 0: [0, 2, 4], 3: [0, 3, 5], 4: [-1, 1, 4] }[k];
        return `${ust.map((x) => ad(solTaban + x)).join('+')}/${boy}`;
      }).join(' | ');
  }
  if (p.sag) p.konum.sag = `${kok}4`;
  if (p.sol && !s.akor) p.konum.sol = ad(solTaban);
  return p;
}
