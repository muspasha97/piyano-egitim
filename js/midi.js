// Piyanoyla konuşur. Ekrandaki klavye de aynı yoldan geçer, dersler farkı bilmez.
const dinleyen = { bas: new Set(), birak: new Set(), durum: new Set() };
const basili = new Map();
let erisim = null;

// Elle çalınan sesler ilk üç kanaldan bekleniyor; otomatik eşlik üst kanalları kullanır.
const EL_KANALLARI = 3;

export function mesajCoz(veri) {
  if (!veri?.length || veri[0] >= 0xf0) return null;
  const komut = veri[0] & 0xf0, kanal = veri[0] & 0x0f;
  if (komut === 0x90 && veri[2] > 0) return { tur: 'bas', kanal, nota: veri[1], siddet: veri[2] };
  if (komut === 0x80 || komut === 0x90) return { tur: 'birak', kanal, nota: veri[1] };
  if (komut === 0xb0 && veri[1] === 64) return { tur: 'pedal', kanal, basili: veri[2] >= 64 };
  return null;
}

export function dinle(tur, islev) { dinleyen[tur].add(islev); return () => dinleyen[tur].delete(islev); }
const yay = (tur, ...bilgi) => [...dinleyen[tur]].forEach((f) => f(...bilgi));

export function bas(nota, siddet = 80, kaynak = 'ekran', an = performance.now()) {
  // Çift ses (Dual) aynı tuşu iki kanaldan yollayabilir; tek basış say.
  const kim = basili.get(nota) ?? new Set();
  kim.add(kaynak); basili.set(nota, kim);
  if (kim.size === 1) yay('bas', nota, siddet, kaynak, an);
}
export function birak(nota, kaynak = 'ekran') {
  const kim = basili.get(nota);
  if (!kim?.delete(kaynak) || kim.size) return;
  basili.delete(nota); yay('birak', nota, kaynak);
}
function hepsiniBirak(onek) {
  for (const [nota, kim] of [...basili]) for (const k of [...kim]) if (k.startsWith(onek)) birak(nota, k);
}

const acik = (kapilar) => [...kapilar.values()].filter((k) => k.state === 'connected' && !/through/i.test(k.name ?? ''));
export function durum() {
  if (!('requestMIDIAccess' in navigator)) return { hal: 'desteksiz' };
  if (!erisim) return { hal: 'izinsiz' };
  const giris = acik(erisim.inputs)[0];
  return giris ? { hal: 'bagli', ad: giris.name || 'Piyano' } : { hal: 'yok' };
}
function yenile() {
  for (const g of erisim.inputs.values()) {
    g.onmidimessage = (olay) => {
      const m = mesajCoz(olay.data);
      if (!m || m.kanal >= EL_KANALLARI) return;
      const kaynak = `piyano:${m.kanal}`;
      if (m.tur === 'bas') bas(m.nota, m.siddet, kaynak, olay.timeStamp || performance.now());
      if (m.tur === 'birak') birak(m.nota, kaynak);
    };
  }
  if (!acik(erisim.inputs).length) hepsiniBirak('piyano');   // kablo çıktıysa tuş takılı kalmasın
  yay('durum', durum());
}
export async function baglan() {
  if (!('requestMIDIAccess' in navigator)) { yay('durum', durum()); return durum(); }
  try {
    erisim = await navigator.requestMIDIAccess({ sysex: false });
    erisim.onstatechange = yenile;
    yenile();
  } catch { yay('durum', { hal: 'reddedildi' }); return { hal: 'reddedildi' }; }
  return durum();
}
export async function izinliyseBaglan() {
  try { if ((await navigator.permissions.query({ name: 'midi' })).state === 'granted') await baglan(); } catch { /* sorulamıyorsa düğmeyi bekle */ }
}
export function gonder(nota, siddet, { kanal = 0, an } = {}) {
  const cikis = erisim && acik(erisim.outputs)[0];
  if (!cikis) return false;
  cikis.send(siddet ? [0x90 | kanal, nota, siddet] : [0x80 | kanal, nota, 0], an);
  return true;
}
