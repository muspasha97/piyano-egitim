// Nota kartları: dizekte bir nota çıkar, tuşunu çalarsın. Zorlandığın notalar daha sık gelir.
import { h } from './yap.js';
import { midi, yaziAdi } from './notalar.js';
import { parcaCoz } from './muzik.js';
import { BekleyenCalisma, okumaKaydet, satirSec, yanlisTarifi } from './degerlendirme.js';
import { notaCiz } from './dizek.js';
import { okumaGecmisi, okumaYaz } from './ilerleme.js';

// notalar: { sag: ['Do4'], sol: ['Fa3'] }. Aynı tuş iki dizekte ayrı ayrı izlenir.
export async function okumaAdimi(o) {
  const { adim, klavye } = o, kaynak = Array.isArray(adim.notalar) ? { sag: adim.notalar } : adim.notalar;
  const kartlar = ['sag', 'sol'].flatMap((el) => (kaynak[el] ?? []).map((yazi) => `${el}:${yazi}`));
  const eller = ['sag', 'sol'].filter((e) => kaynak[e]?.length), takilan = {};
  let satirNo = 0, calisma = null, kagit = null, satir = [], olaylar = [], an = 0;
  o.govde.classList.add('dizekli');

  async function satirAc() {
    satir = satirSec(kartlar, okumaGecmisi(), adim.adet ?? 8);
    const parca = {};
    for (const el of eller) parca[el] = satir.map((k) => (k.startsWith(el) ? k.split(':')[1] : '_')).join(' ');
    const model = parcaCoz(parca), kap = h('div.dizek');
    o.govde.replaceChildren(...(adim.baslik && satirNo === 0 ? [h('h1', {}, adim.baslik)] : []), kap); calisma = null;
    const k = await notaCiz(kap, model, { olcuCizgisi: false, zamanIsareti: false, esit: true, parmak: 'yok' });
    if (!o.gecerli()) return;
    kagit = k; calisma = new BekleyenCalisma(satir.map((s) => midi(s.split(':')[1])));
    olaylar = satir.map((s, i) => model.eller[s.split(':')[0]][0].olaylar[i]);
    olaylar.forEach((x, i) => k.goster([x], i === 0)); k.simdi([olaylar[0]]); an = performance.now();
    if (satirNo === 0) o.soyle('Kırmızı notanın tuşuna bas.');
  }
  function bitti() {
    const enZor = Object.entries(takilan).sort((a, b) => b[1] - a[1])[0];
    o.soyle(enZor ? `En çok ${yaziAdi(enZor[0].split(':')[1])} notasında takıldın. Bir dahaki sefere daha sık gelecek.` : 'Hepsini ilk basışta okudun.');
    o.altlik(o.yeniden(), o.devam(adim.sonYazi));
  }
  o.altlik();
  o.dinle('bas', (n) => {
    if (!calisma || calisma.bitti) return;
    const s = calisma.bas(n), denemeler = calisma.hatalar.filter((x) => x.konum === s.konum).length;
    if (s.tur === 'yanlis') {
      o.hata(); klavye.yanlis(n); kagit.yanlis(olaylar[s.konum], n); o.uyar(yanlisTarifi(s.hedef, n, yaziAdi(satir[s.konum].split(':')[1])));
      if (denemeler >= 2) klavye.isaretle([s.hedef]);
      return;
    }
    const kart = satir[s.konum], olay = olaylar[s.konum];
    if (denemeler) takilan[kart] = (takilan[kart] ?? 0) + 1;
    okumaYaz(okumaKaydet(okumaGecmisi(), kart, denemeler === 0, performance.now() - an));
    klavye.isaretle(); kagit.yanlis(olay, null); o.soyle(''); kagit.gecti([olay]);
    kagit.etiket(olay, yaziAdi(kart.split(':')[1]), denemeler ? 'takildi' : '');
    if (s.tur !== 'bitti') { kagit.goster([olaylar[s.konum + 1]], true); kagit.simdi([olaylar[s.konum + 1]]); an = performance.now(); return; }
    kagit.simdi([]);
    if (++satirNo >= (adim.satir ?? 2)) bitti();
    else { const saat = setTimeout(satirAc, 900); o.birakinca(() => clearTimeout(saat)); }
  });
  await satirAc();
}
