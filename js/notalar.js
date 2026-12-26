// Nota adları, MIDI numaraları ve klavyedeki yerleri. Orta Do = "Do4" = 60.
export const ADLAR = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const YARIM = [0, 2, 4, 5, 7, 9, 11];
const HARF = ['c', 'd', 'e', 'f', 'g', 'a', 'b'];
export const ILK = 36, SON = 96;            // PSR-E373: 61 tuş

export function coz(yazi) {
  const m = /^(Do|Re|Mi|Fa|Sol|La|Si)(#|b)?(\d)$/.exec(yazi);
  if (!m) throw new Error(`Nota anlaşılmadı: ${yazi}`);
  const derece = ADLAR.indexOf(m[1]), oktav = Number(m[3]);
  const isaret = m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0;
  return { midi: (oktav + 1) * 12 + YARIM[derece] + isaret, derece, oktav, isaret, sira: oktav * 7 + derece, ad: m[1], vex: `${HARF[derece]}${m[2] ?? ''}/${oktav}` };
}
export const midi = (yazi) => coz(yazi).midi;
export const siyahMi = (n) => [1, 3, 6, 8, 10].includes(n % 12);

// Siyah tuşlar soldaki beyazın diyeziyle adlandırılır.
export function ad(n) {
  const p = n % 12;
  const i = YARIM.indexOf(p);
  return i >= 0 ? ADLAR[i] : `${ADLAR[YARIM.indexOf(p - 1)]} diyez`;
}
// Kâğıtta yazdığı gibi: Sib4 -> "Si bemol" (tuş olarak La diyez ile aynı).
export function yaziAdi(yazi) { const n = coz(yazi); return n.ad + (n.isaret > 0 ? ' diyez' : n.isaret < 0 ? ' bemol' : ''); }
// Dizekteki basamak: her beyaz tuş bir basamak.
export function sira(n) {
  const taban = siyahMi(n) ? n - 1 : n;
  return (Math.floor(taban / 12) - 1) * 7 + YARIM.indexOf(taban % 12);
}
export function aralik(bas, son) {
  const liste = [];
  for (let n = bas; n <= son; n++) liste.push(n);
  return liste;
}
