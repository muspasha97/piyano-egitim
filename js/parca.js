// Bir parçayı aşama aşama çalıştırır: dinle, elleri ayrı çal, birleştir, metronomla çal, kâğıttan çal.
import { h } from './yap.js';
import { ad, yaziAdi } from './notalar.js';
import { gruplar, parcaCoz } from './muzik.js';
import { notaCiz } from './dizek.js';
import { calGruplar, cikisGecikmesi, tik } from './ses.js';
import { BekleyenCalisma, RitimHakemi, SessizTakip, enCok, yanlisTarifi } from './degerlendirme.js';
import { ayar, takildi, temizCaldi } from './ilerleme.js';

// Notanın kâğıtta yazan adı
const adi = (g, midi) => { const n = g.olaylar.flatMap((o) => o.notalar).find((x) => x.midi === midi); return n?.yazi ? yaziAdi(n.yazi) : ad(midi); };
const EL_ADI = { sag: 'Sağ el', sol: 'Sol el', iki: 'İki el' };
// "bekle:sag", "ritim:iki:0.6", "bak:30", "dinle", "kagit"
export function asamaCoz(yazi, model) {
  const [tur, b, c] = yazi.split(':'), tek = Object.keys(model.eller).length === 1;
  const el = tek ? Object.keys(model.eller)[0] : ['sag', 'sol'].includes(b) ? b : 'iki';
  const sayi = [b, c].map(Number).find((x) => x > 0);
  const oran = tur === 'ritim' ? sayi ?? 1 : 1;
  const ad = { dinle: 'Dinle', bak: 'Çalmadan önce bak', kagit: 'Kâğıttan çal', bekle: 'Kendi hızında', ritim: `Metronomla, ${Math.round(model.hiz * oran)} vuruş` }[tur];
  return { tur, el, oran, sure: sayi, eller: el === 'iki' ? ['sag', 'sol'] : [el], yazi: tek || ['dinle', 'bak', 'kagit'].includes(tur) ? ad : `${EL_ADI[el]}. ${ad}` };
}
export const varsayilanAsamalar = (model) => (Object.keys(model.eller).length === 1 ? ['dinle', 'bekle', 'ritim:0.75'] : ['dinle', 'bekle:sag', 'bekle:sol', 'bekle:iki', 'ritim:iki:0.6']);

