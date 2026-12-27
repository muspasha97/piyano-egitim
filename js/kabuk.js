// Çalmadığın zaman gördüğün her sayfa: solda menü, altta kaldığın şarkı, ortada sayfa.
import { h, kesme } from './yap.js';
import { kapak } from './kapak.js';
import { biten, kisi, profil } from './ilerleme.js';
import { dinle, durum } from './midi.js';
import { midi } from './notalar.js';
import { dersAdresi, siradaki, tumDersler } from './mufredat.js';
import { isinmaVar } from './serbest.js';
import { calinma, etiketSayilari, listeBul, listeDegistir, listeEkle, listeSarkilari, listeSil, listeler, sarkilar, siraKur, sonCalinanlar, suz } from './kutuphane.js';
import { SEVIYE } from './sarki.js';
import { BOLUMLER, KAGITLAR, RENKLER, bolumSirasi, gorunum, gorunumYaz } from './gorunum.js';
import { bildirim, cip, git, kapakKutu, pencere, satir, simge, simgeDugme } from './arayuz.js';
import { geriYeri } from './calar.js';

const yaziDugme = (y, f) => h('button.yazi-dugme', { onclick: f }, y);
const buyuk = (y, f, ad) => h('button.dugme.simgeli', { onclick: f }, ad ? simge(ad) : null, y);
// Hangi listeden açtıysan sıradaki şarkı oradan gelir.
function ac(liste, ad, secim) { if (!liste.length) return; geriYeri(location.hash.slice(1)); git(`cal-${siraKur(liste, ad, secim)}`); }
const calDugmeler = (al, ad) => [buyuk('Sırayla çal', () => ac(al(), ad), 'cal'), yaziDugme('Karışık çal', () => ac(al(), ad, { karisik: true }))];
export const bugun = () => { const t = new Date(); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };

export function kabuk(sahne, sayfa) {
  const yer = location.hash.slice(1), ic = h('div.sayfa-ic'), menu = h('nav.menu', { 'aria-label': 'Menü' }), alt = h('div.kaldigin');
  const oge = (yazi, a, sinif = '') => h(`button${sinif ? '.' + sinif : ''}`, { ...(yer === a && { 'aria-current': 'page' }), onclick: () => git(a) }, yazi);
  function menuYaz() {
    menu.replaceChildren(h('button.kisi-adi', { onclick: () => git('hesap'), 'aria-label': `${profil().ad}, hesap değiştir` }, profil().ad),
      h('div', {}, oge('Ana sayfa', ''), oge('Dersler', 'dersler'), oge('Kütüphane', 'kutuphane')),
      h('div.listelerim', {}, h('div.baslik', {}, h('h2', {}, 'Listeler'), simgeDugme('arti', 'Yeni liste', yeniListe, { dolu: false })), oge('Beğendiklerin', 'liste-begeni'), ...listeler().map((l) => oge(l.ad, `liste-${l.id}`))),
      h('div', {}, oge('Şarkı ekle', 'ekle'), oge('Ortak kitaplık', 'ortak'), oge('Görünüm', 'gorunum'), oge('Ayarlar', 'ayarlar')));
    const son = sonCalinanlar()[0], c = son && calinma(son.id); alt.hidden = !son; if (!son) return;
    alt.replaceChildren(kapak(son), h('div.ad', {}, h('strong', {}, son.ad), h('small', {}, c.olcu ? `${c.olcu + 1}. ölçüde kaldın` : son.besteci || SEVIYE[son.seviye])), h('button.cal', { 'aria-label': kesme(`${son.ad}, devam et`), onclick: () => { geriYeri(yer); git(`cal-${son.id}`); } }, simge('cal')));
  }
  sahne.replaceChildren(h('div.kabuk', {}, menu, ic, alt)); menuYaz();
  const s = sayfa(ic) ?? {}, yenile = () => { menuYaz(); s.yenile?.(); };
  addEventListener('kutuphane', yenile);
  return () => { removeEventListener('kutuphane', yenile); (typeof s === 'function' ? s : s.kapat)?.(); };
}
function yeniListe() {
  const ad = h('input.kutu', { maxlength: 40, placeholder: 'Listenin adı', 'aria-label': 'Listenin adı', autocomplete: 'off' });
  const p = pencere('Yeni liste', h('form.sira', { onsubmit: (e) => { e.preventDefault(); if (!ad.value.trim()) return; p.close(); git(`liste-${listeEkle(ad.value).id}`); } }, ad, h('button.dugme', { type: 'submit' }, 'Oluştur')));
  ad.focus();
}

