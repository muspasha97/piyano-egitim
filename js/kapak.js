// Her şarkının kapağı kendi notalarıdır: ilk ölçülerin çizgisi, sağ el dolu, sol el soluk.
import { gruplar, parcaCoz } from './muzik.js';
export const KAPAK_RENK = ['#b5121b', '#1f4a8a', '#156b4c', '#b97a10', '#7c2a66', '#2b2624', '#c04e1c', '#0f6676'];
const kayit = new WeakMap();
const ozet = (s) => { let x = 7; for (const c of s) x = (x * 31 + c.codePointAt(0)) >>> 0; return x; };
export const kapakRengi = (s) => KAPAK_RENK[s.renk ?? ozet(s.id) % KAPAK_RENK.length];
function yollar(parca) {
  if (kayit.has(parca)) return kayit.get(parca);
  const m = parcaCoz(parca); let son = 0, t = 0; while (son < m.olcuSayisi - 1 && t + m.boylar[son] < 15.5) t += m.boylar[son++];
  const g = gruplar(m, { son: Math.max(0, son) }), sesler = g.flatMap((x) => x.parcalar.flatMap((p) => p.olay.notalar.map((n) => [p.olay.el, x.t, p.sure, n.midi])));
  const T = g.toplam || 1, alt = Math.min(...sesler.map((x) => x[3])), ust = Math.max(...sesler.map((x) => x[3])), ara = Math.max(12, ust - alt), kal = Math.max(2.6, Math.min(6, 72 / ara));
  const y = (n) => (84 - ((n - alt + (ara - (ust - alt)) / 2) / ara) * 68).toFixed(1), d = { sag: '', sol: '' };
  for (const [el, b, s, n] of sesler) d[el] += `M${((b / T) * 100).toFixed(1)} ${y(n)}h${Math.max(0.8, (s / T) * 100 - 0.9).toFixed(1)}`;
  const c = { ...d, kal: kal.toFixed(1) }; kayit.set(parca, c); return c;
}
const NS = 'http://www.w3.org/2000/svg';
export function kapak(s, sinif = '') {
  const e = document.createElementNS(NS, 'svg'), y = yollar(s.parca);
  e.setAttribute('viewBox', '0 0 100 100'); e.setAttribute('class', `kapakcik ${sinif}`); e.setAttribute('aria-hidden', 'true'); e.style.background = kapakRengi(s);
  for (const [d, o] of [[y.sol, 0.42], [y.sag, 1]]) if (d) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); p.setAttribute('stroke', '#fff'); p.setAttribute('stroke-width', y.kal); p.setAttribute('opacity', o); e.append(p); }
  return e;
}
