// Hesaplar ve ilerleme. Yalnızca bu cihazda saklanır; başka cihaza yedek dosyasıyla taşınır.
const BOS = () => ({ surum: 2, biten: {}, okuma: {}, takilan: {}, okumaSeviyesi: 1, begeni: [], listeler: [], calinan: {}, sure: {}, gorunum: {} });
let kasa = null, veri = null;
let cihaz = { profiller: [], son: null, ayar: { ses: 'piyano', uyariSesi: true, gecikme: 0 } };

const ac = () => new Promise((tamam, hata) => {
  const i = indexedDB.open('piyano-egitim', 1);
  i.onupgradeneeded = () => i.result.createObjectStore('kayit');
  i.onsuccess = () => tamam(i.result); i.onerror = () => hata(i.error);
});
const oku = (k) => new Promise((t, h) => { if (!kasa) return t(undefined); const i = kasa.transaction('kayit').objectStore('kayit').get(k); i.onsuccess = () => t(i.result); i.onerror = () => h(i.error); });
const koy = (k, d) => kasa?.transaction('kayit', 'readwrite').objectStore('kayit').put(d, k);
const sil = (k) => kasa?.transaction('kayit', 'readwrite').objectStore('kayit').delete(k);
const yaz = () => { if (cihaz.son) koy(`profil:${cihaz.son}`, veri); };
const cihazYaz = () => koy('cihaz', cihaz);

export async function yukle() {
  try {
    kasa = await ac();
    const c = await oku('cihaz');
    if (c) cihaz = { ...cihaz, ...c, ayar: { ...cihaz.ayar, ...c.ayar } };
    if (cihaz.son) veri = { ...BOS(), ...(await oku(`profil:${cihaz.son}`)) };
    navigator.storage?.persist?.();
  } catch { kasa = null; }
}
export const profiller = () => cihaz.profiller;
export const profil = () => cihaz.profiller.find((p) => p.id === cihaz.son);
export async function profilAc(id) { veri = { ...BOS(), ...(await oku(`profil:${id}`)) }; cihaz.son = id; cihazYaz(); }
export function profilEkle(ad, kayit) {
  const id = crypto.randomUUID();
  cihaz.profiller = [...cihaz.profiller, { id, ad }]; cihaz.son = id; veri = { ...BOS(), ...kayit };
  cihazYaz(); yaz(); return id;
}
export function profilSil(id) {
  cihaz.profiller = cihaz.profiller.filter((p) => p.id !== id); sil(`profil:${id}`);
  if (cihaz.son === id) { cihaz.son = null; veri = null; }
  cihazYaz();
}
export async function profilOzeti(id) { return Object.keys((id === cihaz.son ? veri : await oku(`profil:${id}`))?.biten ?? {}).length; }
export const yedek = (sarkilar = []) => JSON.stringify({ tur: 'piyano-yedek', ad: profil().ad, veri, sarkilar });
export function yedekYukle(yazi) {
  const y = JSON.parse(yazi);
  if (y?.tur !== 'piyano-yedek' || typeof y.ad !== 'string' || typeof y.veri?.biten !== 'object') throw new Error('Bu bir piyano yedeği değil.');
  const bos = BOS(), kayit = {};
  for (const k of Object.keys(bos)) if (y.veri[k] != null && typeof y.veri[k] === typeof bos[k] && Array.isArray(y.veri[k]) === Array.isArray(bos[k])) kayit[k] = y.veri[k];
  profilEkle(y.ad.slice(0, 24), kayit);
  return Array.isArray(y.sarkilar) ? y.sarkilar : [];
}
export const ayar = () => cihaz.ayar;
export function ayarla(d) { cihaz.ayar = { ...cihaz.ayar, ...d }; cihazYaz(); }

export const biten = (id) => Boolean(veri?.biten[id]);
export function dersBitti(id) { veri.biten[id] = Date.now(); yaz(); }
export const okumaGecmisi = () => veri.okuma;
export function okumaYaz(gecmis) { veri.okuma = gecmis; yaz(); }
export const okumaSeviyesi = () => veri.okumaSeviyesi;
export function okumaSeviyesiYaz(s) { veri.okumaSeviyesi = s; yaz(); }
// Takıldığın ölçüler: ısınmada yeniden gelir, iki kez temiz çalınca listeden çıkar.
export function takildi(anahtar, olcu) { veri.takilan[`${anahtar}:${olcu}`] = 2; yaz(); }
export function temizCaldi(anahtar, olcu) { const k = `${anahtar}:${olcu}`; if (veri.takilan[k] && --veri.takilan[k] <= 0) delete veri.takilan[k]; yaz(); }
export const takilanlar = () => Object.keys(veri.takilan).map((k) => { const [ders, adim, olcu] = k.split(':'); return { ders, adim: Number(adim), olcu: Number(olcu) }; });

// Kişiye özel kayıtlar: beğeniler, listeler, çalınan şarkılar, görünüm
export const kisi = () => veri ?? BOS();
export function kisiYaz(degisen) { if (!veri) return; Object.assign(veri, degisen); yaz(); }

// Cihazın ortak deposu (şarkılar ve ortak kitaplık ayarı)
export const depoOku = oku;
export const depoSil = sil;
export const depoYaz = (k, d) => new Promise((t, h) => { if (!kasa) return h(new Error('Bu tarayıcıda kayıt yapılamıyor.')); const i = kasa.transaction('kayit', 'readwrite'); i.objectStore('kayit').put(d, k); i.oncomplete = () => t(); i.onerror = i.onabort = () => h(new Error('Tablette yer kalmamış olabilir, kaydedilemedi.')); });
export const depoListe = (onek) => new Promise((t, h) => { if (!kasa) return t([]); const i = kasa.transaction('kayit').objectStore('kayit').getAll(IDBKeyRange.bound(onek, onek + '\uffff')); i.onsuccess = () => t(i.result); i.onerror = () => h(i.error); });