// Ana sayfa
const seviyem = () => { const n = tumDersler().filter((d) => biten(d.id)).at(-1)?.unite.no ?? 1; return n < 7 ? 0 : n < 10 ? 1 : 2; };
export function anaSayfa(ic) {
  const ders = siradaki(), raflar = h('div.raflar'), baglanti = h('p.baglanti', { 'aria-live': 'polite' });
  const dk = Math.floor((kisi().sure[bugun()] ?? 0) / 60), hedef = gorunum().hedef;
  const raf = (ad, icerik, tumu) => h('section.raf', {}, h('header', {}, h('h2', {}, ad), tumu ? yaziDugme('Tümü', tumu) : null), icerik);
  const kapaklar = (l, ad) => h('ul.kapaklar', {}, l.slice(0, 12).map((s, i) => kapakKutu(s, () => ac(l, ad, { bas: i }))));
  const BOLUM = {
    devam: () => { const l = sonCalinanlar(); return l.length ? raf('Kaldığın yerden', kapaklar(l, 'Kaldığın yerden')) : null; },
    seviye: () => { const l = sarkilar().filter((s) => s.seviye === seviyem()).sort((a, b) => (calinma(a.id)?.kac ?? 0) - (calinma(b.id)?.kac ?? 0)); return l.length ? raf('Seviyene uygun', kapaklar(l, 'Seviyene uygun'), () => { suzgec = { ...BOS, seviye: seviyem() }; git('kutuphane'); }) : null; },
    benim: () => { const l = suz({ sirala: 'yeni' }).filter((s) => !s.hazir); return l.length ? raf('Son eklenenler', kapaklar(l, 'Son eklenenler')) : raf('Son eklenenler', h('p.bos', {}, 'Eklediğin şarkılar burada durur. ', yaziDugme('Şarkı ekle', () => git('ekle')))); },
    begeni: () => { const l = listeSarkilari(listeBul('begeni')); return l.length ? raf('Beğendiklerin', kapaklar(l, 'Beğendiklerin'), () => git('liste-begeni')) : null; },
    listeler: () => (listeler().length ? raf('Listelerin', h('ul.kapaklar', {}, listeler().map((l) => h('li', {}, h('button.kutucuk', { onclick: () => git(`liste-${l.id}`) }, mozaik(listeSarkilari(l)), h('strong', {}, l.ad), h('small', {}, `${l.sarkilar.length} şarkı`)))))) : null),
    etiketler: () => raf('Etiketler', h('div.cipler', {}, etiketSayilari().slice(0, 18).map(([e, n]) => h('button.cip', { onclick: () => { suzgec = { ...BOS, etiketler: [e] }; git('kutuphane'); } }, e, h('small', {}, String(n))))))
  };
  const karma = (k) => { const l = suzSec(k); return l.length ? raf(k.ad, kapaklar(l, k.ad), () => { suzgec = { ...BOS, ...k }; git('kutuphane'); }) : null; };
  const yenile = () => raflar.replaceChildren(...bolumSirasi().filter((b) => !gorunum().gizli.includes(b)).map((b) => (b.startsWith('s:') ? karma(gorunum().sabit.find((s) => s.ad === b.slice(2))) : BOLUM[b]())).filter(Boolean));
  const durumYaz = (d) => baglanti.replaceChildren(...(d.hal === 'bagli' ? [`${d.ad} bağlı.${ders && biten('1.3') ? ' Orta Do’ya basarak da başlayabilirsin.' : ''}`] : [d.hal === 'desteksiz' ? 'Bu tarayıcı piyanoyu okuyamıyor. Chrome ile aç.' : 'Piyano bağlı değil. ', ...(d.hal === 'desteksiz' ? [] : [h('button', { onclick: () => git('baglanti') }, 'Nasıl bağlanır?')])]));
  ic.replaceChildren(h('div.ev', {},
    h('section.bant', {}, h('span.anahtar', { 'aria-hidden': 'true' }, '\uE050'),
      h('p', {}, ders ? `Bugünkü ders, ${ders.unite.no}. ünite` : 'Dersler bitti'), h('h1', {}, ders ? ders.ad : 'Bugün yeni bir sayfa oku'),
      h('div.basla', {}, h('button.dugme', { onclick: () => git(ders ? dersAdresi(ders).slice(1) : 'ilkbakis') }, 'Başla'), isinmaVar() ? yaziDugme('Önce ısın', () => git('isin')) : null,
        h('p.sure', {}, dk >= hedef ? `Bugün ${dk} dakika çaldın, hedefin tamam.` : `Bugün ${dk} dakika çaldın. Hedefin ${hedef}.`)), baglanti),
    raflar, h('p.duzen', {}, yaziDugme('Bu sayfayı düzenle', () => git('gorunum')))));
  yenile(); durumYaz(durum());
  const DO = midi('Do4'); let basildi = false;
  const birak = [dinle('durum', durumYaz), dinle('bas', (n) => { basildi = n === DO; }), dinle('birak', (n) => { if (ders && biten('1.3') && basildi && n === DO) location.hash = dersAdresi(ders); })];
  return { yenile, kapat: () => birak.forEach((f) => f()) };
}
function mozaik(l) { const d = h('span.mozaik', {}, (l.length > 3 ? l.slice(0, 4) : l.slice(0, 1)).map((s) => kapak(s))); if (l.length > 3) d.classList.add('dortlu'); return d; }

