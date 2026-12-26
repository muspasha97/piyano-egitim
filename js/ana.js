import { h } from './yap.js';
import { midi } from './notalar.js';
import { dinle, durum, baglan } from './midi.js';
import { biten, profil, okumaSeviyesi } from './ilerleme.js';
import { siradaki, tumDersler, uniteListesi, dersAdresi } from './mufredat.js';
import { isinmaVar, kartlarVar } from './serbest.js';

const BASLA_TUSU = midi('Do4');
const git = (a) => { location.hash = a; };
const nasil = () => h('button', { onclick: () => git('baglanti') }, 'Nasıl bağlanır?');
const DURUM = {
  desteksiz: () => ['Bu tarayıcı piyanoyu okuyamıyor. Chrome ile aç.'],
  izinsiz: () => ['Piyano bağlı değil. ', nasil()],
  reddedildi: () => ['Piyano izni kapalı. Site ayarlarından MIDI iznini aç. ', h('button', { onclick: baglan }, 'Yeniden dene')],
  yok: () => ['Piyano görünmüyor. ', nasil()],
  bagli: (d) => [`${d.ad} bağlı.`]
};

export function anaEkran(sahne, klavye) {
  const ders = siradaki();
  const baglanti = h('p.baglanti', { 'aria-live': 'polite' });
  const durumYaz = (d) => baglanti.replaceChildren(...DURUM[d.hal](d));
  durumYaz(durum());

  const satir = (ad, son, f, sinif = '') => h(sinif ? `li.${sinif}` : 'li', {}, h('button', { onclick: f }, h('span', {}, ad), h('span.nokta'), h('small', {}, son)));
  const uniteSatiri = (u) => {
    const dersler = tumDersler().filter((d) => d.unite === u), adet = dersler.filter((d) => biten(d.id)).length;
    const liste = h('ol', {}, dersler.map((d) => satir(d.ad, biten(d.id) ? 'tamam' : `${d.icerik.sure} dk`, () => git(dersAdresi(d)), d.id === ders?.id ? 'siradaki' : '')));
    const acik = ders ? ders.unite === u : false;
    liste.hidden = !acik;
    const dugme = h('button', { 'aria-expanded': String(acik), onclick: () => { liste.hidden = !liste.hidden; dugme.setAttribute('aria-expanded', String(!liste.hidden)); } },
      h('span.no', {}, String(u.no)), h('span', {}, u.ad), h('span.nokta'), h('small', {}, adet === dersler.length ? 'tamam' : adet ? `${adet} / ${dersler.length}` : `${dersler.length} ders`));
    return h('li.unite', {}, dugme, liste);
  };
  const icindekiler = h('nav.icindekiler', { 'aria-label': 'Dersler' },
    h('ol', {}, uniteListesi().map(uniteSatiri)),
    h('h2', {}, 'Serbest çalışma'),
    h('ol.unite', {},
      kartlarVar() && satir('Nota kartları', 'öğrendiğin notalar', () => git('kartlar')),
      biten('3.10') && satir('İlk kez gördüğün parça', `${okumaSeviyesi()}. seviye`, () => git('ilkbakis')),
      satir('Parçalar', 'hepsi', () => git('parcalar'))));

  sahne.replaceChildren(h('div.ana', {},
    h('section.bugun', {},
      h('span.anahtar', { 'aria-hidden': 'true' }, '\uE050'),
      h('div.ust', {}, h('p', {}, ders ? 'Bugünkü ders' : ''), h('button', { onclick: () => git('ayarlar') }, profil().ad)),
      h('h1', {}, ders ? ders.ad : 'Bütün dersler bitti'),
      h('p', {}, ders ? `${ders.unite.no}. ünite, ${ders.no}. ders. Yaklaşık ${ders.icerik.sure} dakika.` : 'Artık her gün bir yeni sayfa oku.'),
      baglanti,
      h('div.basla', {},
        h('button.dugme', { onclick: () => git(ders ? dersAdresi(ders) : 'ilkbakis') }, 'Başla'),
        isinmaVar() ? h('button.yazi-dugme', { onclick: () => git('isin') }, 'Önce ısın') : null,
        ders && h('p', {}, 'ya da klavyede kırmızı', h('br'), 'işaretli tuşa bas'))),
    icindekiler));
  const oncelik = icindekiler.querySelector('.siradaki');
  if (oncelik) { const ust = oncelik.closest('.unite'); icindekiler.scrollTop = Math.max(0, Math.min(ust.offsetTop - 24, oncelik.offsetTop - 200) - icindekiler.offsetTop); if (oncelik.offsetTop - ust.offsetTop < 300) icindekiler.scrollTop = ust.offsetTop - icindekiler.offsetTop - 34; }

  if (ders) klavye.isaretle([BASLA_TUSU]);
  let basildi = false;
  const birak = [dinle('durum', durumYaz), dinle('bas', (n) => { basildi = n === BASLA_TUSU; }), dinle('birak', (n) => { if (ders && basildi && n === BASLA_TUSU) git(dersAdresi(ders)); })];
  return () => birak.forEach((f) => f());
}
