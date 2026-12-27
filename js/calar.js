// Şarkı çalma ekranı: dinle, kendi hızında, metronomla, kâğıttan. El, hız ve bölüm altta seçilir.
import { h, kesme } from './yap.js';
import { gruplar, parcaCoz } from './muzik.js';
import { notaCiz } from './dizek.js';
import { akanKur } from './akan.js';
import { ritimKos } from './ritim.js';
import { calGruplar, uyariSesi } from './ses.js';
import { dinle } from './midi.js';
import { BekleyenCalisma, SessizTakip, enCok, yanlisTarifi } from './degerlendirme.js';
import { ad, yaziAdi } from './notalar.js';
import { calindi, calinma, sarkiBul, siraBilgi } from './kutuphane.js';
import { cumle, gorunum, gorunumYaz, notaAdi } from './gorunum.js';
import { duzenle, git, kalp, linkGonder, listeyeEkle, simge, simgeDugme } from './arayuz.js';

const KIP = { dinle: 'Dinle', bekle: 'Kendi hızımda', ritim: 'Metronomla', kagit: 'Kâğıttan' };
const IPUCU = { dinle: 'Çalan notayı gözünle izle.', bekle: 'Doğru tuşa basana kadar bekler.', ritim: 'Önce bir ölçü sayılır, sonra girersin.', kagit: 'Uyarı yok, işaret yok. Hataları bitince görürsün.' };
const sonSecim = { kip: 'dinle' };                             // bir şarkıdan öbürüne geçince aynı kip sürer

