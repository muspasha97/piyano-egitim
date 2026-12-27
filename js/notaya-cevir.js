// Okunan notaları uygulamanın nota yazısına çevirir: elleri ayırır, süreleri yuvarlar, 61 tuşa sığdırır.
import { BESLI, tonAdi } from './muzik.js';
import { ILK, SON, coz } from './notalar.js';

const TIK = 24;                                              // bir vuruş 24 parça: hem 32'lik hem üçleme tam sayı olur
const SURE = { 96: '/4', 72: '/3', 48: '/2', 36: '/1.5', 24: '', 18: '/0.75', 12: '/0.5', 6: '/0.25', 3: '/0.125' };
const MAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

// Seslerin dağılımından ton tahmini (Krumhansl)
export function tonBul(notalar) {
  const g = Array(12).fill(0); notalar.forEach((n) => { g[n.midi % 12] += Math.min(4, n.sure) + 0.1; });
  const uyum = (kalip, k) => { const x = g.map((_, i) => g[(i + k) % 12]), o = (l) => l.reduce((a, b) => a + b, 0) / 12, mx = o(x), mk = o(kalip); let s = 0, a = 0, b = 0; for (let i = 0; i < 12; i++) { s += (x[i] - mx) * (kalip[i] - mk); a += (x[i] - mx) ** 2; b += (kalip[i] - mk) ** 2; } return s / Math.sqrt(a * b || 1); };
  let en = [-2, 0, false];
  for (let k = 0; k < 12; k++) { const a = uyum(MAJ, k), b = uyum(MIN, k); if (a > en[0]) en = [a, k, false]; if (b > en[0]) en = [b, k, true]; }
  let besli = ((en[1] + (en[2] ? 3 : 0)) * 7) % 12; if (besli > 6) besli -= 12;
  return { besli, minor: en[2] };
}
export function kaydirilmisTon({ besli, minor }, yarim) { let b = (((besli + yarim * 7) % 12) + 12) % 12; if (b > 6) b -= 12; return { besli: b, minor }; }

const DIYEZLI = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'], BEMOLLU = ['Do', 'Reb', 'Re', 'Mib', 'Mi', 'Fa', 'Solb', 'Sol', 'Lab', 'La', 'Sib', 'Si'];
const yazdir = (midi, { besli, minor }) => { const p = midi % 12, kok = ((besli * 7 + (minor ? 9 : 0)) % 12 + 12) % 12; const d = besli > 0 || (besli === 0 && !(p === 10 && !minor) && !(p === 3 && !minor)) || (minor && p === (kok + 11) % 12); return `${(d ? DIYEZLI : BEMOLLU)[p]}${Math.floor(midi / 12) - 1}`; };

// Tek izli dosyada elleri ayırır: aynı anda çalınanları en geniş boşluktan böler.
export function elAyir(notalar) {
  const l = [...notalar].sort((a, b) => a.t - b.t || a.midi - b.midi), kume = [];
  for (const n of l) { const s = kume.at(-1); if (s && n.t - s[0].t < 0.06) s.push(n); else kume.push([n]); }
  let sinir = 60;
  for (const k of kume) {
    k.sort((a, b) => a.midi - b.midi); let kes = k.filter((n) => n.midi < sinir).length;
    if (k.length > 1) { let en = 6; for (let i = 1; i < k.length; i++) { const f = k[i].midi - k[i - 1].midi, puan = f - Math.abs((k[i].midi + k[i - 1].midi) / 2 - sinir) * 0.35; if (puan > en) { en = puan; kes = i; } } }
    if (k.length - kes > 5) kes = k.length - 5;
    k.forEach((n, i) => { n.el = i < kes ? 'sol' : 'sag'; });
    const alt = k[kes - 1]?.midi ?? sinir - 7, ust = k[kes]?.midi ?? sinir + 7; sinir = Math.max(52, Math.min(67, sinir * 0.8 + ((alt + ust) / 2) * 0.2));
  }
  return l;
}
// Birden çok izde hangisi hangi el? İlk öneri; ekranda değiştirilebilir.
export function izOner(izler) {
  const ort = (z) => z.notalar.reduce((a, n) => a + n.midi, 0) / z.notalar.length, secim = izler.map(() => 'yok');
  if (izler.length === 1) return ['ayir'];
  const piyano = izler.findIndex((z, i) => z.dizekSayisi === 2 && z.dizek === 1 && izler[i + 1]?.dizek === 2);
  if (piyano >= 0) { secim[piyano] = 'sag'; secim[piyano + 1] = 'sol'; return secim; }
  const ezgi = izler.findIndex((z) => /melod|vocal|voice|ezgi|lead|ses|right|sağ/i.test(z.ad));
  const sirali = izler.map((z, i) => [ort(z), z.notalar.length, i]).filter(([, n]) => n >= 8 || izler.length === 2).sort((a, b) => b[0] - a[0]);
  const sag = ezgi >= 0 ? ezgi : (sirali[0]?.[2] ?? 0), sol = sirali.filter(([, , i]) => i !== sag).at(-1)?.[2];
  secim[sag] = 'sag'; if (sol != null) secim[sol] = 'sol';
  return secim;
}

