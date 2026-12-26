// Ekrandan bağımsız: basılan tuşu beklenenle karşılaştırır.
import { ad, sira, siyahMi } from './notalar.js';

const SAYI = ['', 'bir', 'iki', 'üç', 'dört', 'beş', 'altı', 'yedi'];


// Yönelme eki: Do'ya, Sol'e...
export function ya(isim) {
  const diyez = / diyez$/.test(isim);
  const ek = { Do: 'ya', Re: 'ye', Mi: 'ye', Fa: 'ya', Sol: 'e', La: 'ya', Si: 'ye' }[isim];
  return diyez ? isim + 'e' : ek ? isim + '\'' + ek : isim;
}

export function yanlisTarifi(beklenen, basilan, hedef = ad(beklenen)) {
  if (beklenen === basilan) return '';
  if (beklenen % 12 === basilan % 12) {
    return `Bu da ${hedef}, ama aranan ${beklenen > basilan ? 'daha sağda' : 'daha solda'}.`;
  }
  const yon = beklenen > basilan ? 'sağında' : 'solunda';
  if (siyahMi(basilan) && !siyahMi(beklenen)) return `Siyah tuşa bastın. ${hedef} beyaz tuş, onun ${yon}.`;
  const fark = Math.abs(sira(beklenen) - sira(basilan));
  if (siyahMi(beklenen) || fark === 0) return `${ya(ad(basilan))} bastın. ${hedef} onun ${yon}.`;
  if (fark === 1) return `${ya(ad(basilan))} bastın. ${hedef} onun hemen ${yon}.`;
  if (fark <= 7) return `${ya(ad(basilan))} bastın. ${hedef} ${SAYI[fark]} tuş ${beklenen > basilan ? 'sağda' : 'solda'}.`;
  return `${ya(ad(basilan))} bastın. ${hedef} epey ${beklenen > basilan ? 'sağda' : 'solda'}.`;
}

// Bekleyen mod: sıradaki nota ya da akor çalınana kadar ilerlemez.
export class BekleyenCalisma {
  constructor(olaylar) {
    this.olaylar = olaylar.map((o) => [].concat(o));
    this.konum = 0;
    this.tutulan = new Set();
    this.hatalar = [];
  }
  get bitti() { return this.konum >= this.olaylar.length; }
  get beklenen() { return this.olaylar[this.konum] ?? []; }
  bas(n) {
    if (this.bitti) return { tur: 'bos' };
    if (!this.beklenen.includes(n)) {
      const kalan = this.beklenen.filter((b) => !this.tutulan.has(b));
      const hedef = kalan.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a), kalan[0] ?? this.beklenen[0]);
      this.hatalar.push({ konum: this.konum, beklenen: hedef, basilan: n });
      return { tur: 'yanlis', hedef, konum: this.konum };
    }
    this.tutulan.add(n);
    if (!this.beklenen.every((b) => this.tutulan.has(b))) return { tur: 'kismi', konum: this.konum };
    const konum = this.konum++;
    this.tutulan.clear();                    // aynı nota yeniden basılmalı
    return { tur: this.bitti ? 'bitti' : 'dogru', konum };
  }
  birak(n) { this.tutulan.delete(n); }
}

// "Bütün Do'ları bul" gibi sırasız aramalar. Her grup bütün tuşlarına basılınca tamamlanır.
export class Arama {
  constructor(gruplar, yeter = gruplar.length) {
    this.gruplar = gruplar.map((g) => new Set([].concat(g)));
    this.yeter = yeter;
    this.bulunan = new Set();
  }
  get tamam() { return this.gruplar.filter((g) => [...g].every((n) => this.bulunan.has(n))).length; }
  get bitti() { return this.tamam >= this.yeter; }
  bas(n) {
    if (this.bitti) return { tur: 'bos' };
    if (!this.gruplar.some((g) => g.has(n))) return { tur: 'yanlis' };
    if (this.bulunan.has(n)) return { tur: 'tekrar' };
    this.bulunan.add(n);
    return { tur: this.bitti ? 'bitti' : 'dogru' };
  }
}

// Nota okumada zorlanılan notalar daha sık gelir.
// gecmis: { [midi]: { dogru, yanlis, sure } }, sure = ortalama milisaniye
export function agirlik(kayit) {
  if (!kayit) return 2;
  const deneme = kayit.dogru + kayit.yanlis;
  const hataOrani = deneme ? kayit.yanlis / deneme : 0;
  const yavaslik = Math.min(2, Math.max(0, ((kayit.sure ?? 0) - 1500) / 1500));
  return 1 + 4 * hataOrani + yavaslik;
}
export function satirSec(notalar, gecmis, adet, rastgele = Math.random) {
  const satir = [];
  while (satir.length < adet) {
    const adaylar = notalar.length > 1 ? notalar.filter((n) => n !== satir.at(-1)) : notalar;
    let pay = rastgele() * adaylar.reduce((t, n) => t + agirlik(gecmis[n]), 0);
    satir.push(adaylar.find((n) => (pay -= agirlik(gecmis[n])) < 0) ?? adaylar.at(-1));
  }
  return satir;
}
export function okumaKaydet(gecmis, n, ilkDenemede, sure) {
  const k = gecmis[n] ?? { dogru: 0, yanlis: 0, sure: 0 };
  // Uzun aralar (telefon çaldı, su aldın) ortalamayı bozmasın.
  const s = Math.min(sure, 10000);
  const adet = k.dogru + k.yanlis;
  return { ...gecmis, [n]: { dogru: k.dogru + (ilkDenemede ? 1 : 0), yanlis: k.yanlis + (ilkDenemede ? 0 : 1), sure: adet ? k.sure * 0.7 + s * 0.3 : s } };
}

