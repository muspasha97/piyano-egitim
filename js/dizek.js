// Nota kâğıdını VexFlow çizer; takip, parmak ve yanlış işaretleri üstüne eklenir.
import { BESLI, TONLAR } from './muzik.js';
import { sira } from './notalar.js';

const TUR = { 4: ['w', 0], 3: ['h', 1], 2: ['h', 0], 1.5: ['q', 1], 1: ['q', 0], 0.75: ['8', 1], 0.5: ['8', 0], 0.25: ['16', 0], 0.125: ['32', 0] };
const turu = (o) => (o.uc ? [o.sure < 0.5 ? '8' : 'q', 0] : TUR[o.sure]);
const UST_CIZGI = { sag: 38, sol: 26 };
const NS = 'http://www.w3.org/2000/svg';
const GURLUK = { p: '\uE520', m: '\uE521', f: '\uE522' };

export async function notaCiz(kap, model, ayar = {}) {
  const V = window.VexFlow;
  await document.fonts.load('30px Bravura');
  const { ritim = false, olcuCizgisi = true, zamanIsareti = true, parmak = 'hepsi', esit = false, enBuyuk, sik = false, buyukluk = 1 } = ayar;
  const eller = ['sag', 'sol'].filter((e) => model.eller[e]), cift = eller.length === 2;
  const boy = cift ? (sik ? 206 : 232) : sik ? 112 : 138, pay = sik ? -8 : 0;
  kap.replaceChildren();
  const W = kap.clientWidth, H = Math.max(140, kap.clientHeight);
  let olcek = Math.min(enBuyuk ?? (cift ? 1.95 : 2.7), Math.max(cift ? 1.2 : 1.45, H / (boy * (cift ? 1.04 : 1.12))), W / 420) * buyukluk;
  olcek = Math.min(olcek, Math.max(cift ? 1 : 1.3, H / boy));           // alttan nota kesilmesin
  const renk = getComputedStyle(kap).getPropertyValue('--murekkep').trim() || '#161311';
  const ton = TONLAR[model.ton], isaretSayisi = Math.abs(BESLI[model.ton]), bas0 = cift ? 13 : 1;

  // Ölçüleri satırlara böl
  const enler = Array.from({ length: model.olcuSayisi }, (_, i) => {
    const anlar = new Set(eller.flatMap((e) => model.eller[e][i].olaylar.map((o) => o.t)));
    const ek = eller.flatMap((e) => model.eller[e][i].olaylar).filter((o) => o.notalar.some((n) => n.isaret)).length;
    return (model.olculer[i].yeni && i ? 26 : 0) + Math.max(olcuCizgisi ? 74 : 30, anlar.size * (olcuCizgisi ? 25 : 34) + ek * 6 + (olcuCizgisi ? 22 : 0));
  });
  const onEn = (ilk) => (ritim ? 6 : 44) + (ritim ? 0 : isaretSayisi * 11) + (ilk && zamanIsareti ? 28 : 0);
  const bol = (pay = 1) => {
    const en = W / olcek - 2, liste = []; let satir = null, dolu = 0;
    enler.forEach((e, i) => {
      if (!satir || dolu + e > (en - bas0) * pay) { satir = []; liste.push(satir); dolu = onEn(liste.length === 1); }
      satir.push(i); dolu += e;
    });
    return [en, liste];
  };
  let [w, satirlar] = bol();
  // Yer varsa iki satır birden görünsün: göz bir sonraki satırı önceden okuyabilsin.
  if (satirlar.length > 1 && (!cift || H / (2 * boy) >= 1.1)) {
    // Bütün parçayı birden gösteren en büyük boy; o kadar kısa değilse iki satırlık boy.
    const enAz = Math.min(olcek, Math.max(cift ? 1.1 : 1.3 * Math.min(1, buyukluk), H / (2 * boy)));
    for (; olcek > enAz; olcek = Math.max(enAz, olcek - 0.03)) { [w, satirlar] = bol(); if (satirlar.length * boy * olcek <= H) break; }
    [w, satirlar] = bol();
  }
  // Son satırda tek ölçü kalmasın: aynı satır sayısını veren en dar bölüşümü seç.
  for (let k = 0.55; satirlar.length > 1 && k < 1; k += 0.05) { const b = bol(k); if (b[1].length === satirlar.length) { satirlar = b[1]; break; } }
  const cok = satirlar.length > 1, gorunen = Math.max(1, Math.min(satirlar.length, Math.floor(H / olcek / boy + 0.02)));
  const satirBoy = cok ? Math.max(boy, H / olcek / gorunen) : boy;      // sayfa tam satırlardan oluşur, yarım satır görünmez
  const topBoy = satirlar.length * satirBoy;
  const ciz = new V.Renderer(kap, V.Renderer.Backends.SVG); ciz.resize(W, Math.max(H, topBoy * olcek));
  const c = ciz.getContext(); c.scale(olcek, olcek); c.setFillStyle(renk); c.setStrokeStyle(renk);
  const ustBosluk = Math.max(0, (H / olcek - topBoy) / 2);
  const yer = new Map(), notalar = new Map(), olcuYer = [];          // olay -> çizim bilgisi

  satirlar.forEach((olculer, sNo) => {
    const y0 = ustBosluk + sNo * satirBoy + (satirBoy - boy) / 2 + pay;
    const on = onEn(sNo === 0), ham = olculer.reduce((t, i) => t + enler[i], 0);
    let kat = (w - bas0 - on) / ham;
    if (!esit && (sNo === satirlar.length - 1)) kat = Math.min(kat, sik ? 2.6 : olcuCizgisi ? 1.9 : 1.6);
    let x = bas0;
    olculer.forEach((no, k) => {
      const en = enler[no] * kat + (k === 0 ? on : 0);
      const porteler = {};
      for (const [j, el] of eller.entries()) {
        const p = new V.Stave(x, y0 + j * 100, en, { leftBar: olcuCizgisi && cift, rightBar: olcuCizgisi });
        if (ritim) p.setConfigForLines([0, 1, 2, 3, 4].map((l) => ({ visible: l === 2 })));
        if (k === 0 && !ritim) { p.addClef(el === 'sag' ? 'treble' : 'bass'); if (isaretSayisi) p.addKeySignature(ton); }
        if (no === 0 && zamanIsareti) p.addTimeSignature(`${model.ust}/${model.alt}`);
        else if (model.olculer[no].yeni && zamanIsareti) p.addTimeSignature(`${model.olculer[no].ust}/${model.olculer[no].alt}`);
        if (!olcuCizgisi) { p.setBegBarType(V.BarlineType.NONE); p.setEndBarType(V.BarlineType.NONE); }
        else {
          if (!cift || k) p.setBegBarType(V.BarlineType.NONE);
          if (no === model.olcuSayisi - 1) p.setEndBarType(V.BarlineType.END);
          if (model.eller[eller[0]][no].tekrarBas) p.setBegBarType(V.BarlineType.REPEAT_BEGIN);
          if (model.eller[eller[0]][no].tekrarSon) p.setEndBarType(V.BarlineType.REPEAT_END);
        }
        porteler[el] = p.setContext(c);
      }
      const nx = Math.max(...eller.map((e) => porteler[e].getNoteStartX()));
      for (const e of eller) { porteler[e].setNoteStartX(nx); porteler[e].draw(); }
      if (cift && olcuCizgisi) {
        const bag = (t) => new V.StaveConnector(porteler.sag, porteler.sol).setType(t).setContext(c).draw();
        if (k === 0) { bag('brace'); bag('singleLeft'); }
        bag(no === model.olcuSayisi - 1 ? 'boldDoubleRight' : 'singleRight');
      } else if (cift && k === 0) new V.StaveConnector(porteler.sag, porteler.sol).setType('brace').setContext(c).draw();

      const sesler = [], kirisler = [], ucler = [], olcu = model.olculer[no];
      for (const el of eller) {
        const olaylar = model.eller[el][no].olaylar, anahtar = el === 'sag' ? 'treble' : 'bass';
        const vn = olaylar.map((o) => {
          const [d, nokta] = turu(o);
          if (o.bos) return new V.GhostNote({ duration: d, dots: nokta });
          const tamSus = o.sus && olaylar.length === 1 && olcuCizgisi && model.boylar[no] === model.olculer[no].boy;
          const n = o.sus
            ? new V.StaveNote({ keys: [el === 'sag' ? (tamSus ? 'd/5' : 'b/4') : (tamSus ? 'f/3' : 'd/3')], clef: anahtar, duration: `${tamSus ? 'w' : d}r`, dots: tamSus ? 0 : nokta, alignCenter: tamSus })
            : new V.StaveNote({ keys: o.notalar.map((a) => a.vex), clef: anahtar, duration: d, dots: nokta, ...(ritim ? { stemDirection: 1 } : { autoStem: true }) });
          if (nokta && !tamSus) V.Dot.buildAndAttach([n], { all: true });
          if (o.kesik) n.addModifier(new V.Articulation('a.').setPosition(n.getStemDirection() === 1 ? 4 : 3));
          notalar.set(o, n); return n;
        });
        // Üçlemeler: arka arkaya gelip bir vuruşu dolduran notalar
        let kume = [], dolan = 0;
        olaylar.forEach((o, i) => {
          if (!o.uc) return;
          kume.push(vn[i]); dolan += o.sure;
          if (dolan > 0.99) { ucler.push(new V.Tuplet(kume, { numNotes: 3, notesOccupied: 2 })); kume = []; dolan = 0; }
        });
        const ses = new V.Voice({ numBeats: 4, beatValue: 4 }).setMode(V.Voice.Mode.SOFT).addTickables(vn);
        if (!ritim) V.Accidental.applyAccidentals([ses], ton);
        kirisler.push(...V.Beam.generateBeams(vn.filter((n) => !(n instanceof V.GhostNote)), { groups: [olcu.vurus === 1.5 || olcu.alt === 8 ? new V.Fraction(3, 8) : new V.Fraction(2, 8)], maintainStemDirections: ritim }));
        sesler.push([ses, el]);
      }
      const duzen = new V.Formatter(); sesler.forEach(([s]) => duzen.joinVoices([s]));
      duzen.format(sesler.map(([s]) => s), x + en - nx - 14);
      sesler.forEach(([s, el]) => s.draw(c, porteler[el]));
      kirisler.forEach((b) => b.setContext(c).draw()); ucler.forEach((b) => b.setContext(c).draw());
      olcuYer[no] = { satir: sNo, x, en, ust: porteler[eller[0]].getYForLine(0), alt: porteler[eller.at(-1)].getYForLine(4) };
      for (const el of eller) for (const o of model.eller[el][no].olaylar) {
        const n = notalar.get(o); if (!n || o.bos) continue;
        const ust = porteler[el].getYForLine(0), alt = porteler[el].getYForLine(4), ys = n.getYs();
        let sap = {}; try { sap = o.sus ? {} : n.getStemExtents(); } catch { /* birlik notanın sapı yok */ }
        const uclar = [...ys, ...(o.sure < 4 && !o.sus ? [sap.topY, sap.baseY].filter(Number.isFinite) : [])];
        yer.set(o, { satir: sNo, x: o.sus ? n.getAbsoluteX() : (n.getNoteHeadBeginX() + n.getNoteHeadEndX()) / 2, ust, alt, enUst: Math.min(...uclar), enAlt: Math.max(...uclar), g: n.getSVGElement() });
      }
      x += en;
    });
  });

  const svg = kap.querySelector('svg'); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Nota');
  const ekle = (ad, oz, yazi) => {
    const e = document.createElementNS(NS, ad);
    for (const [k, d] of Object.entries(oz)) e.setAttribute(k, d);
    if (yazi != null) e.textContent = yazi; svg.append(e); return e;
  };
  // Bağlar, gürlük, pedal, parmaklar
  for (const el of eller) {
    const dizi = model.eller[el].flatMap((o) => o.olaylar); let yay = null, sac = null;
    dizi.forEach((o, i) => {
      const y = yer.get(o); if (!y) return;
      const sonra = dizi[i + 1];
      if (o.bag && sonra && yer.get(sonra)) {
        const ayni = yer.get(sonra).satir === y.satir, tum = o.notalar.map((_, j) => j);
        const bag = (a, b) => new V.StaveTie({ firstNote: a, lastNote: b, firstIndexes: tum, lastIndexes: tum }).setContext(c).draw();
        if (ayni) bag(notalar.get(o), notalar.get(sonra)); else { bag(notalar.get(o), undefined); bag(undefined, notalar.get(sonra)); }
      }
      if (o.yaySon && yay) {
        const a = yer.get(yay), ustte = el === 'sag' || !cift;
        const cizYay = (x1, y1, x2, y2) => { const s = ustte ? -1 : 1, t = Math.min(16, 6 + (x2 - x1) / 14); ekle('path', { class: 'yay', d: `M${x1} ${y1}C${x1 + (x2 - x1) * 0.25} ${y1 + s * t} ${x2 - (x2 - x1) * 0.25} ${y2 + s * t} ${x2} ${y2}` }); };
        const yy = (k) => (ustte ? k.enUst - 5 : k.enAlt + 5);
        if (a.satir === y.satir) cizYay(a.x, yy(a), y.x, yy(y)); else { cizYay(a.x, yy(a), w - 4, yy(a)); cizYay(bas0 + 40, yy(y), y.x, yy(y)); }
        yay = null;
      }
      if (o.yayBas) yay = o;
      const altta = y.alt + (cift && el === 'sag' ? 34 : 32);
      for (const im of o.isaret) {
        if (/^[pmf]+$/.test(im)) ekle('text', { x: y.x - 6, y: altta, class: 'gurluk' }, [...im].map((h) => GURLUK[h]).join(''));
        else if (im === 'ped') ekle('text', { x: y.x - 8, y: y.alt + 40, class: 'gurluk' }, '\uE650');
        else if (im === '*') ekle('text', { x: y.x - (o.isaret.includes('ped') ? 24 : 4), y: y.alt + 40, class: 'gurluk' }, '\uE655');
        else if (im === 'c<' || im === 'c>') sac = [im, y];
        else if (im === 'c!' && sac) {
          const [t, a] = sac, yy = altta - 4, x1 = a.x + 12, x2 = a.satir === y.satir ? y.x - 10 : w - 6;
          const ayy = a.alt + (altta - y.alt) - 4; sac = null;
          ekle('path', { class: 'yay ince', d: t === 'c<' ? `M${x2} ${ayy - 5}L${x1} ${ayy}L${x2} ${ayy + 5}` : `M${x1} ${ayy - 5}L${x2} ${ayy}L${x1} ${ayy + 5}` }); void yy;
        } else if (im !== 'c!') ekle('text', { x: y.x - 6, y: y.ust - 26, class: 'soz-isaret' }, im);
      }
      const goster = parmak === 'hepsi' || (parmak === 'ilk' && (i === 0 || !dizi.slice(0, i).some((z) => z.notalar.length)));
      if (o.parmak && goster && !o.sus) {
        const sirali = [...o.parmak];
        if (el === 'sag') sirali.forEach((p, j) => ekle('text', { x: y.x, y: Math.min(y.ust, y.enUst) - 9 - j * 10, class: 'parmak' }, p));
        else sirali.reverse().forEach((p, j) => ekle('text', { x: y.x, y: Math.max(y.alt, y.enAlt) + 17 + j * 10, class: 'parmak' }, p));
      }
    });
  }

  let hayalet = [], etiketler = [], satirNo = -1, golge = [];
  const sinif = (olaylar, ad, acik) => olaylar.forEach((o) => yer.get(o)?.g?.classList.toggle(ad, acik));
  const tumu = [...yer.keys()];
  return {
    satirSayisi: satirlar.length,
    // Dokunulan yerdeki ölçü
    olcuBul(olay) {
      const k = svg.getBoundingClientRect(), x = (olay.clientX - k.left) / olcek, s = Math.floor(((olay.clientY - k.top) / olcek - ustBosluk) / satirBoy);
      const i = olcuYer.findIndex((o) => o.satir === s && x < o.x + o.en); return i < 0 ? null : i;
    },
    // Çalışılan bölümün altına açık renk şerit
    aralik(bas, son) {
      golge.forEach((e) => e.remove()); golge = []; if (bas == null) return;
      satirlar.forEach((l) => { const i = l.filter((n) => n >= bas && n <= son); if (!i.length) return; const a = olcuYer[i[0]], b = olcuYer[i.at(-1)], e = ekle('rect', { x: a.x, y: a.ust - 16, width: b.x + b.en - a.x, height: a.alt - a.ust + 32, class: 'golge' }); svg.prepend(e); golge.push(e); });
    },
    git(olcu) { const s = olcuYer[olcu]?.satir ?? 0; satirNo = s; kap.scrollTo({ top: s ? (ustBosluk + s * satirBoy) * olcek : 0 }); },
    simdi(olaylar) {
      sinif(tumu, 'simdi', false); sinif(olaylar, 'simdi', true);
      const s = yer.get(olaylar[0])?.satir;
      if (s != null && s !== satirNo) { satirNo = s; kap.scrollTo({ top: s ? (ustBosluk + s * satirBoy) * olcek : 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }
    },
    gecti(olaylar) { sinif(olaylar, 'gecti', true); },
    sifirla() { ['gecti', 'simdi', 'hata'].forEach((a) => sinif(tumu, a, false)); hayalet.concat(etiketler).forEach((e) => e.remove()); hayalet = []; etiketler = []; satirNo = -1; kap.scrollTo({ top: 0 }); },
    soluklastir(el) { for (const o of tumu) yer.get(o).g?.classList.toggle('oteki-el', el != null && o.el !== el); },
    goster(olaylar, acik) { olaylar.forEach((o) => { const g = yer.get(o)?.g; if (g) g.style.visibility = acik ? '' : 'hidden'; }); },
    etiket(o, yazi, ad = '') { const y = yer.get(o); if (y) etiketler.push(ekle('text', { x: y.x, y: Math.max(y.alt + 24, y.enAlt + 16), class: `etiket ${ad}` }, yazi)); },
    hata(o) { sinif([o], 'hata', true); },
    // Bastığın tuşun dizekteki yeri
    yanlis(olay, midi) {
      hayalet.forEach((e) => e.remove()); hayalet = [];
      const k = yer.get(olay); if (midi == null || !k || ritim) return;
      // İki dizekte notayı kendine yakın olana koy
      const el = cift ? (midi >= 60 ? 'sag' : 'sol') : olay.el;
      const ust = k.ust + (el === olay.el ? 0 : el === 'sag' ? -100 : 100), alt = ust + 40;
      const yy = ust + (UST_CIZGI[el] - sira(midi)) * 5, xx = k.x + 14;
      if (yy < ust - 28 || yy > alt + 28) return;
      for (let l = alt + 10; l <= yy; l += 10) hayalet.push(ekle('line', { x1: xx - 8, x2: xx + 8, y1: l, y2: l, class: 'ek-cizgi' }));
      for (let l = ust - 10; l >= yy; l -= 10) hayalet.push(ekle('line', { x1: xx - 8, x2: xx + 8, y1: l, y2: l, class: 'ek-cizgi' }));
      hayalet.push(ekle('path', { d: `M${xx - 4} ${yy - 4}l8 8m0 -8l-8 8`, class: 'carpi' }));
    }
  };
}