export async function parcaAdimi(o) {
  const { adim, klavye } = o, model = parcaCoz(adim.parca);
  const asamalar = (adim.asamalar ?? varsayilanAsamalar(model)).map((a) => asamaCoz(a, model));
  const aralik = adim.olculer ? { bas: adim.olculer[0], son: adim.olculer[1] } : {};
  const olayAnahtari = o.anahtar;
  document.body.classList.add('ince-klavye'); o.birakinca(() => document.body.classList.remove('ince-klavye'));
  o.govde.classList.add('dizekli');
  const baslik = h('h1', {}, adim.baslik ?? adim.parca.baslik ?? ''), aciklama = h('p.not', {}, adim.metin ?? '');
  const kap = h('div.dizek'); o.govde.append(baslik, aciklama, kap);
  if (!adim.metin) aciklama.remove();
  const kagit = await notaCiz(kap, model, { parmak: adim.parmak ?? 'hepsi', ...adim.cizim });
  if (!o.gecerli()) return;
  let no = 0, kapat = [];
  const vurusMs = (oran) => 60000 / (model.hiz * oran);
  const bitir = () => { kapat.forEach((f) => f()); kapat = []; klavye.isaretle(); };
  o.birakinca(bitir);
  const sonraki = () => { no++; ac(); };
  const gec = (yazi = 'Bu adımı geç') => h('button.yazi-dugme.sessiz', { onclick: sonraki }, yazi);
  const birDaha = () => h('button.yazi-dugme', { onclick: ac }, 'Bir daha');

  function ac() {
    bitir(); kagit.sifirla(); o.soyle('');
    const a = asamalar[no];
    if (!a) { o.ileri(); return; }
    o.bilgi(a.yazi); kagit.soluklastir(a.el === 'iki' || ['dinle', 'bak', 'kagit'].includes(a.tur) ? null : a.el);
    const liste = gruplar(model, { eller: a.eller, ...aralik });
    ({ dinle, bekle, ritim, bak, kagit: kagittan })[a.tur](a, liste);
  }

  function dinle(a) {
    let dur = null; const hepsi = gruplar(model, aralik);
    const durdur = () => { dur?.(); dur = null; dugme.textContent = 'Yeniden dinle'; klavye.isaretle(); };
    const baslat = () => {
      kagit.sifirla(); dugme.textContent = 'Durdur';
      dur = calGruplar(hepsi, { vurusMs: vurusMs(adim.dinleHizi ?? 0.85), notada: (g) => { kagit.simdi(g.olaylar); klavye.isaretle(g.notalar.filter((n) => n > 0)); }, bitince: () => { dur = null; durdur(); kagit.sifirla(); } });
    };
    const dugme = h('button.yazi-dugme', { onclick: () => (dur ? durdur() : baslat()) }, 'Dinle');
    kapat.push(() => dur?.());
    o.soyle('Çalan notayı gözünle izle.');
    o.altlik(dugme, o.dugme('Devam', sonraki));
  }

  function bekle(a, liste, dilim) {
    const calis = new BekleyenCalisma(liste.map((g) => g.notalar));
    const goster = () => {
      const g = liste[calis.konum]; if (!g) return;
      if (adim.takip !== false) kagit.simdi(g.olaylar);
      if (adim.yardim === 'isaret') klavye.isaretle(g.notalar);
    };
    kagit.simdi(liste[0].olaylar); goster();
    if (dilim == null) o.soyle(''); else o.soyle(`Yalnızca ${dilim + 1}. ölçü. Yavaş ve temiz.`);
    o.altlik(gec());
    kapat.push(o.dinleHam('birak', (n) => calis.birak(n)), o.dinleHam('bas', (n) => {
      const s = calis.bas(n), g = liste[s.konum];
      if (s.tur === 'yanlis') {
        o.hata(); klavye.yanlis(n); kagit.yanlis(g.olaylar.find((x) => x.notalar.some((y) => y.midi === s.hedef)) ?? g.olaylar[0], n);
        const kez = calis.hatalar.filter((x) => x.konum === s.konum).length;
        o.uyar(yanlisTarifi(s.hedef, n, adi(g, s.hedef))); if (kez >= 2) klavye.isaretle([s.hedef]);
      }
      if (s.tur === 'dogru' || s.tur === 'bitti') {
        o.soyle(''); kagit.yanlis(g.olaylar[0], null); kagit.gecti(g.olaylar);
        if (adim.yardim !== 'isaret') klavye.isaretle();
        goster();
      }
      if (s.tur !== 'bitti') return;
      const sayac = {}; calis.hatalar.forEach((x) => { const m = liste[x.konum].olcu; sayac[m] = (sayac[m] ?? 0) + 1; });
      const zor = enCok(sayac), adet = calis.hatalar.length;
      if (olayAnahtari) { if (zor != null) takildi(olayAnahtari, zor); else if (!adet) (dilim != null ? [dilim] : [...new Set(liste.map((x) => x.olcu))]).forEach((m) => temizCaldi(olayAnahtari, m)); }
      o.soyle(adet === 0 ? 'Baştan sona doğru.' : zor != null && model.olcuSayisi > 1 && dilim == null ? `${adet} yanlış basış. En çok ${zor + 1}. ölçüde takıldın.` : `Tamamladın, ${adet} yanlış basışla.`);
      const calisDugmesi = zor != null && model.olcuSayisi > 1 && dilim == null && h('button.yazi-dugme', { onclick: () => { bitir(); kagit.sifirla(); bekle(a, gruplar(model, { eller: a.eller, bas: zor, son: zor }), zor); } }, `${zor + 1}. ölçüyü çalış`);
      o.altlik(calisDugmesi, dilim == null ? birDaha() : h('button.yazi-dugme', { onclick: () => { bitir(); kagit.sifirla(); bekle(a, liste, dilim); } }, 'Ölçüyü bir daha'), dilim == null ? o.dugme('Devam', sonraki) : o.dugme('Baştan çal', ac));
    }));
  }

  function ritim(a, liste, oran = a.oran) {
    const ms = vurusMs(oran), hazir = model.boylar[aralik.bas ?? 0] < model.boy ? model.boy * 2 - model.boylar[0] : model.boy;
    const vurus = model.vurus, nabiz = h('div.nabiz', { 'aria-hidden': 'true' });
    o.bilgi(a.yazi.replace(/\d+ vuruş/, `${Math.round(model.hiz * oran / (vurus === 1.5 ? 1.5 : 1))} vuruş`));
    o.soyle('Ellerini yerine koy. Önce bir ölçü sayılacak, sonra gir.');
    o.altlik(gec(), o.dugme('Hazırım', basla));
    kagit.simdi(liste[0].olaylar);
    function basla() {
      o.altlik(nabiz, h('button.yazi-dugme', { onclick: ac }, 'Durdur')); kagit.sifirla();
      const hakem = new RitimHakemi(liste, ms), sifir = performance.now() + 350 + hazir * ms, kayma = cikisGecikmesi() + ayar().gecikme;
      let t = -hazir, sira = 0, bittiMi = false;
      const an = () => performance.now() - sifir;
      const dongu = setInterval(() => {
        const simdi = an();
        while (t < liste.toplam - 1e-6 && t * ms < simdi + 140) {
          const olcuIci = ((t + hazir) % model.boy), guclu = Math.abs(olcuIci) < 1e-6, vurusNo = Math.round(olcuIci / vurus) + 1, zaman = sifir + t * ms, say = t < 0;
          tik(guclu, zaman);
          kapat.push(((s) => () => clearTimeout(s))(setTimeout(() => { nabiz.textContent = vurusNo; nabiz.classList.toggle('guclu', guclu); if (say) o.soyle(`Say: ${vurusNo}`); else if (vurusNo === 1 && /^Say/.test(o.soz.textContent)) o.soyle(''); }, Math.max(0, zaman - performance.now()))));
          t += vurus;
        }
        while (sira < liste.length && liste[sira].t * ms <= simdi + 30) kagit.simdi(liste[sira++].olaylar);
        for (const g of hakem.gecen(simdi - kayma)) { kagit.hata(g.olaylar[0]); kagit.etiket(g.olaylar[0], 'kaçtı', 'kotu'); o.uyar(g.notalar[0] < 0 ? 'Bir vuruş kaçtı. Durma, sonrakinden gir.' : `${g.notalar.map((x) => adi(g, x)).join(', ')} kaçtı. Durma, sonrakinden gir.`, false); }
        if (simdi > liste.toplam * ms + hakem.pencere + kayma && !bittiMi) { bittiMi = true; clearInterval(dongu); sonuc(hakem.ozet()); }
      }, 25);
      kapat.push(() => clearInterval(dongu),
        o.dinleHam('birak', (n) => hakem.birak(n, an() - kayma)),
        o.dinleHam('bas', (n, siddet, kaynak, zaman) => {
          const s = hakem.bas(n, zaman - sifir - kayma);
          if (s.tur === 'yanlis') { if (an() < -ms) return; o.hata(); klavye.yanlis(n); o.uyar(`${ad(n)} burada yok. Çalmaya devam et.`); return; }
          if (s.tur === 'kismi') return;
          kagit.gecti(s.grup.olaylar);
          if (s.tur !== 'tam') { kagit.etiket(s.grup.olaylar[0], s.tur === 'erken' ? 'erken' : 'geç'); o.soyle(s.tur === 'erken' ? 'Biraz erken.' : 'Biraz geç.'); } else if (/^Biraz/.test(o.soz.textContent)) o.soyle('');
        }));
    }
    function sonuc(z) {
      bitir(); kagit.simdi([]);
      const iyi = z.oran >= 0.8, parcalar = [`${z.toplam} basışın ${z.tam} tanesi yerinde.`];
      if (z.yanlis) parcalar.push(`${z.yanlis} yanlış tuş.`);
      if (z.ortalama < -55) parcalar.push('Genelde acele ediyorsun, tıkı bekle.');
      else if (z.ortalama > 55) parcalar.push('Genelde geride kalıyorsun, bir sonraki notaya erkenden bak.');
      else if (z.kisa > 1) parcalar.push('Uzun notaları erken bıraktın, sonuna kadar tut.');
      else if (z.zorOlcu != null && model.olcuSayisi > 1) parcalar.push(`En zor yer ${z.zorOlcu + 1}. ölçü.`);
      if (olayAnahtari && z.zorOlcu != null && !iyi) takildi(olayAnahtari, z.zorOlcu);
      o.sonuc?.(z);
      o.soyle(parcalar.slice(0, 3).join(' '));
      const yavas = Math.max(0.4, Math.round((oran - 0.15) * 100) / 100), yeniden = (x) => () => { bitir(); kagit.sifirla(); ritim(a, liste, x); };
      o.altlik(h('button.yazi-dugme', { onclick: yeniden(oran) }, 'Bir daha'),
        !iyi && oran > 0.4 ? h('button.yazi-dugme', { onclick: sonraki }, 'Geç') : null,
        !iyi && oran > 0.4 ? o.dugme('Yavaşlat', yeniden(yavas)) : o.dugme('Devam', sonraki));
    }
  }

  function bak(a) {
    let kalan = a.sure ?? 30;
    const ipucu = ['Kaç vuruşluk ölçüler var?', 'Diyez ya da bemol var mı?', 'Eller nereden başlıyor?', 'En zor görünen ölçü hangisi?'];
    const yaz = () => o.soyle(`${ipucu[Math.min(3, Math.floor((1 - kalan / (a.sure ?? 30)) * 4))]} ${kalan} saniye.`);
    yaz(); const s = setInterval(() => { if (--kalan <= 0) sonraki(); else yaz(); }, 1000); kapat.push(() => clearInterval(s));
    o.altlik(o.dugme('Baktım', sonraki));
  }

  function kagittan(a, liste) {
    const takip = new SessizTakip(liste); let basladi = false, bittiMi = false;
    o.soyle('Kırmızı nota yok, uyarı yok. Gerçek kâğıttaki gibi oku, takılsan da durma.');
    const son = () => {
      if (bittiMi) return; bittiMi = true; takip.bitir(); bitir(); kagit.sifirla();
      takip.atlanan.concat(takip.yanlis.map((y) => y.grup)).forEach((g) => g && kagit.hata(g.olaylar[0]));
      const hata = takip.yanlis.length + takip.atlanan.length, sayac = {};
      takip.atlanan.concat(takip.yanlis.map((y) => y.grup)).forEach((g) => { if (g) sayac[g.olcu] = (sayac[g.olcu] ?? 0) + 1; });
      const zor = enCok(sayac); if (olayAnahtari && zor != null) takildi(olayAnahtari, zor);
      for (let i = 0; i < Math.min(hata, 20); i++) o.hata();
      o.soyle(!hata ? 'Kâğıttan, hiç yanlışsız çaldın.' : `${liste.length} yerin ${takip.atlanan.length} tanesini atladın, ${takip.yanlis.length} yanlış tuş. Kırmızılara bak.`);
      o.altlik(birDaha(), o.dugme('Devam', sonraki));
    };
    o.altlik(gec(), o.dugme('Bitirdim', son));
    kapat.push(o.dinleHam('bas', (n) => {
      if (!basladi) { basladi = true; o.soyle(''); }
      takip.bas(n);
      const g = takip.liste[Math.min(takip.konum, liste.length - 1)]; kagit.simdi(g.olaylar); // yalnızca sayfayı çevirmek için, renk CSS ile kapalı
      if (takip.bitti) son();
    }));
    kap.classList.add('takipsiz'); kapat.push(() => kap.classList.remove('takipsiz'));
  }
  ac();
}
