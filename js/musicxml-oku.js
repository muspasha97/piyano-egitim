// MusicXML (.musicxml, .xml, .mxl) okur. Nota adlarını, elleri ve parmakları dosyadaki gibi alır.
const SINIR = 30e6;

// .mxl sıkıştırılmış bir paket: içinden nota dosyasını çıkarır.
export async function mxlAc(bayt) {
  const v = new DataView(bayt.buffer, bayt.byteOffset, bayt.byteLength), dosyalar = new Map();
  let s = v.byteLength - 22; while (s >= 0 && v.getUint32(s, true) !== 0x06054b50) s--;
  if (s < 0) throw new Error('Paket açılamadı.');
  let p = v.getUint32(s + 16, true);
  for (let i = v.getUint16(s + 10, true); i > 0; i--) {
    const adBoy = v.getUint16(p + 28, true), ad = new TextDecoder().decode(bayt.subarray(p + 46, p + 46 + adBoy));
    dosyalar.set(ad, { tur: v.getUint16(p + 10, true), boy: v.getUint32(p + 20, true), yer: v.getUint32(p + 42, true) });
    p += 46 + adBoy + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  const cikar = async (ad) => {
    const d = dosyalar.get(ad); if (!d) throw new Error('Paketin içinde nota bulunamadı.');
    const bas = d.yer + 30 + v.getUint16(d.yer + 26, true) + v.getUint16(d.yer + 28, true), ham = bayt.subarray(bas, bas + d.boy);
    if (d.tur === 0) return new TextDecoder().decode(ham);
    const okur = new Blob([ham]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parca = []; let toplam = 0;
    for (;;) { const { done, value } = await okur.read(); if (done) break; toplam += value.length; if (toplam > SINIR) { okur.cancel(); throw new Error('Dosya çok büyük.'); } parca.push(value); }
    return new Blob(parca).text();
  };
  let ad = [...dosyalar.keys()].find((a) => /\.(musicxml|xml)$/i.test(a) && !a.startsWith('META-INF'));
  if (dosyalar.has('META-INF/container.xml')) ad = xmlCoz(await cikar('META-INF/container.xml')).querySelector('rootfile')?.getAttribute('full-path') ?? ad;
  return cikar(ad);
}
export function xmlCoz(yazi) {
  const d = new DOMParser().parseFromString(yazi, 'application/xml');
  if (d.querySelector('parsererror')) throw new Error('Dosya bozuk görünüyor.');
  return d;
}

const ADIM = { C: ['Do', 0], D: ['Re', 2], E: ['Mi', 4], F: ['Fa', 5], G: ['Sol', 7], A: ['La', 9], B: ['Si', 11] };
const metin = (e, s) => e?.querySelector(s)?.textContent.trim() ?? '';
const cocuk = (e, ad) => [...e.children].filter((c) => c.tagName === ad);
const ilk = (e, ad) => cocuk(e, ad)[0];

// Tekrarları ve dolapları açıp ölçülerin çalınma sırasını verir.
export function calmaSirasi(olculer) {
  const sira = []; let bas = 0, kez = 1;
  for (let i = 0; i < olculer.length && sira.length < 2000; i++) {
    const o = olculer[i];
    if (o.ileri && i !== bas) { bas = i; kez = 1; }
    if (!o.dolap && olculer[i - 1]?.dolap && kez > 1) { bas = i; kez = 1; }   // dolaplar bitti
    if (o.dolap && !o.dolap.includes(kez)) continue;
    sira.push(i);
    if (o.geri) { if (kez < o.geri) { kez++; i = bas - 1; } else { bas = i + 1; kez = 1; } }
  }
  return sira;
}

export function musicxmlOku(belge) {
  const kok = belge.documentElement;
  if (kok.tagName !== 'score-partwise') throw new Error(kok.tagName === 'score-timewise' ? 'Bu MusicXML türü desteklenmiyor.' : 'Bu bir nota dosyası değil.');
  const adlar = new Map([...belge.querySelectorAll('part-list score-part')].map((p) => [p.getAttribute('id'), metin(p, 'part-name')]));
  const partiler = cocuk(kok, 'part').map((parti) => {
    let bolum = 1, ust = 4, alt = 4, dolap = null, kaydir = 0;
    const p = { ad: adlar.get(parti.getAttribute('id')) ?? '', olculer: [], ton: null, hiz: null, dizek: 1 };
    for (const m of cocuk(parti, 'measure')) {
      let t = 0, enSon = 0, onceki = 0; const o = { ust, alt, notalar: [], ileri: false, geri: 0, dolap: null };
      for (const e of m.children) {
        if (e.tagName === 'attributes') {
          bolum = Number(metin(e, 'divisions')) || bolum; p.dizek = Math.max(p.dizek, Number(metin(e, 'staves')) || 1);
          const k = ilk(e, 'key'); if (k && !p.ton) p.ton = { besli: Number(metin(k, 'fifths')) || 0, minor: metin(k, 'mode') === 'minor' };
          const z = ilk(e, 'time'); if (z && Number(metin(z, 'beats'))) { ust = Number(metin(z, 'beats')); alt = Number(metin(z, 'beat-type')); o.ust = ust; o.alt = alt; }
          const c = ilk(e, 'transpose'); if (c) kaydir = (Number(metin(c, 'chromatic')) || 0) + 12 * (Number(metin(c, 'octave-change')) || 0);
        } else if (e.tagName === 'backup') t -= Number(metin(e, 'duration')) / bolum;
        else if (e.tagName === 'forward') { t += Number(metin(e, 'duration')) / bolum; enSon = Math.max(enSon, t); }
        else if (e.tagName === 'direction' || e.tagName === 'sound') {
          const s = Number((e.tagName === 'sound' ? e : e.querySelector('sound[tempo]'))?.getAttribute('tempo')); if (s && !p.hiz) p.hiz = s;
          const pm = metin(e, 'per-minute'); if (!p.hiz && Number(pm)) p.hiz = Number(pm) * ({ half: 2, eighth: 0.5 }[metin(e, 'beat-unit')] ?? 1) * (e.querySelector('beat-unit-dot') ? 1.5 : 1);
        } else if (e.tagName === 'barline') {
          const r = ilk(e, 'repeat'), d = ilk(e, 'ending');
          if (r?.getAttribute('direction') === 'forward') o.ileri = true;
          if (r?.getAttribute('direction') === 'backward') o.geri = Number(r.getAttribute('times')) || 2;
          if (d?.getAttribute('type') === 'start') dolap = (d.getAttribute('number') ?? '1').split(/[ ,]+/).map(Number);
          if (dolap) o.dolap = dolap;
          if (d && d.getAttribute('type') !== 'start') dolap = null;
        } else if (e.tagName === 'note') {
          if (ilk(e, 'grace') || ilk(e, 'cue')) continue;
          const sure = Number(metin(e, 'duration')) / bolum || 0, akor = Boolean(ilk(e, 'chord')), bas = akor ? onceki : t, y = ilk(e, 'pitch');
          if (y) {
            const [ad, yarim] = ADIM[metin(y, 'step')], fark = Math.round(Number(metin(y, 'alter')) || 0), okt = Number(metin(y, 'octave'));
            const bagli = cocuk(e, 'tie').map((x) => x.getAttribute('type')), parmak = Number(e.querySelector('fingering')?.textContent);
            o.notalar.push({ t: bas, sure, midi: (okt + 1) * 12 + yarim + fark + kaydir, dizek: Number(metin(e, 'staff')) || 1, yazi: !kaydir && Math.abs(fark) <= 1 ? `${ad}${fark > 0 ? '#' : fark < 0 ? 'b' : ''}${okt}` : null,
              bagBas: bagli.includes('start'), bagSon: bagli.includes('stop'), kesik: Boolean(e.querySelector('articulations > staccato')), ...(parmak >= 1 && parmak <= 5 && { parmak }) });
          }
          if (!akor) { onceki = t; t += sure; enSon = Math.max(enSon, t); }
        }
      }
      if (dolap) o.dolap = dolap;
      o.boy = enSon || (ust * 4) / alt; p.olculer.push(o);
    }
    return p;
  });
  if (!partiler.length || !partiler[0].olculer.length) throw new Error('Bu dosyada ölçü bulunamadı.');
  // Partileri tek zaman çizgisine diz
  const birinci = partiler[0], sira = calmaSirasi(birinci.olculer), izler = [], olculer = []; let t0 = 0; const baslar = [];
  sira.forEach((no) => { const o = birinci.olculer[no], boy = Math.max(...partiler.map((p) => (p.olculer[no]?.notalar.length ? p.olculer[no].boy : 0)), 0) || o.boy; baslar.push([no, t0]); olculer.push({ t: t0, ust: o.ust, alt: o.alt, boy }); t0 += boy; });
  partiler.forEach((p) => {
    for (let d = 1; d <= p.dizek; d++) {
      const notalar = [], acik = new Map();
      for (const [no, b] of baslar) for (const n of [...(p.olculer[no]?.notalar ?? [])].sort((x, y) => x.t - y.t)) {
        if (n.dizek !== d) continue;
        const a = n.bagSon && acik.get(n.midi);
        if (a && Math.abs(a.t + a.sure - (b + n.t)) < 0.02) { a.sure += n.sure; if (!n.bagBas) acik.delete(n.midi); continue; }
        const y = { t: b + n.t, sure: n.sure, midi: n.midi, ...(n.yazi && { yazi: n.yazi }), ...(n.parmak && { parmak: n.parmak }), ...(n.kesik && { kesik: true }) };
        notalar.push(y); if (n.bagBas) acik.set(n.midi, y);
      }
      if (notalar.length) izler.push({ ad: p.ad, dizek: d, dizekSayisi: p.dizek, notalar });
    }
  });
  if (!izler.length) throw new Error('Bu dosyada çalınacak nota yok.');
  const besteci = [...belge.querySelectorAll('identification > creator')].find((c) => c.getAttribute('type') === 'composer')?.textContent.trim() ?? '';
  return { ad: metin(belge, 'work > work-title') || metin(belge, 'movement-title'), besteci, izler, olculer, ton: birinci.ton, hiz: partiler.find((p) => p.hiz)?.hiz ?? null, son: t0 };
}
