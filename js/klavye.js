// 61 tuş, gerçek ölçü oranlarıyla. Beyaz tuş 23,5 x 150 mm.
import { ILK, SON, aralik, siyahMi, ad, midi } from './notalar.js';
import { bas, birak } from './midi.js';

// Siyah tuşlar iki beyazın tam ortasında durmaz (gerçek klavyedeki kayma, beyaz tuş eni cinsinden).
const KAYMA = { 1: -0.1, 3: 0.1, 6: -0.13, 8: 0, 10: 0.13 };
const SIYAH_EN = 0.56;

export function klavyeKur(kok, ilk = ILK, son = SON) {
  const BEYAZ = aralik(ilk, son).filter((n) => !siyahMi(n)).length;
  const kapanis = new AbortController(), { signal } = kapanis;
  const tuslar = new Map(), orta = new Map();
  let silme;
  const ust = document.createElement('div'); ust.className = 'etiketler';
  const alt = document.createElement('div'); alt.className = 'tuslar';
  let b = 0;
  for (const n of aralik(ilk, son)) {
    const t = document.createElement('div');
    const siyah = siyahMi(n);
    const en = siyah ? SIYAH_EN : 1;
    const sol = siyah ? b - SIYAH_EN / 2 + KAYMA[n % 12] : b++;
    t.className = siyah ? 'tus siyah' : 'tus beyaz';
    t.style.left = `${(sol / BEYAZ) * 100}%`; t.style.width = `${(en / BEYAZ) * 100}%`;
    t.dataset.nota = n; t.innerHTML = '<i></i><span></span>';
    t.setAttribute('role', 'button'); t.setAttribute('aria-label', `${ad(n)} ${Math.floor(n / 12) - 1}`);
    tuslar.set(n, t); orta.set(n, [sol / BEYAZ, (sol + en) / BEYAZ]);
    alt.append(t);
  }
  kok.replaceChildren(ust, alt);

  const parmak = new Map();
  alt.addEventListener('pointerdown', (o) => {
    const t = o.target.closest('.tus'); if (!t) return;
    o.preventDefault();
    const n = Number(t.dataset.nota); parmak.set(o.pointerId, n);
    bas(n, 80, `ekran:${o.pointerId}`);
  });
  const kalk = (o) => { if (parmak.has(o.pointerId)) { birak(parmak.get(o.pointerId), `ekran:${o.pointerId}`); parmak.delete(o.pointerId); } };
  addEventListener('pointerup', kalk, { signal }); addEventListener('pointercancel', kalk, { signal });
  alt.addEventListener('contextmenu', (o) => o.preventDefault());

  const n2 = (x) => (typeof x === 'number' ? x : midi(x));
  const sinif = (ad, liste) => { for (const [n, t] of tuslar) t.classList.toggle(ad, liste.includes(n)); };
  const api = {
    konum: (n) => orta.get(n),
    oktavlar: aralik(ilk, son).filter((n) => n % 12 === 0).map((n) => orta.get(n)[0]),
    adYaz(kip, adi) { for (const [n, t] of tuslar) if (!siyahMi(n)) t.lastChild.textContent = kip === 'hepsi' || (kip === 'do' && n % 12 === 0) ? adi(n) : ''; },
    basili(n, acik) { tuslar.get(n)?.classList.toggle('basili', acik); },
    isaretle(liste = []) { sinif('hedef', liste.map(n2)); },
    bulundu(liste = []) { sinif('bulundu', liste.map(n2)); },
    adlar(liste = []) { const s = liste.map(n2); for (const [n, t] of tuslar) t.lastChild.textContent = s.includes(n) ? ad(n) : ''; },
    yanlis(n) {
      const t = tuslar.get(n); if (!t) return;
      sinif('yanlis', [n]); clearTimeout(silme); silme = setTimeout(() => sinif('yanlis', []), 900);
    },
    etiketle(liste = []) {
      ust.replaceChildren(...liste.map(([ilk, son, yazi]) => {
        const e = document.createElement('div');
        const x1 = orta.get(n2(ilk))[0], x2 = orta.get(n2(son))[1];
        e.style.left = `${x1 * 100}%`; e.style.width = `${(x2 - x1) * 100}%`; e.textContent = yazi; return e;
      }));
    },
    kapat() { kapanis.abort(); },
    temizle() { sinif('yanlis', []); api.isaretle(); api.bulundu(); api.adlar(); api.etiketle(); }
  };
  return api;
}
