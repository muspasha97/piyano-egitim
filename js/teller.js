// Altı tel: kalın ve uzun olan kalın ses verir. Çalınan tuşun teli titrer.
const NS = 'http://www.w3.org/2000/svg';
const TEL = [[560, 10], [470, 7], [380, 4.8], [300, 3.2], [235, 2], [185, 1.2]];

export function telCiz(kap) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 580 350'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Kalından inceye altı piyano teli');
  const teller = TEL.map(([boy, kalin], i) => {
    const y = 35 + i * 56, e = document.createElementNS(NS, 'path');
    e.setAttribute('stroke-width', kalin); svg.append(e);
    for (const x of [8, 8 + boy]) { const p = document.createElementNS(NS, 'circle'); p.setAttribute('cx', x); p.setAttribute('cy', y); p.setAttribute('r', 7); svg.append(p); }
    const ciz = (a) => e.setAttribute('d', `M8 ${y}Q${8 + boy / 2} ${y + a} ${8 + boy} ${y}`);
    ciz(0); return { e, ciz, kare: 0, i };
  });
  kap.append(svg);
  const durgun = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    cal(n) {
      const t = teller[Math.min(5, Math.max(0, Math.round((n - 36) / 12)))], bas = performance.now();
      cancelAnimationFrame(t.kare); t.e.classList.add('calan');
      (function adim(an) {
        const s = (an - bas) / 1000;
        if (s > 1.3) { t.ciz(0); t.e.classList.remove('calan'); return; }
        if (!durgun) t.ciz(Math.sin(s * (34 + t.i * 14)) * (44 - t.i * 5) * Math.exp(-3 * Math.max(0, s)));
        t.kare = requestAnimationFrame(adim);
      })(bas);
    },
    kapat() { teller.forEach((t) => cancelAnimationFrame(t.kare)); }
  };
}
