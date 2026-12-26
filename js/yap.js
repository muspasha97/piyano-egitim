// h('button.dugme', { onclick }, 'Başla') — içerik her zaman metin olarak eklenir.
export const kesme = (yazi) => yazi.replaceAll("'", '’');
export function h(etiket, ozellik = {}, ...cocuk) {
  const [ad, ...sinif] = etiket.split('.');
  const e = document.createElement(ad);
  if (sinif.length) e.className = sinif.join(' ');
  for (const [k, d] of Object.entries(ozellik)) k.startsWith('on') ? (e[k] = d) : e.setAttribute(k, d);
  e.append(...cocuk.flat().filter((c) => c != null && c !== false).map((c) => (typeof c === 'string' ? kesme(c) : c)));
  return e;
}
