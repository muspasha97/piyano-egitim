// Dersler sayfası: nota kitabının içindekileri.
import { h } from './yap.js';
import { biten, okumaSeviyesi } from './ilerleme.js';
import { siradaki, tumDersler, uniteListesi, dersAdresi } from './mufredat.js';
import { isinmaVar, kartlarVar } from './serbest.js';
import { git } from './arayuz.js';

export function derslerSayfasi(ic) {
  const ders = siradaki(), ac = (d) => git(dersAdresi(d).slice(1));
  const satir = (ad, son, f, sinif = '') => h(sinif ? `li.${sinif}` : 'li', {}, h('button', { onclick: f }, h('span', {}, ad), h('span.nokta'), h('small', {}, son)));
  const uniteSatiri = (u) => {
    const dersler = tumDersler().filter((d) => d.unite === u), adet = dersler.filter((d) => biten(d.id)).length, acik = ders?.unite === u;
    const liste = h('ol', {}, dersler.map((d) => satir(d.ad, biten(d.id) ? 'tamam' : `${d.icerik.sure} dk`, () => ac(d), d.id === ders?.id ? 'siradaki' : ''))); liste.hidden = !acik;
    const dugme = h('button', { 'aria-expanded': String(acik), onclick: () => { liste.hidden = !liste.hidden; dugme.setAttribute('aria-expanded', String(!liste.hidden)); } },
      h('span.no', {}, String(u.no)), h('span', {}, u.ad), h('span.nokta'), h('small', {}, adet === dersler.length ? 'tamam' : adet ? `${adet} / ${dersler.length}` : `${dersler.length} ders`));
    return h('li.unite', {}, dugme, liste);
  };
  ic.replaceChildren(h('div.duz', {}, h('header.ustluk', {}, h('h1', {}, 'Dersler'), ders ? h('button.dugme', { onclick: () => ac(ders) }, 'Kaldığın dersten sür') : null),
    h('div.iki-sutun.ders-sutun', {}, h('nav.icindekiler', { 'aria-label': 'Dersler' }, h('ol', {}, uniteListesi().map(uniteSatiri))),
      h('div.icindekiler', {}, h('h2', {}, 'Serbest çalışma'), h('ol.unite', {},
        isinmaVar() && satir('Isınma', '3 dk', () => git('isin')), kartlarVar() && satir('Nota kartları', 'öğrendiğin notalar', () => git('kartlar')),
        biten('3.10') && satir('İlk kez gördüğün parça', `${okumaSeviyesi()}. seviye`, () => git('ilkbakis')), satir('Şarkılar', 'kütüphane', () => git('kutuphane')))))));
  const oncelik = ic.querySelector('.siradaki'); if (oncelik && oncelik.offsetTop > ic.clientHeight - 80) ic.scrollTop = oncelik.closest('.unite').offsetTop - 24;
}
