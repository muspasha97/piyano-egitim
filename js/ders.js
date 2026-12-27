import { h, kesme } from './yap.js';
import { ad, aralik, midi } from './notalar.js';
import { dinle } from './midi.js';
import { calDinlet, calGruplar, uyariSesi } from './ses.js';
import { BekleyenCalisma, Arama, yanlisTarifi } from './degerlendirme.js';
import { gruplar, parcaCoz } from './muzik.js';
import { notaCiz } from './dizek.js';
import { klavyeKur } from './klavye.js';
import { telCiz } from './teller.js';
import { CIZIMLER } from './cizimler.js';
import { okumaAdimi } from './okuma.js';
import { parcaAdimi } from './parca.js';
import { dersBitti } from './ilerleme.js';
import { dersAdresi, siradaki } from './mufredat.js';

const cift = (ezgi) => ezgi.map(([n, s]) => [n && midi(n), s]);

// ders: { id, ad, icerik: { adimlar, ozet } }. Serbest çalışmalar da aynı ekranı kullanır (id'siz).
export function dersEkrani(sahne, klavye, ders) {
  const { adimlar, ozet } = ders.icerik;
  const eve = () => { location.hash = 'dersler'; };
  const govde = h('div.govde'), alt = h('footer'), sayac = h('span');
  const kok = h('section.ders', {}, h('header', {}, h('button', { onclick: eve }, 'Derslere dön'), sayac), govde, alt);
  sahne.replaceChildren(kok);
  let teller = null;
  let no = 0, temizle = [], hataSayisi = 0, canli = true, surum = 0;

  const ortam = (adim) => {
    const soz = h('p.soz', { 'aria-live': 'polite' }), benim = ++surum;
    return {
      adim, klavye: resimKoy(adim), calarken: (n) => teller?.cal(n), govde, soz,
      anahtar: adim.anahtar ?? (ders.id ? `${ders.id}:${no}` : null),
      soyle: (yazi) => { soz.classList.remove('uyari'); soz.textContent = kesme(yazi); },
      uyar: (yazi, sesli = true) => { soz.textContent = kesme(yazi); soz.classList.remove('uyari'); void soz.offsetWidth; soz.classList.add('uyari'); if (sesli) uyariSesi(); },
      bilgi: (yazi) => { sayac.textContent = kesme(yazi); },
      hata: () => { hataSayisi++; },
      birakinca: (f) => temizle.push(f),
      gecerli: () => canli && benim === surum,
      dinleHam: dinle,
      dinle: (tur, f) => temizle.push(dinle(tur, f)),
      altlik: (...dugmeler) => alt.replaceChildren(soz, ...dugmeler.filter(Boolean)),
      dugme: (yazi, f) => h('button.dugme', { onclick: f }, yazi),
      devam: (yazi = 'Devam') => h('button.dugme', { onclick: ileri }, yazi),
      yeniden: () => h('button.yazi-dugme', { onclick: ac }, 'Bir daha'),
      sonuc: ders.sonuc, ileri
    };
  };
  // Yakın plan: anlatılan tuşlar büyük çizilir ve alttaki klavyeyle birlikte işaretlenir.
  function resimKoy(adim) {
    teller = null;
    const cizim = CIZIMLER[adim.resim];
    if (!adim.yakin && !cizim && adim.resim !== 'teller') return klavye;
    govde.classList.add('resimli');
    const kap = h('div.resim'); govde.append(h('div.metin'), kap);
    if (cizim) { kap.innerHTML = cizim; return klavye; }        // yalnızca projedeki sabit çizimler
    if (adim.resim === 'teller') {
      teller = telCiz(kap); temizle.push(teller.kapat, dinle('bas', (n) => teller?.cal(n)));
      return klavye;
    }
    const yer = h('div.yakin'); kap.append(yer);
    const buyuk = klavyeKur(yer, ...adim.yakin.map(midi));
    yer.style.setProperty('--beyaz', yer.querySelectorAll('.beyaz').length);
    temizle.push(buyuk.kapat, dinle('bas', (n) => buyuk.basili(n, true)), dinle('birak', (n) => buyuk.basili(n, false)));
    buyuk.etiketle(adim.etiket); buyuk.adlar(adim.adlar); buyuk.isaretle(adim.isaret);
    const ikisi = (a) => (...b) => { klavye[a](...b); buyuk[a](...b); };
    return { ...klavye, isaretle: ikisi('isaretle'), yanlis: ikisi('yanlis'), bulundu: ikisi('bulundu') };
  }
  function ileri() { no++; ac(); }
  function ac() {
    temizle.forEach((f) => f()); temizle = []; klavye.temizle();
    govde.className = 'govde'; govde.replaceChildren(); alt.replaceChildren();
    const adim = adimlar[no];
    if (!adim) return bitis();
    sayac.textContent = adimlar.length > 1 ? `${no + 1} / ${adimlar.length}` : '';
    kok.classList.toggle('etiketli', Boolean(adim.etiket && !adim.yakin));
    if (!adim.yakin) klavye.etiketle(adim.etiket);
    klavye.adlar(adim.adlar); klavye.isaretle(adim.isaret);
    ADIM[adim.tur](ortam(adim));
  }
  function bitis() {
    surum++; sayac.textContent = ''; kok.classList.remove('etiketli');
    if (ders.id) dersBitti(ders.id);
    const sonraki = ders.id && siradaki(), cokHata = ders.id && hataSayisi > Math.max(8, adimlar.length * 3);
    const bastan = () => { ders.yeni?.(); no = 0; hataSayisi = 0; ac(); }, git = () => { const a = sonraki ? dersAdresi(sonraki) : '#dersler'; if (location.hash === a) bastan(); else location.hash = a; };
    govde.replaceChildren(h('h1', {}, ozet), h('p', {}, hataSayisi === 0 ? 'Hiç yanlış tuşa basmadın.' : `${hataSayisi} kez yanlış tuşa bastın.${cokHata ? ' Yeni konuya geçmeden bu dersi bir daha çalmak iyi olur.' : ''}`));
    const ilerle = sonraki ? 'Sonraki ders' : 'Derslere dön';
    alt.replaceChildren(h('p.soz', {}, sonraki ? `Sırada: ${sonraki.ad}` : ''),
      ...(cokHata ? [h('button.yazi-dugme', { onclick: git }, ilerle), h('button.dugme', { onclick: bastan }, 'Bir daha çal')]
        : [h('button.yazi-dugme', { onclick: bastan }, ders.id ? 'Dersi baştan al' : 'Bir daha'), h('button.dugme', { onclick: git }, ilerle)]));
  }
  ac();
  return () => { canli = false; temizle.forEach((f) => f()); };
}

