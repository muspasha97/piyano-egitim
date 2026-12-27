// Şarkı ekleme: MusicXML, sıkıştırılmış MusicXML (.mxl) ve MIDI dosyaları; linkle gelen şarkılar; ortak kitaplık.
import { h } from './yap.js';
import { kapak } from './kapak.js';
import { midiOku } from './midi-oku.js';
import { musicxmlOku, mxlAc, xmlCoz } from './musicxml-oku.js';
import { izOner, midiKaynagi, notayaCevir } from './notaya-cevir.js';
import { ayniVar, sarkiKaydet } from './kutuphane.js';
import { SEVIYE, sarkiTemizle, seviyeBul } from './sarki.js';
import { gruplar, parcaCoz } from './muzik.js';
import { notaCiz } from './dizek.js';
import { calGruplar } from './ses.js';
import { gonderLink, linkYap, paketAc } from './paylas.js';
import { ayril, davet, esitle, katil, ortakHal } from './ortak.js';
import { bildirim, etiketSecici, git } from './arayuz.js';

const yaziDugme = (y, f) => h('button.yazi-dugme', { onclick: f }, y), dugme = (y, f) => h('button.dugme', { onclick: f }, y);
const dosyaAdi = (a) => a.replace(/\.[a-z0-9]{2,8}$/i, '').replace(/[_]+/g, ' ').replace(/\s+/g, ' ').trim();

// Türü uzantıdan değil içerikten anlar.
export async function dosyaOku(bayt, ad) {
  const bas = String.fromCharCode(...bayt.subarray(0, 4));
  if (bas === 'MThd' || bas === 'RIFF') return { besteci: '', ...midiKaynagi(midiOku(bayt.buffer.slice(bayt.byteOffset, bayt.byteOffset + bayt.byteLength))), ad: dosyaAdi(ad) };
  if (bas === '%PDF') throw new Error('PDF okunamıyor. Aynı parçanın MusicXML ya da MIDI dosyasını bul.');
  if (/^(\x89PNG|\xff\xd8\xff|ID3|\xff\xfb)/.test(bas)) throw new Error('Fotoğraf ve ses dosyası okunamıyor. MusicXML ya da MIDI dosyası gerekir.');
  const yazi = bas.startsWith('PK') ? await mxlAc(bayt) : new TextDecoder(bayt[0] === 0xff && bayt[1] === 0xfe ? 'utf-16le' : bayt[0] === 0xfe && bayt[1] === 0xff ? 'utf-16be' : 'utf-8').decode(bayt);
  if (!/^\uFEFF?\s*</.test(yazi)) throw new Error('Bu bir nota dosyası değil. .musicxml, .mxl ya da .mid dosyası seç.');
  const k = musicxmlOku(xmlCoz(yazi)); return { ...k, ad: k.ad || dosyaAdi(ad) };
}
const ilkOlculer = (p, n) => ({ ...p, ...Object.fromEntries(['sag', 'sol'].filter((e) => p[e]).map((e) => [e, p[e].split(' | ').slice(0, n).join(' | ')])) });

function onizle(kap, durumlar) {
  let dur = null, tur = 0; const nota = h('div.dizek.on-nota'), d = yaziDugme('Dinle', () => (dur ? kes() : cal())); let parca = null;
  const kes = () => { dur?.(); dur = null; d.textContent = 'Dinle'; };
  const cal = () => { const m = parcaCoz(parca); d.textContent = 'Durdur'; dur = calGruplar(gruplar(m, { son: Math.min(m.olcuSayisi - 1, 15) }), { vurusMs: 60000 / m.hiz, bitince: kes }); };
  kap.append(nota, h('div.eylemler', {}, d, durumlar));
  return { kes, async goster(p) { kes(); parca = p; const benim = ++tur; nota.replaceChildren(); await new Promise((t) => requestAnimationFrame(t)); if (benim !== tur) return; await notaCiz(nota, parcaCoz(ilkOlculer(p, 6)), { buyukluk: 0.8 }); } };
}

