// Kim çalışıyor, ayarlar, yedek.
import { h } from './yap.js';
import { ayar, ayarla, profil, profilAc, profilEkle, profiller, profilOzeti, profilSil, yedek, yedekYukle } from './ilerleme.js';
import { tumDersler } from './mufredat.js';
import { dinle } from './midi.js';
import { benimkiler, sarkiKaydet } from './kutuphane.js';
import { cikisGecikmesi, tik, uyariSesi } from './ses.js';

const eve = () => { if (/^#(sarki|ortak)=/.test(location.hash)) dispatchEvent(new Event('hashchange')); else if (location.hash) location.hash = ''; else dispatchEvent(new Event('hashchange')); };

export function kimEkrani(sahne) {
  const liste = h('ol'), hata = h('p.not', { role: 'status' });
  const ad = h('input', { id: 'ad', maxlength: 24, autocomplete: 'off', placeholder: 'Adın' });
  const ekle = (e) => {
    e.preventDefault(); const y = ad.value.trim();
    if (!y) { hata.textContent = 'Önce adını yaz.'; ad.focus(); return; }
    if (profiller().some((p) => p.ad.toLocaleLowerCase('tr') === y.toLocaleLowerCase('tr'))) { hata.textContent = 'Bu adla bir hesap var. Listeden seç ya da başka bir ad yaz.'; return; }
    profilEkle(y); eve();
  };
  const dosya = h('input', { type: 'file', accept: '.json,application/json', id: 'yedek', class: 'gizli' });
  dosya.onchange = async () => { try { const l = yedekYukle(await dosya.files[0].text()); for (const s of l) { try { await sarkiKaydet(s); } catch { /* bozuk şarkı: atla */ } } eve(); } catch { hata.textContent = 'Bu dosya bir piyano yedeği değil.'; } dosya.value = ''; };
  const satirlar = profiller().map((p) => {
    const kac = h('small'); profilOzeti(p.id).then((n) => { kac.textContent = `${n} / ${tumDersler().length} ders`; });
    return h('li', {}, h('button', { onclick: async () => { await profilAc(p.id); eve(); } }, h('span', {}, p.ad), h('span.nokta'), kac));
  });
  liste.append(...satirlar);
  sahne.replaceChildren(h('section.kim', {},
    h('div.kapak', {}, h('span.anahtar', { 'aria-hidden': 'true' }, '\uE050'), h('h1', {}, satirlar.length ? 'Kim çalışıyor?' : 'Piyanoya sıfırdan')),
    h('div.yan', {}, liste,
      h('form', { onsubmit: ekle }, h('label', { for: 'ad' }, satirlar.length ? 'Yeni hesap' : 'Adını yaz, ilerlemen bu adla saklansın.'), h('div.sira', {}, ad, h('button.dugme', { type: 'submit' }, satirlar.length ? 'Ekle' : 'Başla'))),
      h('p.not', {}, 'Başka cihazdan mı geliyorsun? ', h('label.baglik', { for: 'yedek' }, 'Yedeği yükle')), dosya, hata)));
  return () => {};
}

export function ayarEkrani(ic) {
  let temizle = [];
  const satir = (yazi, aciklama, ...sag) => h('li', {}, h('div', {}, h('strong', {}, yazi), h('p', {}, aciklama)), h('div.sag', {}, ...sag));
  const secim = (deger, secenekler, f) => { const d = secenekler.map(([v, y]) => h('button', { 'aria-pressed': String(v === deger), onclick: () => { f(v); d.forEach((b, i) => b.setAttribute('aria-pressed', String(secenekler[i][0] === v))); } }, y)); return h('div.secim', {}, d); };
  const vurusYazi = h('span.not', { role: 'status' }), dugme = h('button.yazi-dugme', { onclick: olc }, 'Ölç');
  vurusYazi.textContent = ayar().gecikme ? `${Math.round(ayar().gecikme)} ms` : 'Ayarlanmadı';
  function olc() {
    temizle.forEach((f) => f()); temizle = [];
    const ms = 700, bas = performance.now() + 900, sapma = [];
    for (let i = 0; i < 12; i++) { const s = setTimeout(() => tik(i % 4 === 0, bas + i * ms), Math.max(0, i * ms + 760)); temizle.push(() => clearTimeout(s)); }
    vurusYazi.textContent = 'Her tıkta bir tuşa bas';
    temizle.push(dinle('bas', (n, s, k, an) => { const x = an - bas - cikisGecikmesi(), i = Math.round(x / ms); if (i >= 2 && i < 12) sapma.push(x - i * ms); }));
    const son = setTimeout(() => {
      temizle.forEach((f) => f()); temizle = [];
      if (sapma.length < 5) { vurusYazi.textContent = 'Yeterince basış gelmedi, yeniden ölç'; return; }
      const orta = [...sapma].sort((a, b) => a - b)[Math.floor(sapma.length / 2)], g = Math.max(-150, Math.min(300, Math.round(orta)));
      ayarla({ gecikme: g }); vurusYazi.textContent = `Ayarlandı: ${g} ms`;
    }, 900 + 12 * ms); temizle.push(() => clearTimeout(son));
  }
  const yedekAl = () => {
    const a = h('a', { href: URL.createObjectURL(new Blob([yedek(benimkiler())], { type: 'application/json' })), download: `piyano-${profil().ad}.json` });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  let emin = false;
  const silDugme = h('button.yazi-dugme', { onclick: () => { if (!emin) { emin = true; silDugme.textContent = 'Eminim, bütün ilerlemeyi sil'; return; } profilSil(profil().id); location.hash = 'hesap'; } }, 'Hesabı sil');
  ic.replaceChildren(h('div.duz.ayarlar', {},
    h('h1', {}, 'Ayarlar'),
    h('ul', {},
      satir(profil().ad, 'Her hesabın ilerlemesi ayrı tutulur.', h('button.yazi-dugme', { onclick: () => { location.hash = 'hesap'; } }, 'Hesap değiştir')),
      satir('Yanlışta uyarı sesi', 'Yanlış tuşta kısa, tok bir ses.', secim(ayar().uyariSesi, [[true, 'Açık'], [false, 'Kapalı']], (v) => { ayarla({ uyariSesi: v }); uyariSesi(); })),
      satir('Örnekler ve metronom', 'Piyano bağlıysa sesi oradan verebilir.', secim(ayar().ses, [['piyano', 'Piyanodan'], ['tablet', 'Tabletten']], (v) => ayarla({ ses: v }))),
      satir('Vuruş ayarı', 'Doğru zamanda bastığın halde hep “geç” ya da “erken” yazıyorsa ölç.', vurusYazi, dugme),
      satir('Yedek', 'İlerlemen yalnızca bu cihazda. Eklediğin şarkılarla birlikte başka cihaza bu dosyayla taşırsın.', h('button.yazi-dugme', { onclick: yedekAl }, 'Yedek al')),
      satir('Piyano bağlantısı', 'Kabloyu ve tuşları yeniden dene.', h('button.yazi-dugme', { onclick: () => { location.hash = 'baglanti'; } }, 'Dene')),
      satir('Hesabı sil', 'Bu işlem geri alınamaz.', silDugme))));
  return () => temizle.forEach((f) => f());
}