// Kütüphane: ara, etikete göre süz, çal
const BOS = { ara: '', etiketler: [], seviye: null }; let suzgec = { ...BOS }, sirala = 'yeni';
const suzSec = (k) => suz({ ara: k.ara ?? '', etiketler: [...(k.seviye != null ? [SEVIYE[k.seviye]] : []), ...k.etiketler], sirala });
export function kutuphaneSayfasi(ic) {
  const liste = h('ul.sarkilar'), cipler = h('div.cipler'), baslik = h('p.ozet', { role: 'status' }), ust = h('div.eylemler');
  const ara = h('input.kutu.ara', { type: 'search', placeholder: 'Şarkı, besteci ya da etiket ara', 'aria-label': 'Ara', autocomplete: 'off' }); ara.value = suzgec.ara;
  ara.oninput = () => { suzgec = { ...suzgec, ara: ara.value }; yenile(); };
  const sec = h('select.kutu', { 'aria-label': 'Sırala', onchange: () => { sirala = sec.value; yenile(); } }, [['yeni', 'En yeni önce'], ['ad', 'Ada göre'], ['kolay', 'Kolaydan zora']].map(([v, y]) => h('option', { value: v, ...(v === sirala && { selected: '' }) }, y)));
  const ad = () => [suzgec.seviye != null && SEVIYE[suzgec.seviye], ...suzgec.etiketler].filter(Boolean).join(', ') || (suzgec.ara.trim() ? `“${suzgec.ara.trim()}”` : 'Kütüphane');
  function yenile() {
    const l = suzSec(suzgec), secili = suzgec.etiketler, dolu = secili.length || suzgec.seviye != null;
    const say = etiketSayilari(l).map(([e]) => e).filter((e) => !secili.includes(e));
    cipler.replaceChildren(...SEVIYE.map((s, i) => cip(s, suzgec.seviye === i, () => { suzgec = { ...suzgec, seviye: suzgec.seviye === i ? null : i }; yenile(); }, 'seviye')), h('span.ayrac'),
      ...secili.map((e) => cip(e, true, () => { suzgec = { ...suzgec, etiketler: secili.filter((x) => x !== e) }; yenile(); })), ...say.map((e) => cip(e, false, () => { suzgec = { ...suzgec, etiketler: [...secili, e] }; yenile(); })));
    ust.replaceChildren(...(l.length ? calDugmeler(() => suzSec(suzgec), ad()) : []), ...(dolu ? [yaziDugme('Ana sayfaya koy', () => sabitle(ad()))] : []));
    baslik.textContent = l.length ? `${l.length} şarkı` : 'Buna uyan şarkı yok. Bir etiketi kaldır ya da aramayı kısalt.';
    liste.replaceChildren(...l.map((s, i) => satir(s, () => ac(l, ad(), { bas: i }))));
  }
  function sabitle(onAd) {
    const k = h('input.kutu', { maxlength: 40, value: kesme(onAd), 'aria-label': 'Bölümün adı' }), etiket = [...suzgec.etiketler], seviye = suzgec.seviye;
    const p = pencere('Ana sayfaya koy', [h('p', {}, 'Bu etiketlerdeki şarkılar ana sayfada ayrı bir sıra olur. Yeni eklenenler de kendiliğinden girer.'), h('form.sira', { onsubmit: (e) => { e.preventDefault(); const a = k.value.trim(); if (!a) return; gorunumYaz({ sabit: [...gorunum().sabit.filter((x) => x.ad !== a), { ad: a, etiketler: etiket, seviye }], bolumler: [`s:${a}`, ...bolumSirasi().filter((b) => b !== `s:${a}`)] }); p.close(); bildirim('Ana sayfanın en üstüne kondu.'); } }, k, h('button.dugme', { type: 'submit' }, 'Koy'))]);
  }
  ic.replaceChildren(h('div.duz', {}, h('header.ustluk', {}, h('h1', {}, 'Kütüphane'), h('button.dugme', { onclick: () => git('ekle') }, 'Şarkı ekle')), h('div.arama', {}, ara, sec), cipler, h('div.serit', {}, ust, baslik), liste));
  yenile(); return { yenile };
}

