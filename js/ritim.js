// Metronomla çalma motoru: sayım, tık, zamanı gelen nota, basışların değerlendirilmesi. Ekranı bilmez.
import { dinle } from './midi.js';
import { cikisGecikmesi, tik } from './ses.js';
import { RitimHakemi } from './degerlendirme.js';
import { vuruslar } from './muzik.js';
import { ayar } from './ilerleme.js';

// o: { model, liste, ms, vurus(v), nota(grup), basildi(sonuc, nota), kacti(grup), bitti(ozet), basladi(sifir), tikla }
export function ritimKos(o) {
  const { model, liste, ms } = o, { hazir, vuruslar: l } = vuruslar(model, liste);
  const hakem = new RitimHakemi(liste, ms), sifir = performance.now() + 350 + hazir * ms, kayma = cikisGecikmesi() + ayar().gecikme;
  const saatler = new Set(), an = () => performance.now() - sifir;
  let v = 0, sira = 0;
  o.basladi?.(sifir);
  const dongu = setInterval(() => {
    const simdi = an();
    while (v < l.length && l[v].t * ms < simdi + 140) {
      const x = l[v++], zaman = sifir + x.t * ms;
      if (o.tikla !== false || x.t < 0) tik(x.guclu, zaman);
      const s = setTimeout(() => { saatler.delete(s); o.vurus?.({ ...x, sayim: x.t < 0 }); }, Math.max(0, zaman - performance.now())); saatler.add(s);
    }
    while (sira < liste.length && liste[sira].t * ms <= simdi + 30) o.nota?.(liste[sira++]);
    for (const g of hakem.gecen(simdi - kayma)) o.kacti?.(g);
    if (simdi > liste.toplam * ms + hakem.pencere + kayma) { dur(); o.bitti?.(hakem.ozet()); }
  }, 25);
  const birak = [
    dinle('birak', (n) => hakem.birak(n, an() - kayma)),
    dinle('bas', (n, siddet, kaynak, zaman) => {
      const s = hakem.bas(n, zaman - sifir - kayma);
      if (s.tur === 'yanlis' && an() < -ms) return;            // sayım sırasında yer arama
      o.basildi?.(s, n);
    })
  ];
  function dur() { clearInterval(dongu); saatler.forEach(clearTimeout); saatler.clear(); birak.forEach((f) => f()); }
  return dur;
}