export function eklemeSayfasi(ic) {
  let kuyruk = [], toplam = 0, etiketler = [], kes = () => {}, canli = true;
  const hata = h('p.uyari-satir', { role: 'alert' }); hata.hidden = true;
  const hataYaz = (y) => { hata.hidden = !y; hata.textContent = y ?? ''; };
  const kutu = h('input.gizli', { type: 'file', multiple: '', id: 'dosya' }); kutu.onchange = () => { basla([...kutu.files]); kutu.value = ''; };
  const birakma = h('label.birak', { for: 'dosya' }, h('strong', {}, 'Dosya seç'), h('span', {}, 'ya da dosyayı buraya sürükle. Birden çok seçebilirsin.'));
  birakma.ondragover = (e) => { e.preventDefault(); birakma.classList.add('ustunde'); }; birakma.ondragleave = () => birakma.classList.remove('ustunde'); birakma.ondrop = (e) => { e.preventDefault(); birakma.classList.remove('ustunde'); basla([...e.dataTransfer.files]); };
  function giris() {
    ic.replaceChildren(h('div.duz', {}, h('h1', {}, 'Şarkı ekle'), hata, kutu, birakma,
      h('dl.turler', {}, h('dt', {}, 'MusicXML'), h('dd', {}, 'En temizi. Uzantısı .mxl, .musicxml ya da .xml. MuseScore programı her notayı bu türde kaydeder.'), h('dt', {}, 'MIDI'), h('dd', {}, 'Uzantısı .mid. Bulması kolaydır; nota yazısını program çıkarır, ara sıra karışık durabilir.')),
      h('p.ozet', {}, ortakHal().tur === 'kapali' ? 'Şarkı bu cihazdaki bütün hesaplarda görünür. Arkadaşının cihazında da görünsün istersen ' : 'Şarkı ortak kitaplığa da gider, arkadaşın kendi cihazında görür. ', ortakHal().tur === 'kapali' ? h('button.baglik', { onclick: () => git('ortak') }, 'ortak kitaplığı aç') : null)));
  }
  async function basla(dosyalar) { if (!dosyalar.length) return; kuyruk = dosyalar; toplam = dosyalar.length; hataYaz(null); siradakiDosya(); }
  async function siradakiDosya() {
    kes(); if (!canli) return; const d = kuyruk.shift(); if (!d) { giris(); return; }
    try { if (d.size > 12e6) throw new Error('Dosya çok büyük.'); const k = await dosyaOku(new Uint8Array(await d.arrayBuffer()), d.name); if (canli) form(k); }
    catch (e) { hataYaz(`${d.name}: ${e.message}`); siradakiDosya(); }
  }
  function form(k) {
    let secim = izOner(k.izler), sonuc = null;
    const ad = h('input.kutu', { value: k.ad, maxlength: 80, id: 'e-ad' }), besteci = h('input.kutu', { value: k.besteci, maxlength: 80, id: 'e-bes' }), et = etiketSecici(etiketler, (l) => { etiketler = l; });
    const uyari = h('ul.uyarilar'), kap = h('div.onizleme'), ozet = h('span.ozet'), on = onizle(kap, ozet); kes = on.kes;
    const ekle = dugme('Kütüphaneye ekle', async () => {
      if (!sonuc) return; ekle.disabled = true;
      try { etiketler = et.deger(); const s = await sarkiKaydet({ ad: ad.value, besteci: besteci.value, etiketler, parca: sonuc }); hataYaz(null); bildirim(`${s.ad} eklendi.`); if (kuyruk.length) siradakiDosya(); else if (toplam > 1) git('kutuphane'); else git(`cal-${s.id}`); } catch (e) { ekle.disabled = false; hataYaz(e.message); }
    });
    const EL = [['sag', 'Sağ el'], ['sol', 'Sol el'], ['ayir', 'İki ele böl'], ['yok', 'Alma']];
    const izler = k.izler.length < 2 ? null : h('div.alan', {}, 'Hangi bölüm hangi el?', h('ul.izler', {}, k.izler.map((z, i) => h('li', {}, h('span', {}, z.ad || `Bölüm ${i + 1}`, h('small', {}, `${z.notalar.length} nota`)), h('select.kutu', { 'aria-label': `${z.ad || `Bölüm ${i + 1}`} hangi el`, onchange: (e) => { secim[i] = e.target.value; cevir(); } }, EL.map(([v, y]) => h('option', { value: v, ...(secim[i] === v && { selected: '' }) }, y)))))));
    function cevir() {
      try { const r = notayaCevir(k, secim), t = sarkiTemizle({ ad: 'x', parca: r.parca }); sonuc = t.parca; const m = parcaCoz(sonuc), ay = ayniVar(sonuc); ozet.textContent = `${m.olcuSayisi} ölçü, ${sonuc.ton}, ${SEVIYE[seviyeBul(sonuc)].toLocaleLowerCase('tr')}`; uyari.replaceChildren(...[...r.uyari, ...(ay ? [`Aynı notalar kütüphanede var: ${ay.ad}.`] : [])].map((u) => h('li', {}, u))); on.goster(sonuc); }
      catch (e) { sonuc = null; uyari.replaceChildren(h('li', {}, e.message)); } ekle.disabled = !sonuc;
    }
    ic.replaceChildren(h('div.duz', {}, h('header.ustluk', {}, h('h1', {}, toplam > 1 ? `Şarkı ekle, ${toplam - kuyruk.length} / ${toplam}` : 'Şarkı ekle'), h('div.eylemler', {}, yaziDugme(kuyruk.length ? 'Bunu atla' : 'Vazgeç', () => { hataYaz(null); siradakiDosya(); }), ekle)), hata,
      h('div.iki-sutun', {}, h('div', {}, h('label.alan', { for: 'e-ad' }, 'Ad', ad), h('label.alan', { for: 'e-bes' }, 'Besteci ya da söyleyen', besteci), h('div.alan', {}, 'Etiketler', et.e)), h('div', {}, kap, uyari, izler)))); cevir();
  }
  giris(); return () => { canli = false; kes(); };
}

