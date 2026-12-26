// Piyanoyu bağlama: girişi bul, kabloyu tak, canlı dene.
import { h, kesme } from './yap.js';
import { ad } from './notalar.js';
import { baglan, dinle, durum } from './midi.js';
import { calDinlet } from './ses.js';
import { ayarla } from './ilerleme.js';

const B_GIRIS = 'M-23 23V-13L-13 -23H13L23 -13V23Z';       // üst köşeleri kesik kare
const yuvarlak = (x, r) => `<circle cx="${x}" cy="0" r="${r + 7}" class="govde-cizgi"/><circle cx="${x}" cy="0" r="${r}" class="delik"/>`;
const yazi = (x, s, sinif = '') => `<text x="${x}" y="66" class="${sinif}">${s}</text>`;
const ARKA = `<svg viewBox="0 0 1000 190" preserveAspectRatio="xMinYMid" role="img" aria-label="Piyanonun arkasındaki beş giriş; kare olan USB TO HOST">
  <rect width="1000" height="190" class="kasa"/>
  <g transform="translate(0 78)">
    ${yuvarlak(120, 14)}${yazi(120, 'SUSTAIN')}
    ${yuvarlak(300, 14)}${yazi(300, 'PHONES/OUTPUT')}
    ${yuvarlak(480, 8)}${yazi(480, 'AUX IN')}
    <g transform="translate(680 0)"><rect x="-49" y="-49" width="98" height="98" class="bak"/><path d="${B_GIRIS}" class="kare"/><rect x="-10" y="-6" width="20" height="16" class="dil"/></g>
    ${yazi(680, 'USB TO HOST', 'burasi').replace('y="66"', 'y="80"')}
    ${yuvarlak(880, 11)}<circle cx="880" cy="0" r="3" class="dil"/>${yazi(880, 'DC IN')}
  </g></svg>`;
const KABLO = `<svg viewBox="0 0 1000 230" role="img" aria-label="Bir ucu tablete giren ince oval USB-C, öbür ucu piyanoya giren kare USB-B kablo">
  <path d="M250 95C420 95 380 185 520 185S640 95 760 95" class="tel"/>
  <rect x="150" y="68" width="100" height="54" rx="9" class="fis"/><rect x="104" y="81" width="46" height="28" rx="8" class="metal"/>
  <rect x="760" y="50" width="104" height="90" rx="7" class="fis"/><path d="M864 64h62v62h-62z" class="metal"/>
  <g transform="translate(40 95)"><rect x="-22" y="-10" width="44" height="20" rx="10" class="uc"/><path d="M-11 0h22" class="uc"/></g>
  <g transform="translate(970 95)"><path d="${B_GIRIS}" class="uc"/><rect x="-9" y="-6" width="18" height="15" class="uc"/></g>
  <text x="177" y="172">Tablete</text><text x="177" y="203" class="ince">USB-C</text>
  <text x="845" y="190">Piyanoya</text><text x="845" y="221" class="ince">USB-B, kare uç</text></svg>`;

