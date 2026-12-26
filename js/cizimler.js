// Derslerdeki sabit çizimler.
const PARMAK = [[70, 250, 28, 170], [128, 180, 112, 62], [172, 168, 172, 34], [216, 178, 230, 58], [256, 205, 288, 116]];
const el = (x, ayna) => {
  const cizgi = PARMAK.map(([a, b, c, d]) => `<path d="M${a} ${b}L${c} ${d}" stroke-width="42"/>`).join('');
  const no = PARMAK.map(([, , c, d], i) => `<circle cx="${c}" cy="${d}" r="17"/><text x="${ayna ? -c : c}" y="${d + 9}"${ayna ? ' transform="scale(-1 1)"' : ''}>${i + 1}</text>`).join('');
  return `<g transform="translate(${x} 20)${ayna ? ' scale(-1 1)' : ''}"><g class="el">${cizgi}<path d="M96 236Q100 176 160 176Q236 170 252 216Q268 300 212 322H150Q112 310 96 236Z" stroke-width="22"/></g><g class="no">${no}</g></g>`;
};
const ADAM = `<g class="kisi"><circle cx="150" cy="70" r="32" class="dolu"/><path d="M146 116L138 262"/><path d="M146 138L176 212L268 206"/><path d="M138 262L238 268L232 372H262"/></g>`;
const MOBILYA = `<path d="M92 286H190M108 286V384M174 286V384" class="esya"/><path d="M262 226H410M392 226V384" class="esya"/><path d="M262 219H352" class="tuslu"/>`;

export const CIZIMLER = {
  eller: `<svg viewBox="0 0 700 370" role="img" aria-label="İki elin parmak numaraları: başparmak 1, serçe parmak 5">${el(330, true)}${el(370, false)}<text x="170" y="366" class="alt">Sol el</text><text x="545" y="366" class="alt">Sağ el</text></svg>`,
  oturus: `<svg viewBox="50 20 390 380" role="img" aria-label="Dik sırt, tuş hizasında dirsek, yere basan ayaklar">${MOBILYA}${ADAM}<path d="M196 211H430" class="hiza"/><text x="432" y="172" class="sag">dirsek ve tuşlar</text><text x="432" y="196" class="sag">aynı hizada</text></svg>`,
  bilek: `<svg viewBox="0 0 560 360" role="img" aria-label="Üstte doğru: düz bilek ve kavisli parmak. Altta yanlış: çökmüş bilek">
    <path d="M250 150H540M250 330H540" class="tuslu"/>
    <g class="kisi"><path d="M20 92H210Q262 82 292 104Q318 122 316 142"/></g><text x="20" y="54" class="bas">Doğru: bilek düz, parmak kavisli</text>
    <g class="kisi soluk"><path d="M20 262L196 318Q236 306 268 290L336 322"/></g><text x="20" y="226" class="bas">Yanlış: bilek çökük, parmak düz</text></svg>`,
  dizek: `<svg viewBox="0 0 560 340" role="img" aria-label="Beş çizgi ve dört aralık aşağıdan yukarı numaralı">${[0, 1, 2, 3, 4].map((i) => `<path d="M60 ${280 - i * 52}H540" class="porte"/><text x="30" y="${289 - i * 52}" class="cz">${i + 1}</text>`).join('')}${[0, 1, 2, 3].map((i) => `<text x="${300 + i * 46}" y="${264 - i * 52}" class="ar">${i + 1}. aralık</text>`).join('')}</svg>`,
  kopru: `<svg viewBox="0 0 560 320" role="img" aria-label="Başparmak, üçüncü parmağın altından Fa tuşuna geçer">
    ${['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'].map((a, i) => `<rect x="${i * 80}" y="110" width="80" height="200" class="tus-b"/><text x="${i * 80 + 40}" y="296" class="alt">${a}</text>`).join('')}
    ${[1, 2, 3, 1, 2, 3, 4].map((p, i) => `<g class="no"><circle cx="${i * 80 + 40}" cy="220" r="20"${i === 3 ? ' class="vurgu"' : ''}/><text x="${i * 80 + 40}" y="229">${p}</text></g>`).join('')}
    <path d="M40 176C90 30 230 30 278 168" class="ok"/><path d="M262 154L279 172L291 150" class="ok"/><text x="160" y="34" class="alt">1 alttan geçer</text></svg>`,
  isaretler: `<svg viewBox="0 0 520 440" role="img" aria-label="Sık görülen altı işaret ve anlamları">${[
    ['<text x="0" y="0" class="glif">\uE4C0</text>', 'puandorg', 'istediğin kadar uzat'],
    ['<text x="0" y="-6" class="glif">\uE4A0</text>', 'aksan', 'bu notaya vurgu'],
    ['<text x="0" y="4" class="yatik">8va</text><path d="M44 -8H120V6" class="kesikli"/>', '8va', 'bir oktav ince çal'],
    ['<path d="M-6 8V-26H56M64 8V-26H126" class="porte"/><text x="2" y="-4" class="kucuk">1.</text><text x="72" y="-4" class="kucuk">2.</text>', 'dolaplar', 'önce 1., tekrarda 2.'],
    ['<text x="0" y="4" class="yatik">D.C. al Fine</text>', 'Da Capo', 'başa dön, Fine’de bitir'],
    ['<text x="0" y="8" class="glif">\uE047</text><text x="50" y="4" class="yatik">D.S.</text>', 'senyo', 'bu işarete dön']
  ].map(([c, a, b], i) => `<g transform="translate(${10 + (i % 2) * 270} ${48 + Math.floor(i / 2) * 150})">${c}<text x="0" y="50" class="bas">${a}</text><text x="0" y="76" class="aciklama">${b}</text></g>`).join('')}</svg>`
};