// Linkle gelen şarkı: önce gösterir, istersen eklenir.
export const gelenSarki = (paket) => (ic) => {
  let on = null;
  (async () => {
    try {
      const s = sarkiTemizle({ ...(await paketAc(paket)), id: null, eklendi: null, ekleyen: null }), kap = h('div.onizleme'), ay = ayniVar(s.parca); on = onizle(kap, h('span.ozet', {}, [SEVIYE[seviyeBul(s.parca)], ...s.etiketler].join(', ')));
      ic.replaceChildren(h('div.duz', {}, h('header.liste-ust', {}, h('span.mozaik', {}, kapak(s)), h('div', {}, h('p', {}, 'Sana bir şarkı geldi'), h('h1', {}, s.ad), h('p.ozet', {}, s.besteci))),
        h('div.serit', {}, h('div.eylemler', {}, ay ? dugme('Zaten var, aç', () => git(`cal-${ay.id}`)) : dugme('Kütüphaneye ekle', async () => { try { git(`cal-${(await sarkiKaydet(s)).id}`); } catch (e) { bildirim(e.message); } }), yaziDugme('Vazgeç', () => git('')))), kap)); on.goster(s.parca);
    } catch { ic.replaceChildren(h('div.duz', {}, h('h1', {}, 'Bu link açılamadı'), h('p.ozet', {}, 'Link yarım kopyalanmış olabilir. Baştan sona kopyalayıp yeniden dene.'), yaziDugme('Ana sayfaya git', () => git('')))); }
  })();
  return () => on?.kes();
};

