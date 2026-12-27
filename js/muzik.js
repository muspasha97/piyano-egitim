// Parça yazısı: "Do4 Re4/2 Do4+Mi4(1,3) | -/2 Fa#4/0.5'"
//   /süre (vuruş, yazılmazsa 1)   (parmak)   - sus   _ boşluk   x herhangi bir tuş   + akor
//   /u üçleme sekizlik (1/3 vuruş)   /uu üçleme dörtlük (2/3)   [olcu:3/4] bu ölçüden sonra yeni ölçü sayısı
//   ~ sonrakine bağlı   ' kesik   < bağ başı   > bağ sonu   [p] [f] [ped] [*] [c<] [c>] [c!] işaretler   |: :| tekrar
import { coz } from './notalar.js';

const SOZ = /^(-|_|x|[A-Za-z][A-Za-z0-9#+]*)(?:\(([\d,]+)\))?(?:\/([\d.]+|uu?))?(['~<>]*)$/;
export const SURELER = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.25, 0.125];
const UCLEME = { u: 1 / 3, uu: 2 / 3 };
// Donanım sırası: 7 bemolden 7 diyeze
const MAJOR = [['Dob', 'Cb'], ['Solb', 'Gb'], ['Reb', 'Db'], ['Lab', 'Ab'], ['Mib', 'Eb'], ['Sib', 'Bb'], ['Fa', 'F'], ['Do', 'C'], ['Sol', 'G'], ['Re', 'D'], ['La', 'A'], ['Mi', 'E'], ['Si', 'B'], ['Fa#', 'F#'], ['Do#', 'C#']];
const MINOR = [['Lab', 'Ab'], ['Mib', 'Eb'], ['Sib', 'Bb'], ['Fa', 'F'], ['Do', 'C'], ['Sol', 'G'], ['Re', 'D'], ['La', 'A'], ['Mi', 'E'], ['Si', 'B'], ['Fa#', 'F#'], ['Do#', 'C#'], ['Sol#', 'G#'], ['Re#', 'D#'], ['La#', 'A#']];
export const tonAdi = (besli, minor) => (minor ? `${MINOR[besli + 7][0]} minör` : MAJOR[besli + 7][0]);
export const TONLAR = Object.fromEntries([...MAJOR, ...MINOR.map(([a, v]) => [`${a} minör`, `${v}m`])]);
export const BESLI = Object.fromEntries([...MAJOR.map(([a], i) => [a, i - 7]), ...MINOR.map(([a], i) => [`${a} minör`, i - 7])]);
const yuvarla = (x) => Math.round(x * 1e4) / 1e4;

function elCoz(yazi, el, konum) {
  const parcalar = yazi.trim().split('|').map((s) => s.trim());
  if (parcalar[0] === '') parcalar.shift();
  if (parcalar.at(-1) === '') parcalar.pop();
  return parcalar.map((metin, no) => {
    let olcu = null;
    const tekrarBas = metin.startsWith(':'), tekrarSon = metin.endsWith(':') && metin.length > 1;
    let t = 0, isaret = [];
    const olaylar = [];
    for (const s of metin.replace(/^:|:$/g, '').trim().split(/\s+/).filter(Boolean)) {
      if (s.startsWith('[olcu:')) { olcu = s.slice(6, -1); continue; }
      if (s.startsWith('[')) { isaret.push(s.slice(1, -1)); continue; }
      const m = SOZ.exec(s);
      if (!m) throw new Error(`Anlaşılmayan nota: "${s}" (${no + 1}. ölçü)`);
      const uc = m[3] in UCLEME, sure = uc ? UCLEME[m[3]] : m[3] ? Number(m[3]) : 1;
      if (!uc && !SURELER.includes(sure)) throw new Error(`Olmayan süre: ${s}`);
      const ses = !['-', '_'].includes(m[1]);
      const notalar = !ses ? [] : m[1] === 'x' ? [{ ad: 'x', midi: -1, vex: 'b/4' }] : m[1].split('+').map((ad) => ({ ...coz(ad), yazi: ad })).sort((a, b) => a.midi - b.midi);
      let parmak = m[2]?.split(',').map(Number);
      if (!parmak && konum && ses && m[1] !== 'x') {
        const farklar = notalar.map((n) => n.sira - coz(konum).sira);
        if (farklar.every((f) => f >= 0 && f <= 4)) parmak = farklar.map((f) => (el === 'sag' ? f + 1 : 5 - f));
      }
      olaylar.push({ el, olcu: no, t: yuvarla(t), sure, uc, sus: m[1] === '-', bos: m[1] === '_', notalar, parmak, bag: m[4].includes('~'), kesik: m[4].includes("'"), yayBas: m[4].includes('<'), yaySon: m[4].includes('>'), isaret });
      isaret = []; t += sure;
    }
    return { olaylar, boy: yuvarla(t), tekrarBas, tekrarSon, olcu };
  });
}

const olcuCoz = (yazi) => { const [ust, alt] = yazi.split('/').map(Number); return { ust, alt, boy: (ust * 4) / alt, vurus: alt === 8 && ust % 3 === 0 && ust > 3 ? 1.5 : 4 / alt }; };
export function parcaCoz(p) {
  const ana = olcuCoz(p.olcu ?? '4/4');
  const eller = {};
  for (const el of ['sag', 'sol']) if (p[el]) eller[el] = elCoz(p[el], el, p.konum?.[el]);
  const ilk = eller.sag ?? eller.sol;
  const sira_ = [];
  let bas = 0, donuldu = false;
  for (let i = 0; i < ilk.length; i++) {
    if (ilk[i].tekrarBas) bas = i;
    sira_.push(i);
    if (ilk[i].tekrarSon) { if (!donuldu) { donuldu = true; i = bas - 1; } else { donuldu = false; bas = i + 1; } }
  }
  let simdiki = ana;
  const olculer = ilk.map((o) => (simdiki = o.olcu ? { ...olcuCoz(o.olcu), yeni: true } : { ...simdiki, yeni: false }));
  return { baslik: p.baslik, ...ana, olculer, ton: p.ton ?? 'Do', hiz: p.hiz ?? 80, eller, olcuSayisi: ilk.length, sira: sira_, boylar: ilk.map((o) => o.boy) };
}

// Aynı anda basılacak notaları birleştirir; bağlı notanın devamı yeniden basılmaz.
export function gruplar(model, { eller = ['sag', 'sol'], bas = 0, son = model.olcuSayisi - 1 } = {}) {
  const harita = new Map(), acik = {};
  let t0 = 0; const olculer = [];
  for (const no of model.sira) {
    if (no < bas || no > son) continue;
    olculer.push({ no, t: yuvarla(t0), boy: model.boylar[no] });
    for (const el of eller) for (const o of model.eller[el]?.[no].olaylar ?? []) {
      if (!o.notalar.length) { if (o.sus) acik[el] = null; continue; }
      const t = yuvarla(t0 + o.t), devam = acik[el];
      if (devam && devam.olay.notalar.every((n, i) => n.midi === o.notalar[i]?.midi)) {
        devam.kayit.sure += o.sure; devam.kayit.devam.push(o); acik[el] = o.bag ? { olay: o, kayit: devam.kayit } : null; continue;
      }
      if (!harita.has(t)) harita.set(t, { t, olcu: no, parcalar: [] });
      const kayit = { olay: o, sure: o.sure, devam: [] };
      harita.get(t).parcalar.push(kayit);
      acik[el] = o.bag ? { olay: o, kayit } : null;
    }
    t0 += model.boylar[no];
  }
  const liste = [...harita.values()].sort((a, b) => a.t - b.t);
  for (const g of liste) {
    g.notalar = [...new Set(g.parcalar.flatMap((k) => k.olay.notalar.map((n) => n.midi)))];
    g.olaylar = g.parcalar.flatMap((k) => [k.olay, ...k.devam]);
  }
  liste.toplam = yuvarla(t0); liste.olculer = olculer;
  return liste;
}

// Metronom vuruşları: önce sayım (t < 0), sonra parçanın kendisi. { hazir, vuruslar: [{ t, no, guclu }] }
export function vuruslar(model, liste) {
  const ilk = liste.olculer[0], o = model.olculer[ilk.no], hazir = ilk.boy < o.boy ? o.boy * 2 - ilk.boy : o.boy, l = [];
  const ekle = (t0, boy, { vurus }, kay = 0) => { for (let k = 0; k * vurus < boy - 1e-6; k++) { const no = k + Math.round(kay / vurus); l.push({ t: yuvarla(t0 + k * vurus), no: no + 1, guclu: no === 0 }); } };
  for (let t = -hazir, k = 0; t < -1e-6; t += o.vurus, k += o.vurus) { const ici = k % o.boy; l.push({ t: yuvarla(t), no: Math.round(ici / o.vurus) + 1, guclu: ici < 1e-6 }); }
  liste.olculer.forEach((x, i) => ekle(x.t, x.boy, model.olculer[x.no], i === 0 && x.boy < o.boy ? o.boy - x.boy : 0));
  return { hazir, vuruslar: l };
}