const yer = (o) => o.govde.querySelector('.metin') ?? o.govde;
const yaziKoy = (o) => yer(o).append(h('h1', {}, o.adim.baslik), o.adim.metin ? h('p', {}, o.adim.metin) : '');

const inceKlavye = (o) => { document.body.classList.add('ince-klavye'); o.birakinca(() => document.body.classList.remove('ince-klavye')); };

const ADIM = {
  async anlat(o) {
    const { adim, klavye } = o;
    yaziKoy(o);
    let model = null, kagit = null;
    if (adim.parca) {
      model = parcaCoz(adim.parca); o.govde.classList.add('ornekli'); inceKlavye(o);
      const kap = h('div.dizek'); o.govde.append(kap);
      kagit = await notaCiz(kap, model, { parmak: 'yok', sik: true, enBuyuk: 3.1, ...adim.cizim });
      if (!o.gecerli()) return;
      if (adim.altyazi) Object.values(model.eller).flat().flatMap((m) => m.olaylar).filter((x) => x.notalar.length || x.sus).forEach((x, i) => adim.altyazi[i] && kagit.etiket(x, adim.altyazi[i]));
    }
    const sesli = adim.dinlet || (model && adim.sessiz !== true);
    if (!sesli) { o.altlik(o.devam()); return; }
    let dur = null;
    const kes = () => { dur?.(); dur = null; dugme.textContent = 'Dinle'; klavye.isaretle(adim.isaret); kagit?.simdi([]); };
    const dugme = h('button.yazi-dugme', { onclick: () => {
      if (dur) { kes(); return; }
      dugme.textContent = 'Durdur';
      dur = model
        ? calGruplar(gruplar(model), { vurusMs: 60000 / model.hiz, notada: (g) => { kagit.simdi(g.olaylar); klavye.isaretle(g.notalar.filter((n) => n > 0)); }, bitince: kes })
        : calDinlet(cift(adim.dinlet), { notada: (n) => { klavye.isaretle(n == null ? [] : [n]); if (n != null) o.calarken(n); }, bitince: kes });
    } }, 'Dinle');
    o.birakinca(() => dur?.());
    o.altlik(dugme, o.devam());
  },

  // Nota kâğıdı olmadan, adlarla
  cal(o) {
    const { adim, klavye } = o;
    yaziKoy(o);
    const adlar = adim.ezgi.map(([n], i) => h('span', {}, adim.parmaklar ? String(adim.parmaklar[i]) : ad(midi(n))));
    yer(o).append(h('div.adlar', {}, adlar));
    const calisma = new BekleyenCalisma(adim.ezgi.map(([n]) => midi(n)));
    const goster = () => { adlar.forEach((e, i) => { e.className = i < calisma.konum ? 'gecti' : i === calisma.konum ? 'simdi' : ''; }); if (adim.yardim === 'isaret') klavye.isaretle(calisma.beklenen); };
    goster(); o.altlik();
    o.dinle('bas', (n) => {
      const s = calisma.bas(n);
      if (s.tur === 'yanlis') {
        o.hata(); o.uyar(yanlisTarifi(s.hedef, n)); klavye.yanlis(n);
        if (calisma.hatalar.filter((x) => x.konum === s.konum).length >= 2) klavye.isaretle([s.hedef]);
      }
      if (s.tur === 'dogru' || s.tur === 'bitti') { o.soyle(''); if (adim.yardim !== 'isaret') klavye.isaretle(); goster(); }
      if (s.tur === 'bitti') {
        const adet = calisma.hatalar.length;
        o.soyle(adet === 0 ? 'Baştan sona doğru.' : `Tamamladın, ${adet} yanlış basışla.`);
        o.altlik(o.yeniden(), o.devam());
      }
    });
  },

  ara(o) {
    const { adim, klavye } = o;
    yaziKoy(o); o.altlik();
    const liste = adim.gruplar?.map((g) => [].concat(g).map(midi)) ?? aralik(...adim.alan.map(midi)).map((n) => [n]);
    const arama = new Arama(liste, adim.yeter);
    o.dinle('bas', (n) => {
      const s = arama.bas(n);
      if (s.tur === 'yanlis') { o.hata(); klavye.yanlis(n); o.uyar(adim.yanlis ?? 'Orası değil. İşaretli bölgeden bir tuşa bas.'); }
      if (s.tur === 'dogru' || s.tur === 'bitti') {
        klavye.bulundu([...arama.bulunan]);
        const kalan = arama.yeter - arama.tamam;
        o.soyle(kalan > 0 ? `${kalan} ${adim.gruplar?.[0] instanceof Array ? 'grup' : 'tane'} kaldı.` : adim.bitince);
      }
      if (s.tur === 'bitti') o.altlik(o.yeniden(), o.devam());
    });
  },

  kulak(o) {
    const { adim, klavye } = o;
    yaziKoy(o);
    const ORTA = midi('Do4');
    let i = 0, dur = null, bekliyor = false, saat;
    const sor = () => {
      bekliyor = false; dur?.();
      dur = calDinlet(cift([[adim.ciftler[i][0], 2], [adim.ciftler[i][1], 2]]), { notada: (n) => { if (n != null) o.calarken(n); }, bitince: () => { dur = null; bekliyor = true; o.soyle('İnceldi mi, kalınlaştı mı?'); } });
      o.soyle('Dinle…');
    };
    o.birakinca(() => { dur?.(); clearTimeout(saat); });
    o.altlik(h('button.dugme', { onclick: () => { o.altlik(h('button.yazi-dugme', { onclick: sor }, 'Yeniden çal')); sor(); } }, 'Sesleri çal'));
    o.dinle('bas', (n) => {
      if (!bekliyor) return;
      const [a, b] = adim.ciftler[i].map(midi), inceldi = b > a;
      klavye.isaretle([a, b]);
      if (inceldi !== n > ORTA) { o.hata(); klavye.yanlis(n); o.uyar(`Tersi: ses ${inceldi ? 'inceldi' : 'kalınlaştı'}. Bir daha dinle.`); }
      else { i++; o.soyle(i < adim.ciftler.length ? `Evet, ${inceldi ? 'inceldi' : 'kalınlaştı'}.` : 'Hepsini ayırt ettin.'); }
      bekliyor = false;
      if (i >= adim.ciftler.length) { o.altlik(o.yeniden(), o.devam()); return; }
      saat = setTimeout(() => { klavye.isaretle(); sor(); }, 1900);
    });
  },

  // sorular: [[soru, [doğru, yanlış, ...], açıklama], ...]
  async soru(o) {
    const { adim } = o; let i = 0;
    if (adim.sorular.some((s) => s[3])) inceKlavye(o);
    async function sor() {
      const [soru, secenekler, neden, parca] = adim.sorular[i];
      const karisik = secenekler.map((y, k) => [y, k === 0]).sort((a, b) => a[0].localeCompare(b[0], 'tr', { numeric: true }));
      const liste = h('div.secenekler', {}, karisik.map(([y, dogru]) => h('button', { onclick: (e) => {
        if (liste.dataset.bitti) return;
        if (!dogru) { o.hata(); e.currentTarget.classList.add('degil'); o.uyar('O değil. Bir daha düşün.'); return; }
        liste.dataset.bitti = 1; e.currentTarget.classList.add('dogru'); o.soyle(neden);
        i++; o.altlik(i < adim.sorular.length ? o.dugme('Sonraki soru', sor) : o.devam());
      } }, y)));
      const kap = parca && h('div.dizek');
      o.govde.classList.toggle('ornekli', Boolean(parca));
      o.govde.replaceChildren(...[h('h1', {}, soru), kap, liste].filter(Boolean)); o.soyle(''); o.altlik();
      if (kap) await notaCiz(kap, parcaCoz(parca), { parmak: 'yok', sik: true, enBuyuk: 2.6, ...adim.cizim });
    }
    await sor();
  },

  okuma: okumaAdimi,
  parca: parcaAdimi
};
