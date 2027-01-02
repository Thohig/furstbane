// Orden i Den tomma tronen: språket väljs som på spelets sida, och de fasta texterna i aventyr.html fylls i. Nycklarna står i texter-sv.js och texter-en.js och börjar på resa.
const S = window.Sprak; { let s = null; try { s = localStorage.getItem('baner-sprak'); } catch {} const f = new URLSearchParams(location.search).get('sprak'); S.satt(S.valj(navigator.languages || [navigator.language], f || s)); }
/** texterna om rivalen finns i tre upplagor: de om Marsken och Profetissan börjar på resa.marsken. och resa.profetissan. och används när den rivalen är med */
let upplaga = ''; export const satRival = vem => { upplaga = vem === 'kopfursten' ? '' : vem + '.'; };
export const txt = (k, d) => S.t('resa.' + (upplaga && S.finns('resa.' + upplaga + k) ? upplaga : '') + k, d), har = k => S.finns('resa.' + k), nej = kod => txt(har('nej.' + kod) ? 'nej.' + kod : 'nej.');
/** alla stycken under en nyckel: k.0, k.1 … */
export const stycken = k => { const l = []; while (har(`${k}.${l.length}`)) l.push(txt(`${k}.${l.length}`)); return l; };
document.documentElement.lang = S.sprak; document.title = txt('titel');
document.querySelectorAll('[data-txt]').forEach(e => { e.textContent = txt(e.dataset.txt); }); document.querySelectorAll('[data-aria]').forEach(e => e.setAttribute('aria-label', txt(e.dataset.aria)));