function olcuCizelgesi(isaretler, son, hazir) {
  if (hazir) return hazir.map((o) => ({ ...o, tam: (o.ust * 4) / o.alt }));
  const l = [...isaretler].sort((a, b) => a.t - b.t).filter((o) => [1, 2, 4, 8, 16].includes(o.alt) && o.ust); if (!l.length || l[0].t > 0.01) l.unshift({ t: 0, ust: 4, alt: 4 });
  const cikan = []; let t = 0, k = 0;
  while (t < son - 0.05 && cikan.length < 2000) { while (l[k + 1] && l[k + 1].t <= t + 0.05) k++; const tam = (l[k].ust * 4) / l[k].alt; cikan.push({ t, ust: l[k].ust, alt: l[k].alt, boy: tam, tam }); t += tam; }
  return cikan;
}

// kaynak: { izler, olculer|isaretler, ton, hiz, son }, secim: iz başına 'sag' | 'sol' | 'ayir' | 'yok'
export function notayaCevir({ izler, olculer: hazir, isaretler = [], ton, hiz, son }, secim, { kaydir = 0 } = {}) {
  let notalar = izler.flatMap((z, i) => (secim[i] === 'yok' ? [] : secim[i] === 'ayir' ? elAyir(z.notalar.map((n) => ({ ...n }))) : z.notalar.map((n) => ({ ...n, el: secim[i] }))));
  if (!notalar.length) throw new Error('En az bir iz seç.');
  const uyari = [];
  let anahtar = ton ?? tonBul(notalar); if (kaydir) anahtar = kaydirilmisTon(anahtar, kaydir);
  notalar.forEach((n) => { n.midi += kaydir; if (kaydir) delete n.yazi; });
  // 61 tuşa sığdır: önce bütün parçayı, kalanı tek tek oktav kaydır
  const disari = (k) => notalar.filter((n) => n.midi + k < ILK || n.midi + k > SON).length;
  const okt = [0, 12, -12, 24, -24].reduce((a, b) => (disari(b) < disari(a) ? b : a), 0); let kayan = 0;
  notalar.forEach((n) => { const once = n.midi; n.midi += okt; while (n.midi < ILK) n.midi += 12; while (n.midi > SON) n.midi -= 12; if (n.midi !== once) { if (n.midi !== once + okt) kayan++; if (n.yazi) n.yazi = n.yazi.replace(/\d+$/, (x) => Number(x) + (n.midi - once) / 12); } });
  if (okt) uyari.push(`Parçanın tamamı 61 tuşa sığsın diye ${Math.abs(okt / 12)} oktav ${okt > 0 ? 'inceye' : 'kalına'} alındı.`);
  if (kayan) uyari.push(`${kayan} nota klavyenin dışında kaldığı için bir oktav kaydırıldı.`);

  // Baştaki boş ölçüleri at
  let olculer = olcuCizelgesi(isaretler, Math.max(...notalar.map((n) => n.t + 0.1)), hazir), sapma = 0;
  const ilkNota = Math.min(...notalar.map((n) => n.t)) + 0.05; while (olculer.length > 1 && olculer[1].t <= ilkNota) olculer.shift();
  const sonNota = Math.max(...notalar.map((n) => n.t)); while (olculer.length > 1 && olculer.at(-1).t > sonNota + 0.05) olculer.pop();
  const yaz = (el) => {
    const l = notalar.filter((n) => n.el === el).sort((a, b) => a.t - b.t); if (!l.length) return null;
    // Her vuruş için en uygun ızgara: onaltılık, üçleme, otuz ikilik
    const vuruslar = [];
    olculer.forEach((o, no) => { const bilesik = o.alt === 8 && o.ust % 3 === 0 && o.ust > 3, b = bilesik ? 1.5 : 1; for (let t = 0; t < o.boy - 1e-6; t += b) vuruslar.push({ no, t: o.t + t, boy: Math.min(b, o.boy - t), bilesik: b !== 1, adim: 6 }); });
    let i = 0;
    for (const v of vuruslar) {
      const x = []; while (i < l.length && l[i].t < v.t + v.boy - 0.03) { if (l[i].t >= v.t - 0.05) x.push(Math.max(0, l[i].t - v.t) * TIK); i++; }
      const hata = (g) => x.reduce((a, y) => a + Math.abs(y - Math.round(y / g) * g), 0) / (x.length || 1), cakisma = (g) => { const s = [...x].sort((a, b) => a - b); return s.filter((y, k) => k && y - s[k - 1] > 1.6 && Math.round(y / g) === Math.round(s[k - 1] / g)).length; };
      const aday = v.bilesik || v.boy < 0.99 ? [6, 3] : [6, 8, 3], bedel = { 6: 0, 8: 0.35, 3: 0.7 };
      v.adim = aday.reduce((a, g) => (hata(g) + bedel[g] + cakisma(g) * 3 < hata(a) + bedel[a] + cakisma(a) * 3 ? g : a), 6); sapma += hata(v.adim) * x.length;
    }
    const oturt = (t) => { let k = vuruslar.findIndex((v) => t < v.t + v.boy - 0.03); if (k < 0) k = vuruslar.length - 1; const v = vuruslar[k]; return Math.round(v.t * TIK) + Math.min(Math.round(v.boy * TIK), Math.max(0, Math.round(((t - v.t) * TIK) / v.adim) * v.adim)); };
    // Aynı anda başlayanlar tek akor; bir elde tek ses hattı
    const basla = new Map(); l.forEach((n) => { const t = oturt(n.t); if (!basla.has(t)) basla.set(t, []); const k = basla.get(t); if (!k.some((x) => x.midi === n.midi)) k.push(n); });
    const anlar = [...basla.keys()].sort((a, b) => a - b), bitis = Math.round((olculer.at(-1).t + olculer.at(-1).boy) * TIK);
    const parcalar = []; let imlec = Math.round(olculer[0].t * TIK);
    anlar.forEach((t, k) => {
      let akor = basla.get(t).sort((a, b) => a.midi - b.midi);
      while (akor.length > 5 || (akor.length > 1 && akor.at(-1).midi - akor[0].midi > 16)) el === 'sag' ? akor.shift() : akor.pop();
      const sonraki = Math.min(anlar[k + 1] ?? bitis, bitis), istenen = Math.max(...akor.map((n) => n.t + n.sure)); let son2 = Math.min(sonraki, oturt(istenen - 0.01));
      if (akor.some((n) => n.kesik) || son2 <= t || sonraki - son2 <= 8) son2 = son2 <= t || sonraki - son2 <= 8 ? sonraki : son2;
      if (t > imlec) parcalar.push([imlec, t, null]);
      parcalar.push([t, son2, akor]); imlec = son2;
    });
    if (imlec < bitis) parcalar.push([imlec, bitis, null]);
    // Ölçülere ve yazılabilir sürelere böl
    const cikan = olculer.map(() => []);
    const vb = vuruslar.map((v) => ({ b: Math.round(v.t * TIK), s: Math.round((v.t + v.boy) * TIK), ...v })); let vi = 0;
    const adi = (n) => (n.yazi && coz(n.yazi).midi === n.midi ? n.yazi : yazdir(n.midi, anahtar));
    for (const [a, b, akor] of parcalar) {
      let t = a;
      while (t < b) {
        while (vb[vi].s <= t) vi++;
        const v = vb[vi], olcuSon = Math.round((olculer[v.no].t + olculer[v.no].boy) * TIK); let boy, ek;
        if (v.adim === 8 && (t > v.b || b < v.s)) { boy = Math.min(b, v.s) - t; ek = boy >= 24 ? '' : boy >= 16 ? '/uu' : '/u'; }
        else {
          let sinir = Math.min(b, olcuSon); const ic = t - v.b;
          // Vuruşu görünür tut: vuruş ortasından başlayan uzun ses vuruşta bölünür (senkop hariç)
          if (ic && !(ic === 12 && sinir - t === 24 && !v.bilesik)) sinir = Math.min(sinir, v.s);
          const uclu = vb.findIndex((x, k) => k > vi && x.b < sinir && x.adim === 8 && b > x.b && b < x.s); if (uclu >= 0) sinir = Math.min(sinir, vb[uclu].b);
          boy = Object.keys(SURE).map(Number).sort((x, y) => y - x).find((x) => x <= sinir - t && (!v.bilesik || ic || [36, 72, 24, 12, 18, 6, 3].includes(x))) ?? 3; ek = SURE[boy];
        }
        const son3 = t + boy >= b;
        if (!akor) cikan[v.no].push(`-${ek}`);
        else { const parmak = t === a && akor.every((n) => n.parmak) && akor.every((n, k) => !k || (el === 'sag' ? n.parmak > akor[k - 1].parmak : n.parmak < akor[k - 1].parmak)) ? `(${akor.map((n) => n.parmak)})` : ''; cikan[v.no].push(`${akor.map(adi).join('+')}${parmak}${ek}${son3 ? '' : '~'}${son3 && akor.some((n) => n.kesik) ? "'" : ''}`); }
        t += boy;
      }
    }
    return cikan;
  };
  const eller = { sag: yaz('sag'), sol: yaz('sol') };
  const imza = (o) => `${o.ust}/${o.alt}`, isaret = (k) => (k && imza(olculer[k]) !== imza(olculer[k - 1]) ? [`[olcu:${imza(olculer[k])}]`] : []);
  if (sapma / notalar.length > 1.3) uyari.push('Bu dosya canlı çalınarak kaydedilmiş gibi. Nota yazısı karışık çıkabilir, akan notalar görünümü daha rahat olur.');
  const yazi = (l) => l.map((o, k) => [...isaret(k), ...o].join(' ')).join(' | ');
  if (!(tonAdi(anahtar.besli, anahtar.minor) in BESLI)) anahtar = { besli: 0, minor: false };
  return { parca: { ton: tonAdi(anahtar.besli, anahtar.minor), olcu: imza(olculer[0]), hiz: Math.round(Math.max(30, Math.min(240, hiz ?? 100))), ...(eller.sag && { sag: yazi(eller.sag) }), ...(eller.sol && { sol: yazi(eller.sol) }) }, uyari };
}

export function midiKaynagi(m) {
  // En uzun süren hız, parçanın hızı sayılır
  const h = [...m.hizlar].sort((a, b) => a.t - b.t), sure = new Map(); h.forEach((x, i) => { const s = (h[i + 1]?.t ?? m.son) - x.t, k = Math.round(x.hiz); sure.set(k, (sure.get(k) ?? 0) + s); });
  const hiz = [...sure].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 100, t = m.tonlar[0];
  return { izler: m.izler, isaretler: m.olculer, ton: t && (t.besli || t.minor) && Math.abs(t.besli) <= 7 ? { besli: t.besli, minor: t.minor } : null, hiz, son: m.son };
}
