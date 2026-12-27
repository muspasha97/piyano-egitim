// Ortak kitaplık: şarkılar özel bir GitHub deposunda durur, anahtarı olan cihazlar aynı şarkıları görür.
// Anahtar yalnızca bu cihazda saklanır; yedeğe ve şarkı linklerine girmez.
import { depoOku, depoSil, depoYaz } from './ilerleme.js';
import { benimkiler, degisince, sarkiKaydet, sarkiSil } from './kutuphane.js';

const API = 'https://api.github.com';
let o = null, calisan = null, yeniden = false, saat, hal = { tur: 'kapali' };
export const ortakHal = () => ({ ...hal, depo: o?.depo, son: o?.son });
const bildir = (h) => { hal = h; dispatchEvent(new Event('ortak')); };
const kaydet = () => depoYaz('ortak', o).catch(() => {});

async function iste(yol, { yontem = 'GET', govde, ham = false } = {}, k = o) {
  let y; try {
    y = await fetch(`${API}/repos/${k.depo}${yol}`, { method: yontem, cache: 'no-store', headers: { authorization: `Bearer ${k.anahtar}`, accept: ham ? 'application/vnd.github.raw+json' : 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' }, ...(govde && { body: JSON.stringify(govde) }) });
  } catch { throw Object.assign(new Error('İnternet yok. Bağlanınca kendiliğinden eşitlenir.'), { kod: 0 }); }
  if (!y.ok) throw Object.assign(new Error({ 401: 'Anahtar geçersiz ya da süresi dolmuş.', 403: 'Anahtarın bu kitaplığa yazma izni yok.', 404: 'Kitaplık bulunamadı ya da anahtar onu görmüyor.' }[y.status] ?? `GitHub yanıt vermedi (${y.status}).`), { kod: y.status });
  return y.status === 204 ? null : y.json();
}
const gecerliDepo = (d) => /^[\w.-]{1,39}\/[\w.-]{1,100}$/.test(d), gecerliAnahtar = (a) => /^[\w-]{20,255}$/.test(a);
const b64 = (yazi) => { let s = ''; new TextEncoder().encode(yazi).forEach((b) => { s += String.fromCharCode(b); }); return btoa(s); };
const YOL = (id) => `/contents/sarkilar/${id}.json`;

export async function ortakYukle() {
  o = (await depoOku('ortak')) ?? null; if (o) hal = { tur: 'hazir' };
  degisince((tur, id) => { if (!o) return; if (tur === 'yaz') { o.kirli = [...new Set([...o.kirli, id])]; o.silinen = o.silinen.filter((x) => x !== id); } else { o.kirli = o.kirli.filter((x) => x !== id); if (o.esler[id]) o.silinen = [...new Set([...o.silinen, id])]; } kaydet(); clearTimeout(saat); saat = setTimeout(esitle, 1200); });
  addEventListener('online', esitle); document.addEventListener('visibilitychange', () => { if (!document.hidden) esitle(); });
  esitle();
}
export async function katil(depo, anahtar) {
  depo = String(depo).trim(); anahtar = String(anahtar).trim();
  if (!gecerliDepo(depo)) throw new Error('Kitaplık adı “kullanıcı/depo” biçiminde olmalı.');
  if (!gecerliAnahtar(anahtar)) throw new Error('Anahtar eksik ya da yanlış kopyalanmış.');
  const yeni = { depo, anahtar, esler: {}, kirli: [], silinen: [], son: null }, bilgi = await iste('', {}, yeni);
  if (!bilgi.private) throw new Error('Bu depo herkese açık. Şarkılar için özel (private) bir depo gerekir.');
  o = yeni; await kaydet(); await esitle(); if (hal.tur === 'hata') { const m = hal.mesaj; ayril(); throw new Error(m); }
}
export function ayril() { o = null; depoSil('ortak'); bildir({ tur: 'kapali' }); }
export const davet = () => ({ d: o.depo, a: o.anahtar });

export function esitle() {
  if (!o) return Promise.resolve();
  if (calisan) { yeniden = true; return calisan; }
  bildir({ tur: 'calisiyor' });
  calisan = tur().then(() => { if (o) { o.son = Date.now(); kaydet(); bildir({ tur: 'hazir' }); } }, (e) => { if (o) bildir({ tur: 'hata', mesaj: e.message }); })
    .finally(() => { calisan = null; if (yeniden) { yeniden = false; esitle(); } });
  return calisan;
}
async function tur() {
  const k = o; let uzak = {};
  try { for (const d of await iste('/contents/sarkilar')) if (d.type === 'file' && /^[a-z0-9-]{4,40}\.json$/.test(d.name)) uzak[d.name.slice(0, -5)] = d.sha; } catch (e) { if (e.kod !== 404) throw e; await iste(''); uzak = {}; }
  for (const id of [...k.silinen]) { if (uzak[id]) { await iste(YOL(id), { yontem: 'DELETE', govde: { message: 'Şarkı silindi', sha: uzak[id] } }).catch((e) => { if (e.kod !== 404) throw e; }); delete uzak[id]; } delete k.esler[id]; k.silinen = k.silinen.filter((x) => x !== id); kaydet(); }
  for (const s of [...benimkiler()]) {
    const id = s.id, kirli = k.kirli.includes(id);
    if (!kirli && k.esler[id] && !uzak[id]) { delete k.esler[id]; sarkiSil(id, { uzaktan: true }); continue; }   // öbür cihazda silinmiş
    if (!kirli && (uzak[id] || k.esler[id])) continue;
    k.kirli = k.kirli.filter((x) => x !== id);
    try { const y = await iste(YOL(id), { yontem: 'PUT', govde: { message: uzak[id] ? 'Şarkı güncellendi' : 'Şarkı eklendi', content: b64(JSON.stringify(s)), ...(uzak[id] && { sha: uzak[id] }) } }); uzak[id] = k.esler[id] = y.content.sha; } catch (e) { k.kirli = [...new Set([...k.kirli, id])]; kaydet(); if (e.kod === 409 || e.kod === 422) { yeniden = true; continue; } throw e; }
    kaydet();
  }
  const var_ = new Set(benimkiler().map((s) => s.id));
  for (const [id, sha] of Object.entries(uzak)) {
    if ((k.esler[id] === sha && var_.has(id)) || k.kirli.includes(id)) continue;
    let ham; try { ham = await iste(YOL(id), { ham: true }); } catch (e) { if (e.kod === 404) continue; throw e; }
    try { if (o === k) await sarkiKaydet({ ...ham, id }, { uzaktan: true }); } catch { /* bozuk kayıt: atla, öbürlerini engellemesin */ }
    k.esler[id] = sha; kaydet();
  }
}
