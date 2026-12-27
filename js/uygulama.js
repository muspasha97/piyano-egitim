import { klavyeKur } from './klavye.js';
import { dinle, izinliyseBaglan } from './midi.js';
import { sesBas, sesBirak } from './ses.js';
import { kisi, kisiYaz, profil, yukle } from './ilerleme.js';
import { mufredatYukle, dersBul } from './mufredat.js';
import { derslerSayfasi } from './ana.js';
import { dersEkrani } from './ders.js';
import { baglantiEkrani } from './baglanti.js';
import { ayarEkrani, kimEkrani } from './hesap.js';
import { ilkBakis, isinma, isinmaVar, kartlar, kartlarVar } from './serbest.js';
import { kutuphaneYukle, sarkiBul } from './kutuphane.js';
import { ortakYukle } from './ortak.js';
import { uygula } from './gorunum.js';
import { calarEkrani } from './calar.js';
import { anaSayfa, bugun, gorunumSayfasi, kabuk, kutuphaneSayfasi, listeSayfasi } from './kabuk.js';
import { eklemeSayfasi, gelenSarki, ortakSayfasi } from './ekle.js';

const sahne = document.getElementById('sahne');
const klavye = klavyeKur(document.getElementById('klavye'));

dinle('bas', (n, siddet, kaynak) => {
  klavye.basili(n, true);
  if (kaynak.startsWith('ekran')) sesBas(n, siddet);        // gerçek piyano zaten kendi sesini veriyor
});
// Çalışma süresi: basışların arası yarım dakikayı geçmediyse çalışıyorsun demektir.
let sonBasis = 0, biriken = 0;
dinle('bas', () => { const an = Date.now(), ara = an - sonBasis; sonBasis = an; if (!profil() || ara > 30000) return; biriken += ara; if (biriken < 5000) return; const g = bugun(), s = kisi().sure; kisiYaz({ sure: { ...s, [g]: (s[g] ?? 0) + Math.round(biriken / 1000) } }); biriken = 0; });
dinle('birak', (n, kaynak) => {
  klavye.basili(n, false);
  if (kaynak.startsWith('ekran')) sesBirak(n);
});

let kapat = () => {}, uyanik = null;
async function ekraniAcikTut() {
  try { uyanik = await navigator.wakeLock?.request('screen'); } catch { uyanik = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && uyanik) ekraniAcikTut(); });

const SAYFA = { '': anaSayfa, dersler: derslerSayfasi, kutuphane: kutuphaneSayfasi, ekle: eklemeSayfasi, gorunum: gorunumSayfasi, ayarlar: ayarEkrani, ortak: ortakSayfasi() };
function goster() {
  kapat(); klavye.temizle(); document.querySelectorAll('dialog').forEach((d) => d.close()); document.body.className = 'klavyesiz';
  const yer = location.hash.slice(1), ders = dersBul(/^ders-(\d+)-(\d+)$/.exec(yer)?.slice(1).join('.')), [, tur, paket] = /^(sarki|ortak)=([\w-]+)$/.exec(yer) ?? [], sarki = /^cal-([a-z0-9-]+)$/.exec(yer)?.[1], liste = /^liste-([a-z0-9-]+)$/.exec(yer)?.[1];
  if (!profil() || yer === 'hesap') { kapat = kimEkrani(sahne); return; }
  uygula(); const govde = () => { document.body.className = ''; ekraniAcikTut(); };
  if (sarki && sarkiBul(sarki)) { govde(); kapat = calarEkrani(sahne, klavye, sarki); }
  else if (yer === 'baglanti') { govde(); kapat = baglantiEkrani(sahne, klavye); }
  else if (yer === 'ilkbakis') { govde(); kapat = ilkBakis(sahne, klavye); }
  else if (yer === 'isin' && isinmaVar()) { govde(); kapat = isinma(sahne, klavye); }
  else if (yer === 'kartlar' && kartlarVar()) { govde(); kapat = kartlar(sahne, klavye); }
  else if (ders) { govde(); kapat = dersEkrani(sahne, klavye, ders); }
  else kapat = kabuk(sahne, tur === 'sarki' ? gelenSarki(paket) : tur ? ortakSayfasi(paket) : liste ? listeSayfasi(liste) : SAYFA[yer] ?? anaSayfa);
}

await Promise.all([yukle(), mufredatYukle()]);
await kutuphaneYukle();
await ortakYukle();
addEventListener('hashchange', goster);
goster();
izinliyseBaglan();
if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js');