export function calarEkrani(sahne, klavye, id, kendiliginden = false) {
  const sarki = sarkiBul(id), model = parcaCoz(sarki.parca), eller = Object.keys(model.eller), cift = eller.length === 2, sonOlcu = model.olcuSayisi - 1;
  const kayitli = calinma(id), oku = (g, m) => { const n = g.olaylar.flatMap((o) => o.notalar).find((x) => x.midi === m); return n?.yazi ?? m; };
  let kip = sonSecim.kip, el = cift ? 'iki' : eller[0], oran = 1, olcu = Math.min(kayitli?.olcu ?? 0, sonOlcu), dongu = null;
  let calan = null, canli = true, kagit = null, akan = null, gor = gorunum().sarki, saat = 0;
  if (olcu >= sonOlcu) olcu = 0;

  const soz = h('p.soz', { 'aria-live': 'polite' }), eylem = h('div.eylem'), kap = h('div.dizek.sayfa');
  const say = h('span.olcu-no'), kaydirgac = h('input.kaydirgac', { type: 'range', min: 1, max: sonOlcu + 1, 'aria-label': 'Ölçü' });
  const soyle = (y, dugmeler = []) => { soz.classList.remove('uyari'); soz.textContent = kesme(cumle(y)); eylem.replaceChildren(...dugmeler); };
  const uyar = (y, sesli = true) => { soz.textContent = kesme(cumle(y)); soz.classList.remove('uyari'); void soz.offsetWidth; soz.classList.add('uyari'); eylem.replaceChildren(); if (sesli) uyariSesi(); };
  const yaziDugme = (y, f) => h('button.yazi-dugme', { onclick: f }, y);

  const cal = h('button.cal', { onclick: () => (calan ? durdur() : baslat()) });
  const calYaz = () => { cal.replaceChildren(simge(calan ? 'dur' : 'cal')); cal.setAttribute('aria-label', calan ? 'Durdur' : 'Başlat'); };
  const secim = (deger, liste, f, etiket) => { const d = liste.map(([v, y]) => h('button', { 'aria-pressed': String(v === deger), onclick: () => { d.forEach((b, i) => b.setAttribute('aria-pressed', String(liste[i][0] === v))); f(v); } }, y)); return h('div.secim', { role: 'group', 'aria-label': etiket }, d); };
  const hizYazi = h('output'); const hizKoy = (x) => { oran = Math.max(0.3, Math.min(1.5, Math.round(x * 20) / 20)); hizYazi.textContent = `%${Math.round(oran * 100)}`; hizYazi.title = `Dakikada ${Math.round(model.hiz * oran)} vuruş`; };
  // Metronomla ilk deneme yavaş başlar, sonra kaldığın hızda sürer. Dinlerken asıl hız.
  const hizKap = h('div.adimli', { role: 'group', 'aria-label': 'Hız' }, h('button', { onclick: () => { hizKoy(oran - 0.05); yenidenBaslat(); }, 'aria-label': 'Yavaşlat' }, '−'), hizYazi, h('button', { onclick: () => { hizKoy(oran + 0.05); yenidenBaslat(); }, 'aria-label': 'Hızlandır' }, '+'));
  const hizAyar = () => { hizKoy(kip === 'ritim' ? calinma(id)?.oran ?? 0.7 : 1); hizKap.style.visibility = kip === 'dinle' || kip === 'ritim' ? '' : 'hidden'; };
  const donguKap = h('div.dongu'), s = siraBilgi(id);
  const yenidenBaslat = () => { const c = Boolean(calan); durdur(); if (c) baslat(); };

  function donguYaz() {
    const adim = (uc, k) => () => { const [a, b] = dongu; dongu = uc ? [a, Math.max(a, Math.min(sonOlcu, b + k))] : [Math.max(0, Math.min(b, a + k)), b]; olcu = dongu[0]; donguYaz(); yenidenBaslat(); };
    const sayac = (uc) => h('span.adimli', {}, h('button', { onclick: adim(uc, -1), 'aria-label': uc ? 'Bitişi geri al' : 'Başlangıcı geri al' }, '−'), h('output', {}, String(dongu[uc] + 1)), h('button', { onclick: adim(uc, 1), 'aria-label': uc ? 'Bitişi ileri al' : 'Başlangıcı ileri al' }, '+'));
    donguKap.replaceChildren(h('button.yazi-dugme', { 'aria-pressed': String(Boolean(dongu)), onclick: () => { dongu = dongu ? null : [olcu, Math.min(sonOlcu, olcu + 3)]; donguYaz(); yenidenBaslat(); } }, dongu ? 'Döngüyü kapat' : 'Bölüm çalış'), ...(dongu ? [sayac(0), h('span', {}, 'ile'), sayac(1), h('span', {}, 'arası')] : []));
    kagit?.aralik(...(dongu ?? [null])); olcuYaz();
  }
  function olcuYaz() { kaydirgac.value = olcu + 1; kaydirgac.style.setProperty('--dolu', `${sonOlcu ? (olcu / sonOlcu) * 100 : 100}%`); say.textContent = `${olcu + 1} / ${sonOlcu + 1}`; }
  const olcuyeGit = (n) => { olcu = n; if (dongu && (n < dongu[0] || n > dongu[1])) { dongu = null; donguYaz(); } olcuYaz(); const c = Boolean(calan); durdur(); hazirla(); if (c) baslat(); };
  kaydirgac.oninput = () => { olcu = Number(kaydirgac.value) - 1; olcuYaz(); }; kaydirgac.onchange = () => olcuyeGit(Number(kaydirgac.value) - 1);

  const bolum = () => (dongu ? { bas: dongu[0], son: dongu[1] } : { bas: olcu });
  const secili = () => (el === 'iki' ? eller : [el]);
  const isaretle = (l) => klavye.isaretle(l.filter((n) => n > 0));
  const simdi = (g) => { kagit?.simdi(g.olaylar); akan?.simdi(g); if (g.olcu !== olcu) { olcu = g.olcu; olcuYaz(); } };
  function hazirla() {
    const hepsi = gruplar(model, bolum()); kagit?.sifirla(); kagit?.soluklastir(el === 'iki' || !cift ? null : el); kagit?.git(olcu); kagit?.aralik(...(dongu ?? [null])); akan?.kur(hepsi, el);
    kap.classList.toggle('takipsiz', kip === 'kagit'); return hepsi;
  }
  const kaydet = (d = {}) => calindi(id, { olcu, ...(kip === 'ritim' && { oran }), ...d });
  function durdur() { calan?.(); calan = null; clearTimeout(saat); akan?.dur(); klavye.isaretle(); calYaz(); if (canli) soyle(IPUCU[kip]); }
  function bitti(yazi, dugmeler = [], d = {}) {
    calan?.(); calan = null; akan?.dur(); klavye.isaretle(); calYaz();
    if (dongu) { olcu = dongu[0]; } else { olcu = 0; } kaydet({ bitti: !dongu, ...d }); olcuYaz();
    soyle(yazi, [yaziDugme('Bir daha', () => baslat()), ...dugmeler, ...(s?.sonraki && !dongu ? [yaziDugme('Sıradaki şarkı', () => gec(s.sonraki))] : [])]);
  }
  const gec = (x) => { sonSecim.surer = kip === 'dinle'; git(`cal-${x}`); };

  function baslat() {
    durdur(); const hepsi = hazirla(), liste = gruplar(model, { eller: secili(), ...bolum() });
    if (!liste.length) { soyle('Bu bölümde seçtiğin el susuyor. Başka ölçüye ya da öbür ele geç.'); return; }
    const ms = 60000 / (model.hiz * oran); kaydet(); soyle('');
    ({ dinle: dinlet, bekle, ritim, kagit: kagittan })[kip](liste, hepsi, ms); calYaz();
  }
  function dinlet(liste, hepsi, ms) {
    const bas = performance.now() + 250; akan?.oynat(bas, ms);
    calan = calGruplar(liste, { vurusMs: ms, bas, notada: (g) => { simdi(g); isaretle(g.notalar); }, bitince: () => {
      if (dongu) { baslat(); return; }
      bitti('Şarkı bitti.'); if (s?.sonraki) { soyle('Sıradaki şarkı birazdan başlıyor.', [yaziDugme('Burada kal', () => { clearTimeout(saat); soyle('Şarkı bitti.'); })]); saat = setTimeout(() => gec(s.sonraki), 2200); }
    } });
  }
  function bekle(liste) {
    const c = new BekleyenCalisma(liste.map((g) => g.notalar)), yardim = () => gor === 'akan';
    const goster = () => { const g = liste[c.konum]; if (!g) return; simdi(g); akan?.git(g.t); if (yardim()) isaretle(g.notalar); };
    const birak = [dinle('birak', (n) => c.birak(n)), dinle('bas', (n) => {
      const r = c.bas(n), g = liste[r.konum];
      if (r.tur === 'yanlis') { klavye.yanlis(n); kagit?.yanlis(g.olaylar.find((x) => x.notalar.some((y) => y.midi === r.hedef)) ?? g.olaylar[0], n); const y = oku(g, r.hedef); uyar(yanlisTarifi(r.hedef, n, typeof y === 'string' ? yaziAdi(y) : ad(y))); if (c.hatalar.filter((x) => x.konum === r.konum).length >= 2) klavye.isaretle([r.hedef]); }
      if (r.tur === 'dogru' || r.tur === 'bitti') { soyle(''); kagit?.yanlis(g.olaylar[0], null); kagit?.gecti(g.olaylar); akan?.gecti(g); klavye.isaretle(); goster(); }
      if (r.tur !== 'bitti') return;
      const sayac = {}; c.hatalar.forEach((x) => { const m = liste[x.konum].olcu; sayac[m] = (sayac[m] ?? 0) + 1; }); const zor = enCok(sayac), n2 = c.hatalar.length;
      bitti(!n2 ? 'Baştan sona doğru.' : zor != null && !dongu ? `${n2} yanlış basış. En çok ${zor + 1}. ölçüde takıldın.` : `${n2} yanlış basış.`, zor != null && !dongu ? [yaziDugme(`${zor + 1}. ölçüyü çalış`, () => olcuCalis(zor))] : []);
    })];
    calan = () => birak.forEach((f) => f()); goster();
  }
  const olcuCalis = (z) => { dongu = [Math.max(0, z - 1), Math.min(sonOlcu, z + 1)]; olcu = dongu[0]; donguYaz(); hazirla(); baslat(); };
  function ritim(liste, hepsi, ms) {
    let eslik = null; const oteki = cift && el !== 'iki' && gorunum().eslik ? gruplar(model, { eller: [el === 'sag' ? 'sol' : 'sag'], ...bolum() }) : [];
    const dur = ritimKos({ model, liste, ms, basladi: (sifir) => { akan?.oynat(sifir, ms); if (oteki.length) eslik = calGruplar(oteki, { vurusMs: ms, bas: sifir, siddet: 52 }); },
      vurus: (v) => { if (v.sayim) soyle(`Say: ${v.no}`); else if (/^Say/.test(soz.textContent)) soyle(''); }, nota: simdi,
      kacti: (g) => { kagit?.hata(g.olaylar[0]); akan?.kacti(g); uyar(`${g.notalar.map((n) => { const y = oku(g, n); return typeof y === 'string' ? yaziAdi(y) : ad(y); }).join(', ')} kaçtı. Durma, sonrakinden gir.`, false); },
      basildi: (r, n) => { if (r.tur === 'yanlis') { klavye.yanlis(n); uyar(`${ad(n)} burada yok. Çalmaya devam et.`); return; } if (r.tur === 'kismi') return; kagit?.gecti(r.grup.olaylar); akan?.gecti(r.grup); if (r.tur !== 'tam') { kagit?.etiket(r.grup.olaylar[0], r.tur === 'erken' ? 'erken' : 'geç'); soyle(r.tur === 'erken' ? 'Biraz erken.' : 'Biraz geç.'); } else if (/^Biraz/.test(soz.textContent)) soyle(''); },
      bitti: (z) => {
        const iyi = z.oran >= 0.85, y = [`${z.toplam} basışın ${z.tam} tanesi yerinde.`]; if (z.yanlis) y.push(`${z.yanlis} yanlış tuş.`); if (z.ortalama < -55) y.push('Genelde acele ediyorsun.'); else if (z.ortalama > 55) y.push('Genelde geride kalıyorsun.');
        const hizla = (k) => () => { hizKoy(oran + k); baslat(); };
        bitti(y.join(' '), [iyi ? (oran < 1 ? yaziDugme('Hızlan', hizla(0.1)) : null) : oran > 0.4 ? yaziDugme('Yavaşlat', hizla(-0.1)) : null, !iyi && z.zorOlcu != null && !dongu ? yaziDugme(`${z.zorOlcu + 1}. ölçüyü çalış`, () => olcuCalis(z.zorOlcu)) : null].filter(Boolean), { iyi: Math.round(z.oran * 100) });
      } });
    calan = () => { dur(); eslik?.(); };
  }
  function kagittan(liste) {
    const t = new SessizTakip(liste); let son = false;
    const bit = () => { if (son) return; son = true; const c = t.atlanan.concat(t.yanlis.map((y) => y.grup)).filter(Boolean), n = t.atlanan.length + t.yanlis.length; bitti(!n ? 'Kâğıttan, hiç yanlışsız çaldın.' : `${t.atlanan.length} yeri atladın, ${t.yanlis.length} yanlış tuş. İşaretli yerlere bak.`); kagit?.sifirla(); kap.classList.remove('takipsiz'); c.forEach((g) => kagit?.hata(g.olaylar[0])); };
    const birak = dinle('bas', (n) => { t.bas(n); const g = t.liste[Math.min(t.konum, liste.length - 1)]; simdi(g); akan?.git(g.t); if (t.bitti) bit(); });
    calan = birak; soyle(IPUCU.kagit, [yaziDugme('Bitirdim', () => { t.bitir(); bit(); })]); simdi(liste[0]);
  }

  const gorDugme = h('button.yazi-dugme', { onclick: () => { gor = gor === 'nota' ? 'akan' : 'nota'; gorunumYaz({ sarki: gor }); durdur(); ciz(); } });
  const klavyeDugme = h('button.yazi-dugme', { onclick: () => { gorunumYaz({ klavye: !gorunum().klavye }); klavyeAyar(); durdur(); ciz(); } });
  function klavyeAyar() { kok.classList.toggle('akan-kip', gor === 'akan'); const a = gorunum().klavye || gor === 'akan'; document.body.classList.toggle('klavyesiz', !a); document.body.classList.toggle('ince-klavye', gor === 'nota'); klavyeDugme.textContent = gorunum().klavye ? 'Klavyeyi gizle' : 'Klavyeyi göster'; klavyeDugme.hidden = gor === 'akan'; klavye.adYaz(gorunum().tusAdi, notaAdi); }
  async function ciz() {
    akan?.kapat(); akan = kagit = null; kap.replaceChildren(); kap.removeAttribute('style'); klavyeAyar(); gorDugme.textContent = gor === 'nota' ? 'Akan notalar' : 'Nota kâğıdı';
    if (gor === 'akan') { akan = akanKur(kap, klavye); hazirla(); return; }
    const k = await notaCiz(kap, model, { buyukluk: gorunum().boy }); if (!canli || gor !== 'nota') return;
    kagit = k; hazirla(); kap.onclick = (e) => { const n = k.olcuBul(e); if (n != null) olcuyeGit(n); };
  }

  const kipSec = secim(kip, Object.entries(KIP), (v) => { kip = sonSecim.kip = v; hizAyar(); durdur(); hazirla(); }, 'Çalışma biçimi');
  const kok = h('section.calar', {},
    h('header', {}, h('button.geri', { onclick: () => git(sonSecim.geri ?? 'kutuphane') }, s ? s.ad : 'Kütüphane'),
      h('div.kunye', {}, h('h1', {}, sarki.ad), h('p', {}, [sarki.besteci, s && s.toplam > 1 ? `${s.no + 1} / ${s.toplam}` : ''].filter(Boolean).join(', '))),
      kalp(id), simgeDugme('arti', 'Listeye ekle', () => listeyeEkle(id), { dolu: false }), klavyeDugme, gorDugme, yaziDugme('Düzenle', () => { durdur(); duzenle(id, () => dispatchEvent(new Event('hashchange'))); }), sarki.hazir ? null : yaziDugme('Gönder', () => linkGonder(sarki))),
    kap, h('div.durum', {}, soz, eylem),
    h('div.zaman', {}, say, kaydirgac, donguKap),
    h('footer.cubuk', {}, kipSec, h('div.tasima', {}, ...(s ? [simgeDugme('onceki', 'Önceki şarkı', () => (s.onceki ? gec(s.onceki) : olcuyeGit(0)))] : [simgeDugme('onceki', 'Başa dön', () => olcuyeGit(0))]), cal, s?.sonraki ? simgeDugme('sonraki', 'Sonraki şarkı', () => gec(s.sonraki)) : null),
      h('div.sag-uc', {}, cift ? secim(el, [['sol', 'Sol'], ['iki', 'İki el'], ['sag', 'Sağ']], (v) => { el = v; yenidenBaslat(); hazirla(); }, 'El') : null, hizKap)));
  sahne.replaceChildren(kok); hizAyar(); calYaz(); donguYaz(); soyle(olcu ? `${olcu + 1}. ölçüde kalmıştın. ${IPUCU[kip]}` : IPUCU[kip]);
  const surer = sonSecim.surer; sonSecim.surer = false;
  ciz().then(() => { if (canli && (surer || kendiliginden)) baslat(); });
  let boySaat; const boyut = () => { clearTimeout(boySaat); boySaat = setTimeout(() => { if (gor === 'nota') { durdur(); ciz(); } }, 250); }; addEventListener('resize', boyut);
  return () => { canli = false; calan?.(); clearTimeout(saat); clearTimeout(boySaat); removeEventListener('resize', boyut); akan?.kapat(); if (olcu) kaydet(); };
}
export const geriYeri = (x) => { sonSecim.geri = x; };