// Ritim modu: her basışı vuruşuyla karşılaştırır. Zamanlar milisaniye, 0 = ilk vuruş.
export class RitimHakemi {
  constructor(liste, vurusMs) {
    this.vurusMs = vurusMs;
    this.pencere = Math.min(420, Math.max(150, vurusMs * 0.45));
    this.tolerans = Math.max(85, vurusMs * 0.16);
    this.gruplar = liste.map((g) => ({ g, an: g.t * vurusMs, kalan: new Set(g.notalar), sapma: [], hal: null }));
    this.yanlis = []; this.kisa = 0; this.tutulan = new Map();
  }
  bas(n, an) {
    let en = null;
    for (const k of this.gruplar) {
      if (k.hal === 'kacti' || !(k.kalan.has(n) || k.kalan.has(-1))) continue;
      const s = an - k.an;
      if (Math.abs(s) <= this.pencere && (!en || Math.abs(s) < Math.abs(an - en.an))) en = k;
    }
    if (!en) {
      const yakin = this.gruplar.reduce((a, b) => (Math.abs(b.an - an) < Math.abs(a.an - an) ? b : a));
      this.yanlis.push({ olcu: yakin.g.olcu, basilan: n }); return { tur: 'yanlis', grup: yakin.g };
    }
    en.kalan.delete(en.kalan.has(n) ? n : -1); en.sapma.push(an - en.an);
    const parca = en.g.parcalar?.find((p) => p.olay.notalar.some((x) => x.midi === n || x.midi === -1));
    if (parca) this.tutulan.set(n, { bitis: en.an + parca.sure * this.vurusMs, bas: an, sure: parca.sure });
    if (en.kalan.size) return { tur: 'kismi', grup: en.g };
    const ort = en.sapma.reduce((a, b) => a + b, 0) / en.sapma.length;
    en.hal = ort < -this.tolerans ? 'erken' : ort > this.tolerans ? 'gec' : 'tam';
    return { tur: en.hal, grup: en.g, sapma: ort };
  }
  birak(n, an) {
    const t = this.tutulan.get(n); if (!t) return;
    this.tutulan.delete(n);
    if (t.sure >= 2 && an - t.bas < t.sure * this.vurusMs * 0.5) this.kisa++;
  }
  // Penceresi kapanan ama basılmayan notalar
  gecen(an) {
    const l = this.gruplar.filter((k) => !k.hal && an > k.an + this.pencere);
    l.forEach((k) => { k.hal = 'kacti'; }); return l.map((k) => k.g);
  }
  ozet() {
    const say = (h) => this.gruplar.filter((k) => k.hal === h).length;
    const sapmalar = this.gruplar.filter((k) => k.sapma.length).map((k) => k.sapma.reduce((a, b) => a + b, 0) / k.sapma.length);
    const olculer = {};
    const ekle = (o) => { olculer[o] = (olculer[o] ?? 0) + 1; };
    this.gruplar.forEach((k) => { if (k.hal !== 'tam') ekle(k.g.olcu); }); this.yanlis.forEach((y) => ekle(y.olcu));
    const toplam = this.gruplar.length, tam = say('tam');
    return { toplam, tam, erken: say('erken'), gec: say('gec'), kacti: this.gruplar.filter((k) => !k.hal || k.hal === 'kacti').length, yanlis: this.yanlis.length, kisa: this.kisa,
      oran: Math.max(0, (tam - this.yanlis.length * 0.5) / toplam), ortalama: sapmalar.length ? sapmalar.reduce((a, b) => a + b, 0) / sapmalar.length : 0, zorOlcu: enCok(olculer) };
  }
}
export function enCok(sayilar, enAz = 2) {
  const [k, s] = Object.entries(sayilar).sort((a, b) => b[1] - a[1])[0] ?? [];
  return s >= enAz ? Number(k) : null;
}

// Kâğıttan çalma: durdurmaz, atlanan notayı fark edip yeniden yetişir.
export class SessizTakip {
  constructor(liste) { this.liste = liste; this.konum = 0; this.kalan = new Set(liste[0]?.notalar); this.atlanan = []; this.yanlis = []; }
  get bitti() { return this.konum >= this.liste.length; }
  #ilerle() { this.konum++; this.kalan = new Set(this.liste[this.konum]?.notalar); }
  bas(n) {
    if (this.bitti) return;
    if (this.kalan.has(n)) { this.kalan.delete(n); if (!this.kalan.size) this.#ilerle(); return; }
    for (let i = 1; i <= 2; i++) if (this.liste[this.konum + i]?.notalar.includes(n)) {
      while (i--) { this.atlanan.push(this.liste[this.konum]); this.#ilerle(); }
      this.bas(n); return;
    }
    this.yanlis.push({ grup: this.liste[this.konum], basilan: n });
  }
  bitir() { while (!this.bitti) { this.atlanan.push(this.liste[this.konum]); this.#ilerle(); } }
}