export const listeSayfasi = (id) => (ic) => {
  let duzen = false; const sabit = id === 'begeni';
  function yenile() {
    const l = listeBul(id); if (!l) { ic.replaceChildren(h('div.duz', {}, h('h1', {}, 'Bu liste silinmiş'))); return; }
    const s = listeSarkilari(l), oynat = (i, k) => { const x = [...s.map((y) => y.id)]; [x[i], x[i + k]] = [x[i + k], x[i]]; listeDegistir(id, { sarkilar: x }); };
    let emin = false; const sil = yaziDugme('Listeyi sil', () => { if (!emin) { emin = true; sil.textContent = 'Eminim, sil'; return; } listeSil(id); git('kutuphane'); });
    const ad = h('input.kutu.baslik-kutu', { value: l.ad, maxlength: 40, 'aria-label': 'Listenin adı', onchange: () => ad.value.trim() && listeDegistir(id, { ad: ad.value.trim() }) });
    ic.replaceChildren(h('div.duz', {}, h('header.liste-ust', {}, mozaik(s), h('div', {}, h('p', {}, 'Liste'), duzen ? ad : h('h1', {}, l.ad), h('p.ozet', {}, `${s.length} şarkı`))),
      h('div.serit', {}, h('div.eylemler', {}, ...(s.length ? calDugmeler(() => s, l.ad) : []), sabit ? null : yaziDugme(duzen ? 'Bitti' : 'Düzenle', () => { duzen = !duzen; yenile(); }), duzen ? sil : null)),
      s.length ? h('ul.sarkilar', {}, s.map((x, i) => satir(x, () => ac(s, l.ad, { bas: i }), duzen ? h('span.tasi', {}, i ? simgeDugme('yukari', 'Yukarı al', () => oynat(i, -1), { dolu: false }) : null, i < s.length - 1 ? simgeDugme('asagi', 'Aşağı al', () => oynat(i, 1), { dolu: false }) : null, simgeDugme('kapat', 'Listeden çıkar', () => listeDegistir(id, { sarkilar: l.sarkilar.filter((y) => y !== x.id) }), { dolu: false })) : null)))
        : h('p.bos', {}, sabit ? 'Kalbine dokunduğun şarkılar burada toplanır.' : 'Liste boş. Kütüphanede şarkının yanındaki artıya basıp ekle.', ' ', yaziDugme('Kütüphaneye git', () => git('kutuphane')))));
  }
  yenile(); return { yenile };
};