const HAL = { calisiyor: 'Eşitleniyor', hazir: 'Güncel' };
export const ortakSayfasi = (paket) => (ic) => {
  const saat = (t) => new Intl.DateTimeFormat('tr', { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'long' }).format(t);
  let cizilen = null; const durum = h('p.ortak-durum', { role: 'status' });
  async function gir(depo, anahtar, d, yer) { d.disabled = true; yer.hidden = true; try { await katil(depo, anahtar); if (paket) { history.replaceState(null, '', '#ortak'); paket = null; } ciz(); } catch (e) { yer.hidden = false; yer.textContent = e.message; d.disabled = false; } }
  function yenile() { const o = ortakHal(); if ((o.tur !== 'kapali') !== (cizilen === 'acik') && !paket) { ciz(); return; } durum.textContent = o.tur === 'hata' ? o.mesaj : `${HAL[o.tur] ?? ''}${o.tur === 'hazir' && o.son ? `, son bakış ${saat(o.son)}` : ''}.`; }
  async function davetli() {
    cizilen = 'davet'; let d; try { d = await paketAc(paket); if (typeof d.d !== 'string' || typeof d.a !== 'string') throw 0; } catch { ic.replaceChildren(h('div.duz', {}, h('h1', {}, 'Bu davet açılamadı'), h('p.ozet', {}, 'Link yarım kopyalanmış olabilir.'))); return; }
    const yer = h('p.uyari-satir', { role: 'alert' }); yer.hidden = true; const b = dugme('Katıl', () => gir(d.d, d.a, b, yer));
    ic.replaceChildren(h('div.duz', {}, h('h1', {}, 'Ortak kitaplığa davet'), h('p.anlat', {}, `“${d.d}” kitaplığına katılırsan oradaki şarkılar bu cihaza iner, senin eklediklerin de oraya gider. Yalnızca tanıdığın birinden geldiyse katıl.`), yer, h('div.eylemler', {}, b, yaziDugme('Vazgeç', () => git('')))));
  }
  function ciz() {
    const o = ortakHal(); if (paket) { davetli(); return; }
    if (o.tur === 'kapali') {
      cizilen = 'kapali'; const depo = h('input.kutu', { id: 'o-depo', placeholder: 'kullanici/piyano-kitaplik', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' }), an = h('input.kutu', { id: 'o-an', type: 'password', placeholder: 'github_pat_…', autocomplete: 'off' }), yer = h('p.uyari-satir', { role: 'alert' }); yer.hidden = true;
      const b = h('button.dugme', { type: 'submit' }, 'Aç');
      ic.replaceChildren(h('div.duz', {}, h('h1', {}, 'Ortak kitaplık'), h('p.anlat', {}, 'Birinizin eklediği şarkı öbürünün cihazında da görünür. Şarkılar GitHub’da, yalnızca sizin girebildiğiniz özel bir depoda durur. İlerlemeler ve beğeniler paylaşılmaz.'),
        h('div.iki-sutun', {}, h('div', {}, h('h2', {}, 'Davet aldıysan'), h('p.anlat', {}, 'Sana gelen linke bu cihazda dokun, gerisi kendiliğinden olur.')),
          h('div', {}, h('h2', {}, 'Kitaplığı sen açıyorsan'), h('ol.adimlar', {}, h('li', {}, 'GitHub’da özel (private) bir depo aç.'), h('li', {}, h('a', { href: 'https://github.com/settings/personal-access-tokens/new?name=Piyano%20kitaplik&description=Piyano%20ortak%20kitaplik&expires_in=366&contents=write', target: '_blank', rel: 'noopener' }, 'Anahtar oluştur'), '. “Only select repositories” ile yalnızca o depoyu seç, Contents izni “Read and write” olsun.'), h('li', {}, 'Depo adını ve anahtarı buraya yapıştır.')),
            h('form', { onsubmit: (e) => { e.preventDefault(); gir(depo.value, an.value, b, yer); } }, h('label.alan', { for: 'o-depo' }, 'Depo', depo), h('label.alan', { for: 'o-an' }, 'Anahtar', an), yer, b)))));
      return;
    }
    cizilen = 'acik'; let emin = false; const cik = yaziDugme('Kitaplıktan ayrıl', () => { if (!emin) { emin = true; cik.textContent = 'Eminim, ayrıl'; return; } ayril(); ciz(); });
    ic.replaceChildren(h('div.duz', {}, h('h1', {}, 'Ortak kitaplık'), h('p.anlat', {}, `“${o.depo}” açık. Eklediğin, düzenlediğin ve sildiğin şarkılar öbür cihazlara da yansır.`), durum,
      h('div.eylemler', {}, dugme('Arkadaşını davet et', async () => { try { if (await gonderLink('Piyano kitaplığı', await linkYap('ortak', davet())) === 'kopyalandi') bildirim('Davet linki kopyalandı. Arkadaşına yapıştır.'); } catch { bildirim('Link gönderilemedi.'); } }), yaziDugme('Şimdi eşitle', () => esitle()), cik),
      h('p.ozet', {}, 'Davet linki kitaplığın anahtarını taşır: linki alan herkes şarkıları görür, ekler ve siler. Yalnızca arkadaşına gönder. Ayrılınca şarkılar bu cihazda kalır.'))); yenile();
  }
  ciz(); addEventListener('ortak', yenile); return () => removeEventListener('ortak', yenile);
};
