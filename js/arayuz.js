// Kütüphane ekranlarının ortak parçaları: simgeler, etiketler, pencere, şarkı satırı.
import { h, kesme } from './yap.js';
import { kapak } from './kapak.js';
import { begen, begenildi, listeDegistir, listeEkle, listeler, sarkiBul, sarkiDuzenle, sarkiSil, etiketSayilari } from './kutuphane.js';
import { ONERILEN, SEVIYE } from './sarki.js';
import { KAPAK_RENK, kapakRengi } from './kapak.js';
import { gonderLink, linkYap } from './paylas.js';
import { gruplar, parcaCoz, BESLI } from './muzik.js';
import { notayaCevir } from './notaya-cevir.js';

const YOL = {
  cal: 'M7 4l14 8-14 8z', dur: 'M6 4h4.5v16H6zM13.5 4H18v16h-4.5z', onceki: 'M5 4h3v16H5zM20 4v16L9 12z', sonraki: 'M16 4h3v16h-3zM4 4v16l11-8z',
  kalp: 'M12 20.5C5 15.6 2.8 12.2 2.8 8.8A4.9 4.9 0 0 1 12 6.4a4.9 4.9 0 0 1 9.2 2.4c0 3.4-2.2 6.8-9.2 11.7z', arti: 'M12 4v16M4 12h16', yukari: 'M5 15l7-7 7 7', asagi: 'M5 9l7 7 7-7', kapat: 'M5 5l14 14M19 5L5 19'
};
const NS = 'http://www.w3.org/2000/svg';
export function simge(ad, dolu = true) {
  const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', `simge${dolu ? '' : ' cizgili'}`); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', YOL[ad]); s.append(p); return s;
}
export const simgeDugme = (ad, yazi, f, { dolu = true, sinif = '' } = {}) => h(`button.simge-dugme${sinif ? '.' + sinif : ''}`, { 'aria-label': kesme(yazi), title: kesme(yazi), onclick: f }, simge(ad, dolu));
export const git = (a) => { location.hash = a; };

export function kalp(id) {
  const d = h('button.simge-dugme.kalp', { onclick: (e) => { e.stopPropagation(); begen(id); yaz(); } });
  const yaz = () => { const b = begenildi(id); d.replaceChildren(simge('kalp', b)); d.setAttribute('aria-pressed', String(b)); d.setAttribute('aria-label', b ? 'Beğenilerden çıkar' : 'Beğen'); };
  yaz(); return d;
}
export const cip = (yazi, acik, f, sinif = '') => h(`button.cip${sinif ? '.' + sinif : ''}`, { 'aria-pressed': String(acik), onclick: f }, yazi);

// Alttan ya da ortadan açılan pencere. Kapanınca söz verir.
export function pencere(baslik, govde, dugmeler = []) {
  const p = h('dialog.pencere', { 'aria-label': kesme(baslik) }, h('header', {}, h('h2', {}, baslik), simgeDugme('kapat', 'Kapat', () => p.close(), { dolu: false })), h('div.pencere-govde', {}, ...[].concat(govde)), dugmeler.length ? h('footer', {}, dugmeler) : null);
  p.addEventListener('click', (e) => { if (e.target === p) p.close(); }); p.addEventListener('close', () => p.remove());
  document.body.append(p); p.showModal(); return p;
}
export function bildirim(yazi) { document.querySelector('.bildirim')?.remove(); const b = h('p.bildirim', { role: 'status' }, yazi); document.body.append(b); setTimeout(() => b.remove(), 3600); }

// Etiket seçici: önerilenler, kullandıkların ve yeni etiket kutusu
export function etiketSecici(secili, degisti = () => {}) {
  const kap = h('div.etiket-secici'), kutu = h('input.kutu', { placeholder: 'Yeni etiket yaz', maxlength: 24, 'aria-label': 'Yeni etiket', autocomplete: 'off' });
  let l = [...secili]; const ayni = (a, b) => a.toLocaleLowerCase('tr') === b.toLocaleLowerCase('tr');
  const degis = (e) => { l = l.some((x) => ayni(x, e)) ? l.filter((x) => !ayni(x, e)) : [...l, e]; degisti(l); ciz(); };
  const ekle = () => { const y = kutu.value.trim(); if (!y) return; kutu.value = ''; if (!l.some((x) => ayni(x, y))) degis(y); kutu.focus(); };
  function ciz() { const hepsi = [...l]; [...etiketSayilari().map(([e]) => e), ...ONERILEN].forEach((e) => { if (!hepsi.some((x) => ayni(x, e))) hepsi.push(e); }); kap.replaceChildren(h('div.cipler', {}, hepsi.map((e) => cip(e, l.some((x) => ayni(x, e)), () => degis(e)))), h('form.sira', { onsubmit: (e) => { e.preventDefault(); ekle(); } }, kutu, h('button.yazi-dugme', { type: 'submit' }, 'Etiketi ekle'))); }
  ciz(); return { e: kap, deger: () => { ekle(); return l; } };
}

export function listeyeEkle(id) {
  const kap = h('div'), ad = h('input.kutu', { placeholder: 'Yeni listenin adı', maxlength: 40, 'aria-label': 'Yeni listenin adı', autocomplete: 'off' });
  const ciz = () => kap.replaceChildren(h('ul.secmeli', {}, listeler().map((l) => { const var_ = l.sarkilar.includes(id); return h('li', {}, h('button', { 'aria-pressed': String(var_), onclick: () => { listeDegistir(l.id, { sarkilar: var_ ? l.sarkilar.filter((x) => x !== id) : [...l.sarkilar, id] }); ciz(); } }, h('span', {}, l.ad), h('small', {}, var_ ? 'ekli, çıkarmak için dokun' : `${l.sarkilar.length} şarkı`))); })),
    h('form.sira', { onsubmit: (e) => { e.preventDefault(); if (!ad.value.trim()) return; listeEkle(ad.value, [id]); ad.value = ''; ciz(); } }, ad, h('button.dugme', { type: 'submit' }, 'Oluştur')));
  ciz(); pencere('Listeye ekle', kap);
}