// Görünüm: herkes kendi hesabında kendi düzenini kurar
export function gorunumSayfasi(ic) {
  const g = () => gorunum(), secim = (k, l) => { const d = l.map(([v, y]) => h('button', { 'aria-pressed': String(g()[k] === v), onclick: () => { gorunumYaz({ [k]: v }); d.forEach((b, i) => b.setAttribute('aria-pressed', String(l[i][0] === v))); } }, y)); return h('div.secim', { role: 'group' }, d); };
  const sira = (ad, aciklama, ...sag) => h('li', {}, h('div', {}, h('strong', {}, ad), aciklama ? h('p', {}, aciklama) : null), h('div.sag', {}, ...sag));
  const renkler = h('div.renkler', {}, RENKLER.map(([k, ad, r]) => { const b = h('button', { 'aria-label': ad, title: ad, 'aria-pressed': String(g().renk === k), onclick: () => { gorunumYaz({ renk: k }); [...renkler.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); } }); b.style.background = r; return b; }));
  const bolumler = h('ul.bolumler');
  function bolumYaz() {
    const l = bolumSirasi(), tasi = (i, k) => { const y = [...l]; [y[i], y[i + k]] = [y[i + k], y[i]]; gorunumYaz({ bolumler: y }); bolumYaz(); };
    bolumler.replaceChildren(...l.map((b, i) => { const ozel = b.startsWith('s:'), gizli = g().gizli.includes(b), ad = ozel ? b.slice(2) : BOLUMLER[b];
      return h(gizli ? 'li.gizlendi' : 'li', {}, h('strong', {}, ad), h('div.sag', {}, ozel ? yaziDugme('Kaldır', () => { gorunumYaz({ sabit: g().sabit.filter((s) => s.ad !== ad), bolumler: l.filter((x) => x !== b), gizli: g().gizli.filter((x) => x !== b) }); bolumYaz(); }) : yaziDugme(gizli ? 'Göster' : 'Gizle', () => { gorunumYaz({ gizli: gizli ? g().gizli.filter((x) => x !== b) : [...g().gizli, b] }); bolumYaz(); }),
        i ? simgeDugme('yukari', `${ad}, yukarı al`, () => tasi(i, -1), { dolu: false }) : h('span.yer'), i < l.length - 1 ? simgeDugme('asagi', `${ad}, aşağı al`, () => tasi(i, 1), { dolu: false }) : h('span.yer'))); }));
  }
  bolumYaz();
  ic.replaceChildren(h('div.duz.ayarlar', {}, h('h1', {}, 'Görünüm'), h('p.ozet', {}, `Buradaki seçimler yalnızca ${profil().ad} hesabını etkiler.`),
    h('ul', {}, sira('Renk', '', renkler), sira('Kâğıt', 'Akşam çalışırken Gece gözü yormaz.', secim('kagit', KAGITLAR)), sira('Nota adları', 'Şarkı çalarken geçerli. Dersler Do Re Mi ile anlatır.', secim('notaAdi', [['do', 'Do Re Mi'], ['harf', 'C D E']])),
      sira('Tuşların üstünde ad', 'Şarkı çalarken. Azaldıkça okuman hızlanır.', secim('tusAdi', [['yok', 'Yok'], ['do', 'Yalnızca Do'], ['hepsi', 'Hepsi']])), sira('Nota büyüklüğü', 'İki elli şarkılar ekrana sığdığı kadar büyür.', secim('boy', [[0.85, 'Küçük'], [1, 'Orta'], [1.2, 'Büyük']])),
      sira('Şarkılar nasıl açılsın', '', secim('sarki', [['nota', 'Nota kâğıdı'], ['akan', 'Akan notalar']])), sira('Ekrandaki klavye', 'Gizlersen nota kâğıdına daha çok yer kalır.', secim('klavye', [[true, 'Görünsün'], [false, 'Gizli']])),
      sira('Öbür eli program çalsın', 'Metronomla tek el çalışırken.', secim('eslik', [[true, 'Çalsın'], [false, 'Sussun']])), sira('Günlük hedef', '', secim('hedef', [[10, '10 dk'], [20, '20 dk'], [30, '30 dk'], [45, '45 dk']]))),
    h('h2', {}, 'Ana sayfadaki sıralar'), h('p.ozet', {}, 'Kütüphanede etiket seçip “Ana sayfaya koy” dersen buraya kendi sıranı eklersin.'), bolumler));
}
