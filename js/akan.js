// Akan notalar: her nota, çalacağın tuşun üstüne doğru iner. Boyu ne kadar tutacağını gösterir.
import { siyahMi } from './notalar.js';
import { notaAdi } from './gorunum.js';

const GORUNEN = 5;                                            // ekranda kaç vuruş ilerisi görünür
export function akanKur(kap, klavye) {
  const tuval = document.createElement('canvas'), c = tuval.getContext('2d'); tuval.className = 'akan'; kap.append(tuval);
  let W = 0, H = 0, notalar = [], olculer = [], el = 'iki', t = 0, kare = 0, saat = null, hedef = null; const gecen = new Set(), kacan = new Set();
  const renk = (a) => getComputedStyle(kap).getPropertyValue(a).trim();
  let R = {};
  const boyut = () => { const k = devicePixelRatio || 1; W = tuval.clientWidth; H = tuval.clientHeight; tuval.width = W * k; tuval.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); R = { kece: renk('--vurgu'), murekkep: renk('--murekkep'), soluk: renk('--soluk'), cizgi: renk('--cizgi'), kagit: renk('--kagit') }; ciz(); };
  const izle = new ResizeObserver(boyut); izle.observe(tuval);
  function ciz() {
    if (!W) return; c.clearRect(0, 0, W, H);
    const v = H / GORUNEN, y = (x) => H - (x - t) * v; c.font = '600 15px Familjen'; c.textAlign = 'center';
    c.strokeStyle = R.cizgi; c.lineWidth = 1; c.beginPath();
    for (const n of klavye.oktavlar) { c.moveTo(n * W, 0); c.lineTo(n * W, H); } c.stroke();
    for (const o of olculer) { const yy = y(o.t); if (yy < 0 || yy > H) continue; c.strokeStyle = R.soluk; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke(); c.fillStyle = R.soluk; c.textAlign = 'left'; c.fillText(String(o.no + 1), 8, yy - 7); c.textAlign = 'center'; }
    for (const n of notalar) {
      const alt = y(n.t), ust = y(n.t + n.sure) + 3; if (ust > H + 2 || alt < 0) continue;
      const [x1, x2] = klavye.konum(n.midi), gen = (x2 - x1) * W, siyah = siyahMi(n.midi), p = siyah ? 1 : gen * 0.14, x = x1 * W + p, en = gen - 2 * p, benim = el === 'iki' || n.el === el;
      const simdi = benim && Math.abs(n.t - (hedef ?? -9)) < 0.001;
      c.globalAlpha = !benim ? 0.22 : gecen.has(n.g) ? 0.32 : 1; const r = simdi || kacan.has(n.g) ? R.kece : R.murekkep, boy = Math.max(8, alt - ust);
      if (n.el === 'sol') { c.fillStyle = R.kagit; c.fillRect(x, ust, en, boy); c.strokeStyle = r; c.lineWidth = 3; c.strokeRect(x + 1.5, ust + 1.5, en - 3, boy - 3); } else { c.fillStyle = r; c.fillRect(x, ust, en, boy); }
      if (boy > 24 && en > 17) { c.fillStyle = n.el === 'sol' ? r : R.kagit; c.fillText(notaAdi(n.yazi).replace(' diyez', '#').replace(' bemol', 'b'), x + en / 2, alt - 8); }
      c.globalAlpha = 1;
    }
  }
  const dongu = () => { if (saat) { t = saat(); ciz(); kare = requestAnimationFrame(dongu); } };
  return {
    kur(liste, hangi) { cancelAnimationFrame(kare); saat = null; hedef = null; el = hangi; olculer = liste.olculer; gecen.clear(); kacan.clear(); notalar = liste.flatMap((g) => g.parcalar.flatMap((p) => p.olay.notalar.map((n) => ({ t: g.t, g: `${g.t}`, sure: p.sure, midi: n.midi, yazi: n.yazi, el: p.olay.el })))).sort((a, b) => a.t - b.t); t = 0; ciz(); },
    oynat(sifir, ms) { cancelAnimationFrame(kare); saat = () => (performance.now() - sifir) / ms; dongu(); },
    // Kendi hızında: sıradaki nota gelene kadar kayar, orada bekler.
    git(yeni) { cancelAnimationFrame(kare); hedef = yeni; const a = t, b = performance.now(), s = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 170; saat = null; (function adim() { const k = Math.min(1, (performance.now() - b) / s); t = a + (yeni - a) * k * (2 - k); ciz(); if (k < 1) kare = requestAnimationFrame(adim); })(); },
    simdi(g) { hedef = g?.t ?? null; ciz(); }, gecti(g) { gecen.add(`${g.t}`); ciz(); }, kacti(g) { kacan.add(`${g.t}`); ciz(); },
    dur() { cancelAnimationFrame(kare); saat = null; }, yenile: boyut,
    kapat() { cancelAnimationFrame(kare); saat = null; izle.disconnect(); tuval.remove(); }
  };
}
