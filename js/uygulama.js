import { klavyeKur } from './klavye.js';
import { dinle, izinliyseBaglan } from './midi.js';
import { sesBas, sesBirak } from './ses.js';
import { profil, yukle } from './ilerleme.js';
import { mufredatYukle, dersBul } from './mufredat.js';
import { anaEkran } from './ana.js';
import { dersEkrani } from './ders.js';
import { baglantiEkrani } from './baglanti.js';
import { ayarEkrani, kimEkrani } from './hesap.js';
import { ilkBakis, isinma, isinmaVar, kartlar, kartlarVar, parcaListesi } from './serbest.js';

const sahne = document.getElementById('sahne');
const klavye = klavyeKur(document.getElementById('klavye'));

dinle('bas', (n, siddet, kaynak) => {
  klavye.basili(n, true);
  if (kaynak.startsWith('ekran')) sesBas(n, siddet);        // gerçek piyano zaten kendi sesini veriyor
});
dinle('birak', (n, kaynak) => {
  klavye.basili(n, false);
  if (kaynak.startsWith('ekran')) sesBirak(n);
});

let kapat = () => {}, uyanik = null;
async function ekraniAcikTut() {
  try { uyanik = await navigator.wakeLock?.request('screen'); } catch { uyanik = null; }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && uyanik) ekraniAcikTut(); });

const SAYFA = { '#baglanti': baglantiEkrani, '#ayarlar': ayarEkrani, '#ilkbakis': ilkBakis, '#parcalar': parcaListesi };
function goster() {
  kapat(); klavye.temizle(); document.body.className = '';
  const id = /^#ders-(\d+)-(\d+)$/.exec(location.hash)?.slice(1).join('.'), ders = id && dersBul(id);
  if (!profil() || location.hash === '#hesap') { document.body.className = 'klavyesiz'; kapat = kimEkrani(sahne); return; }
  if (location.hash === '#ayarlar') document.body.className = 'klavyesiz';
  if (SAYFA[location.hash]) kapat = SAYFA[location.hash](sahne, klavye);
  else if (location.hash === '#isin' && isinmaVar()) kapat = isinma(sahne, klavye);
  else if (location.hash === '#kartlar' && kartlarVar()) kapat = kartlar(sahne, klavye);
  else if (ders) kapat = dersEkrani(sahne, klavye, ders);
  else { kapat = anaEkran(sahne, klavye); return; }
  ekraniAcikTut();
}

await Promise.all([yukle(), mufredatYukle()]);
addEventListener('hashchange', goster);
goster();
izinliyseBaglan();
if ('serviceWorker' in navigator && location.hostname !== 'localhost') navigator.serviceWorker.register('sw.js');