export function baglantiEkrani(sahne, klavye) {
  const eve = () => { location.hash = ''; };
  const govde = h('div.govde.baglama'), alt = h('footer');
  sahne.replaceChildren(h('section.ders', {}, h('header', {}, h('button', { onclick: eve }, 'Derslere dön')), govde, alt));
  let temizle = [];
  const dugme = (y, f) => h('button.dugme', { onclick: f }, y), ikinci = (y, f) => h('button.yazi-dugme', { onclick: f }, y);
  const sayfa = (baslik, metin, svg, ...dugmeler) => {
    temizle.forEach((f) => f()); temizle = [];
    const resim = h('div.cizim'); resim.innerHTML = svg;       // yalnızca yukarıdaki sabit çizimler
    govde.replaceChildren(h('h1', {}, baslik), h('p', {}, metin), resim);
    alt.replaceChildren(h('p.soz'), ...dugmeler);
  };
  const giris = () => sayfa('Piyanonun arkasında kare girişi bul',
    'Bilgisayardaki yassı USB’ye benzemez. Neredeyse kare, üst köşeleri kesik. Üstünde ya da altında USB TO HOST yazar.',
    ARKA, dugme('Buldum', kablo));
  const kablo = () => sayfa('Kare ucu piyanoya, ince ucu tablete tak',
    'Kablonun adı: USB-C – USB-B, çoğu yerde “Type-C yazıcı kablosu” diye satılır. Önce piyanoyu kapat, kabloyu tak, sonra aç.',
    KABLO, ikinci('Geri', giris), dugme('Taktım, dene', dene));

  function dene() {
    temizle.forEach((f) => f()); temizle = [];
    const satir = (y) => { const s = h('span.sonuc'); const e = h('li', {}, h('span', {}, y), s); return { tamam: (t) => { e.className = 'oldu'; s.textContent = kesme(t); }, olmadi: (t) => { e.className = ''; s.textContent = kesme(t); }, e }; };
    const gorunme = satir('Piyano görünüyor'), tus = satir('Bir tuşa bas'), guc = satir('Bir hafif, bir sert bas'), uc = satir('Üç tuşa birlikte bas'), ses = satir('Piyano kendi çalsın');
    govde.replaceChildren(h('h1', {}, 'Şimdi deneyelim'), h('ol.kontrol', {}, [gorunme, tus, guc, uc, ses].map((s) => s.e)));
    let enAz = 128, enCok = 0; const tutulan = new Set();
    const durumYaz = (d) => {
      if (d.hal === 'bagli') gorunme.tamam(d.ad);
      else gorunme.olmadi({ desteksiz: 'Bu tarayıcı piyano okuyamıyor, Chrome ile aç', izinsiz: 'İzin bekleniyor', reddedildi: 'Tarayıcı MIDI izni vermedi', yok: 'Kabloyu ve piyanonun açık olduğunu kontrol et' }[d.hal]);
    };
    temizle.push(dinle('durum', durumYaz),
      dinle('birak', (n) => tutulan.delete(n)),
      dinle('bas', (n, siddet, kaynak) => {
        if (!kaynak.startsWith('piyano')) return;              // ekrandaki tuş bağlantıyı kanıtlamaz
        tutulan.add(n); tus.tamam(ad(n));
        enAz = Math.min(enAz, siddet); enCok = Math.max(enCok, siddet);
        if (enCok - enAz >= 25) guc.tamam(`${enAz} ile ${enCok} arası`); else guc.olmadi(`Şimdilik ${siddet}`);
        if (tutulan.size >= 3) uc.tamam([...tutulan].sort((a, b) => a - b).map(ad).join(', '));
      }));
    const cal = () => {
      ayarla({ ses: 'piyano' });
      if (durum().hal !== 'bagli') { ses.olmadi('Önce piyano görünmeli'); return; }
      ses.olmadi('Üç nota geliyor…');
      const dur = calDinlet([[60, 1], [64, 1], [67, 2]], { notada: (n) => klavye.isaretle(n == null ? [] : [n]), bitince: () => {
        ses.olmadi('Piyanodan duydun mu?');
        alt.replaceChildren(h('p.soz'), ikinci('Duymadım', () => { ayarla({ ses: 'tablet' }); ses.olmadi('Sorun değil, örnekleri tablet çalacak'); son(); }), dugme('Duydum', () => { ayarla({ ses: 'piyano' }); ses.tamam('Duyuldu'); son(); }));
      } });
      temizle.push(dur);
    };
    const son = () => alt.replaceChildren(h('p.soz'), ikinci('Yeniden çal', cal), dugme('Derslere dön', eve));
    alt.replaceChildren(h('p.soz'), ikinci('Kabloyu göster', kablo), dugme('Üç nota çal', cal));
    durumYaz(durum()); baglan();
  }
  durum().hal === 'bagli' ? dene() : giris();
  return () => temizle.forEach((f) => f());
}
