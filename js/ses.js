// Örnekleri önce piyanonun kendisinden çalar; piyano yoksa tabletten.
import { durum, gonder } from './midi.js';
import { ayar } from './ilerleme.js';
let ctx, cikis;
const calan = new Map();

function hazirla() {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    cikis = ctx.createDynamicsCompressor(); cikis.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
}
function tabletBas(n, siddet) {
  hazirla(); tabletBirak(n);
  const t = ctx.currentTime, f = 440 * 2 ** ((n - 69) / 12);
  const kazanc = ctx.createGain(), suzgec = ctx.createBiquadFilter();
  const tepe = 0.32 * (siddet / 100), sonum = Math.max(0.7, 5 - (n - 36) / 15);
  suzgec.type = 'lowpass'; suzgec.frequency.setValueAtTime(Math.min(9000, f * 9), t);
  suzgec.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2), t + sonum * 0.6);
  kazanc.gain.setValueAtTime(0.0001, t);
  kazanc.gain.exponentialRampToValueAtTime(tepe, t + 0.006);
  kazanc.gain.exponentialRampToValueAtTime(tepe * 0.35, t + 0.35);
  kazanc.gain.exponentialRampToValueAtTime(0.0001, t + sonum);
  suzgec.connect(kazanc).connect(cikis);
  const teller = [[1, 0.7], [2, 0.28], [3, 0.14], [4.01, 0.08], [5.02, 0.04]].map(([kat, guc]) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = f * kat; g.gain.value = guc; o.connect(g).connect(suzgec);
    o.start(t); o.stop(t + sonum + 0.05); return o;
  });
  calan.set(n, { kazanc, teller });
}
function tabletBirak(n) {
  const s = calan.get(n); if (!s) return;
  calan.delete(n);
  const t = ctx.currentTime;
  s.kazanc.gain.cancelAndHoldAtTime?.(t);
  s.kazanc.gain.setTargetAtTime(0.0001, t, 0.06);
  s.teller.forEach((o) => { try { o.stop(t + 0.4); } catch { /* zaten durdu */ } });
}
const piyanodan = () => ayar().ses === 'piyano' && durum().hal === 'bagli';
export function sesBas(n, siddet = 80) { if (!piyanodan() || !gonder(n, siddet)) tabletBas(n, siddet); }
export function sesBirak(n) { if (!piyanodan() || !gonder(n, 0)) tabletBirak(n); }

// Kısa tahta sesi: metronom ve uyarı. an = performance.now() cinsinden çalınacağı an.
function tahta(frekans, guc, an, uzun = 0.05) {
  hazirla();
  const t = ctx.currentTime + Math.max(0, (an - performance.now()) / 1000);
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(frekans, t); o.frequency.exponentialRampToValueAtTime(frekans * 0.6, t + uzun);
  g.gain.setValueAtTime(guc, t); g.gain.exponentialRampToValueAtTime(0.0001, t + uzun);
  o.connect(g).connect(cikis); o.start(t); o.stop(t + uzun + 0.01);
}
export function tik(guclu, an = performance.now()) {
  if (piyanodan() && gonder(guclu ? 76 : 77, guclu ? 100 : 75, { kanal: 9, an })) { gonder(guclu ? 76 : 77, 0, { kanal: 9, an: an + 60 }); return; }
  tahta(guclu ? 1500 : 1000, guclu ? 0.5 : 0.3, an);
}
export function uyariSesi() { if (ayar().uyariSesi) tahta(170, 0.55, performance.now(), 0.13); }
// Tabletten çıkan tıkın kulağa varma gecikmesi
export const cikisGecikmesi = () => (piyanodan() ? 0 : ((ctx?.outputLatency ?? 0) + (ctx?.baseLatency ?? 0)) * 1000);

// Bütün parçayı çalar; notada(grup) her basışta çağrılır.
export function calGruplar(liste, { vurusMs, notada = () => {}, bitince = () => {}, bas = performance.now() + 60, siddet = 76 }) {
  const olaylar = [];
  for (const g of liste) {
    olaylar.push([g.t * vurusMs, 1, g]);
    for (const p of g.parcalar) for (const n of p.olay.notalar) {
      const m = n.midi < 0 ? 60 : n.midi;
      olaylar.push([g.t * vurusMs, 2, m], [(g.t + p.sure * (p.olay.kesik ? 0.45 : 0.94)) * vurusMs, 0, m]);
    }
  }
  olaylar.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const acik = new Map(); let i = 0, saat;
  const birak = (m) => { const k = (acik.get(m) ?? 1) - 1; if (k > 0) acik.set(m, k); else { acik.delete(m); sesBirak(m); } };
  (function adim() {
    const an = performance.now() - bas;
    while (i < olaylar.length && olaylar[i][0] <= an) {
      const [, tur, d] = olaylar[i++];
      if (tur === 0) birak(d); else if (tur === 1) notada(d); else { acik.set(d, (acik.get(d) ?? 0) + 1); sesBas(d, siddet); }
    }
    if (i < olaylar.length) saat = setTimeout(adim, Math.max(1, Math.min(20, olaylar[i][0] - an))); else bitince();
  })();
  return () => { clearTimeout(saat); [...acik.keys()].forEach(sesBirak); acik.clear(); };
}

// ezgi: [[midi, vuruş], ...]; null = sessizlik. Durdurma işlevi döndürür.
export function calDinlet(ezgi, { hiz = 84, notada = () => {}, bitince = () => {} } = {}) {
  const vurus = 60000 / hiz;
  let i = 0, saat, son = null;
  const sus = () => { if (son != null) { sesBirak(son); son = null; } };
  (function sonraki() {
    sus();
    if (i >= ezgi.length) { notada(null); bitince(); return; }
    const [n, sure] = ezgi[i];
    notada(n, i++);
    if (n != null) { sesBas(n, 78); son = n; }
    saat = setTimeout(() => { sus(); saat = setTimeout(sonraki, sure * vurus * 0.08); }, sure * vurus * 0.92);
  })();
  return () => { clearTimeout(saat); sus(); };
}