// Notaları yarım ses kaydırır ya da elleri değiştirir.
function kaydir(parca, yarim) {
  const m = parcaCoz(parca), g = gruplar(m), iz = { sag: [], sol: [] };
  for (const k of g) for (const p of k.parcalar) for (const n of p.olay.notalar) iz[p.olay.el].push({ t: k.t, sure: p.sure, midi: n.midi, yazi: n.yazi, ...(p.olay.kesik && { kesik: true }) });
  const eller = ['sag', 'sol'].filter((e) => iz[e].length), olculer = g.olculer.map((o) => ({ t: o.t, ust: m.olculer[o.no].ust, alt: m.olculer[o.no].alt, boy: o.boy }));
  return { ...notayaCevir({ izler: eller.map((e) => ({ notalar: iz[e] })), olculer, ton: { besli: BESLI[m.ton], minor: /minör/.test(m.ton) }, hiz: m.hiz }, eller, { kaydir: yarim }).parca, olcu: parca.olcu ?? '4/4' };
}
export function duzenle(id, bitince = () => {}) {
  const s = sarkiBul(id); let renk = s.renk, parca = s.parca, yarim = 0;
  const ad = h('input.kutu', { value: s.ad, maxlength: 80, id: 'd-ad' }), besteci = h('input.kutu', { value: s.besteci, maxlength: 80, id: 'd-besteci' }), et = etiketSecici(s.etiketler);
  const renkler = h('div.renkler', {}, KAPAK_RENK.map((r, i) => { const b = h('button', { 'aria-label': `Kapak rengi ${i + 1}`, 'aria-pressed': String(kapakRengi(s) === r), onclick: () => { renk = i; [...renkler.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); } }); b.style.background = r; return b; }));
  const sayi = h('output', {}, '0'), adim = (k) => () => { yarim = Math.max(-11, Math.min(11, yarim + k)); sayi.textContent = yarim > 0 ? `+${yarim}` : String(yarim); };
  let emin = false; const sil = h('button.yazi-dugme', { onclick: () => { if (!emin) { emin = true; sil.textContent = 'Eminim, sil'; return; } p.close(); sarkiSil(id); git('kutuphane'); bildirim('Şarkı silindi.'); } }, 'Kütüphaneden sil');
  const p = pencere(s.hazir ? s.ad : 'Şarkıyı düzenle', [
    ...(s.hazir ? [] : [h('label.alan', { for: 'd-ad' }, 'Ad', ad), h('label.alan', { for: 'd-besteci' }, 'Besteci ya da söyleyen', besteci)]),
    h('div.alan', {}, 'Etiketler', et.e), h('div.alan', {}, 'Kapak rengi', renkler),
    ...(s.hazir ? [] : [h('div.alan.yatay', {}, h('span', {}, 'Bütün notaları kaydır', h('small', {}, 'yarım ses')), h('div.adimli', {}, h('button', { onclick: adim(-1), 'aria-label': 'Kalınlaştır' }, '−'), sayi, h('button', { onclick: adim(1), 'aria-label': 'İncelt' }, '+'))),
      s.parca.sag && s.parca.sol ? h('div.alan.yatay', {}, h('span', {}, 'Eller ters mi olmuş?'), h('button.yazi-dugme', { onclick: (e) => { parca = { ...parca, sag: parca.sol, sol: parca.sag }; e.currentTarget.textContent = 'Değişti'; } }, 'Elleri değiştir')) : null, sil].filter(Boolean))
  ], [h('button.dugme', { onclick: async () => { try { await sarkiDuzenle(id, { ...(!s.hazir && { ad: ad.value, besteci: besteci.value, parca: yarim ? kaydir(parca, yarim) : parca }), etiketler: et.deger(), renk }); p.close(); bitince(); } catch (e) { bildirim(e.message); } } }, 'Kaydet')]);
}
export async function linkGonder(s) {
  try { const l = await linkYap('sarki', { ad: s.ad, besteci: s.besteci, etiketler: s.etiketler, renk: s.renk, parca: { ton: s.parca.ton, olcu: s.parca.olcu, hiz: s.parca.hiz, sag: s.parca.sag, sol: s.parca.sol } });
    if (l.length > 30000) { bildirim('Bu şarkı linke sığmayacak kadar uzun. Ortak kitaplıkla paylaş.'); return; }
    if (await gonderLink(s.ad, l) === 'kopyalandi') bildirim('Link kopyalandı. Arkadaşına yapıştır.'); } catch { bildirim('Link gönderilemedi.'); }
}

export const altYazi = (s) => [s.besteci, SEVIYE[s.seviye], ...s.etiketler].filter(Boolean).join(', ');
export function satir(s, f, ek = null) {
  return h('li.sarki', {}, h('button.sarki-ac', { onclick: f }, kapak(s), h('span.ad', {}, h('strong', {}, s.ad), h('small', {}, altYazi(s)))), s.ekleyen ? h('small.ekleyen', {}, `${s.ekleyen} ekledi`) : null, ek, kalp(s.id), simgeDugme('arti', 'Listeye ekle', () => listeyeEkle(s.id), { dolu: false }));
}
export const kapakKutu = (s, f) => h('li', {}, h('button.kutucuk', { onclick: f }, kapak(s), h('strong', {}, s.ad), h('small', {}, s.besteci || SEVIYE[s.seviye])));
