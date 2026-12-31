// Slutskärmens texter på svenska och engelska. Samma mallar som i sprak.js: {fält} och {fält?ett|flera}, där # är talet.
// Finns spelets Sprak läggs raderna in i dess tabeller och Sprak.t används. Annars gäller sidans språk (<html lang>), så att slutet aldrig blir engelskt i ett svenskt spel.
(root => {
'use strict';
const TEXT = {
  sv: {
    'slutvy.vinst': 'Riket är ditt',
    'slutvy.forlust': 'Riket är förlorat',
    'slutvy.tid': 'Tiden är ute',
    'slutvy.relic.jag': 'Du grävde upp reliken vid {stad} i tur {tur}.',
    'slutvy.relic.annan': '{vem} grävde upp reliken vid {stad} i tur {tur}.',
    'slutvy.cities.jag': 'Du behärskar {n} av {alla} städer efter {tur} turer.',
    'slutvy.cities.annan': '{vem} behärskar {n} av {alla} städer efter {tur} turer.',
    'slutvy.time.jag': 'Tiden är ute. Du har flest städer och kartbitar sammanlagt.',
    'slutvy.time.annan': '{vem} har flest städer och kartbitar sammanlagt.',
    'slutvy.time.jag.lika': 'Tiden är ute. Ingen har fler städer och kartbitar än du.',
    'slutvy.time.annan.lika': 'Ingen har fler städer och kartbitar än {vem}.',
    'slutvy.borgkvar': 'Din borg står kvar.',
    'slutvy.stallning': 'Ställningen',
    'slutvy.du': '{vem} (du)',
    'slutvy.vann': '{rike}, vann',
    'slutvy.stader': '{n?stad|städer}',
    'slutvy.bitar': '{n?bit|bitar}',
    'slutvy.forlopp': 'Partiet, tur för tur',
    'slutvy.tur': 'Tur {tur}',
    'slutvy.tur.sist': 'Tur {tur}, slutet',
    'slutvy.tur.lage': '{vem} {n?# stad|# städer}',
    'slutvy.nytt': 'Nytt parti',
    'slutvy.hem': 'Startskärmen',
    'slutvy.karta': 'Se kartan',
    'slutvy.ater': 'Tillbaka',
    'slutvy.vanta': 'Kartan rullas ut',
    'slutvy.relik': 'Reliken',
    'slutvy.relik.lag': 'Här låg reliken',
    'slutvy.relik.uppe': 'uppgrävd i tur {tur}',
    'slutvy.relik.kvar': 'ingen fann den',
    'slutvy.avgjorde': 'avgjorde, tur {tur}',
    'slutvy.forsta.jag': 'din första erövring, tur {tur}',
    'slutvy.forsta.annan': 'vinnarens första erövring, tur {tur}',
    'slutvy.borg.vinnaren': 'vinnarens borg',
    'slutvy.borg.kvar': 'din borg, står kvar',
    'slutvy.borg.foll': 'din borg, föll i tur {tur}',
    'slutvy.borg.forlorad': 'din borg, förlorad',
    'slutvy.kartan': 'Kartan över partiet. Dra eller använd piltangenterna för att flytta den.',
  },
  en: {
    'slutvy.vinst': 'The realm is yours',
    'slutvy.forlust': 'The realm is lost',
    'slutvy.tid': 'Time is up',
    'slutvy.relic.jag': 'You dug up the relic near {stad} on turn {tur}.',
    'slutvy.relic.annan': '{vem} dug up the relic near {stad} on turn {tur}.',
    'slutvy.cities.jag': 'You hold {n} of {alla} cities after {tur} turns.',
    'slutvy.cities.annan': '{vem} holds {n} of {alla} cities after {tur} turns.',
    'slutvy.time.jag': 'Time is up. You have the most cities and map pieces combined.',
    'slutvy.time.annan': '{vem} has the most cities and map pieces combined.',
    'slutvy.time.jag.lika': 'Time is up. Nobody has more cities and map pieces than you.',
    'slutvy.time.annan.lika': 'Nobody has more cities and map pieces than {vem}.',
    'slutvy.borgkvar': 'Your castle still stands.',
    'slutvy.stallning': 'Standings',
    'slutvy.du': '{vem} (you)',
    'slutvy.vann': '{rike}, won',
    'slutvy.stader': '{n?city|cities}',
    'slutvy.bitar': '{n?piece|pieces}',
    'slutvy.forlopp': 'The game, turn by turn',
    'slutvy.tur': 'Turn {tur}',
    'slutvy.tur.sist': 'Turn {tur}, the end',
    'slutvy.tur.lage': '{vem} {n?# city|# cities}',
    'slutvy.nytt': 'New game',
    'slutvy.hem': 'Start screen',
    'slutvy.karta': 'View map',
    'slutvy.ater': 'Back',
    'slutvy.vanta': 'Unrolling the map',
    'slutvy.relik': 'The relic',
    'slutvy.relik.lag': 'The relic lay here',
    'slutvy.relik.uppe': 'dug up on turn {tur}',
    'slutvy.relik.kvar': 'nobody found it',
    'slutvy.avgjorde': 'decided it, turn {tur}',
    'slutvy.forsta.jag': 'your first conquest, turn {tur}',
    'slutvy.forsta.annan': 'the winner’s first conquest, turn {tur}',
    'slutvy.borg.vinnaren': 'the winner’s castle',
    'slutvy.borg.kvar': 'your castle, still standing',
    'slutvy.borg.foll': 'your castle, fell on turn {tur}',
    'slutvy.borg.forlorad': 'your castle, lost',
    'slutvy.kartan': 'Map of the game. Drag it or use the arrow keys to move it.',
  },
};
function valj(lista, tvinga) {
  if (tvinga === 'sv' || tvinga === 'en') return tvinga;
  for (const l of lista || []) { const m = /^(sv|en)(?=$|[-_])/i.exec(l || ''); if (m) return m[1].toLowerCase(); }
  return 'en';
}
const S = root.Sprak; if (S) for (const s of ['sv', 'en']) for (const k in TEXT[s]) if (!(k in S.TEXT[s])) S.TEXT[s][k] = TEXT[s][k];
let sprak = null;
const eget = () => sprak || (sprak = valj([document.documentElement.lang, ...(navigator.languages || [navigator.language])], new URLSearchParams(location.search).get('sprak')));
const t = (k, d = {}) => S ? S.t(k, d) : (TEXT[eget()][k] ?? k).replace(/\{(\w+)(?:\?([^|{}]*)\|([^{}]*))?\}/g, (hel, f, ett, flera) => d[f] === undefined ? hel : ett === undefined ? String(d[f]) : (d[f] === 1 ? ett : flera).replace('#', d[f]));
root.SlutTexter = {TEXT, t, valj, satt:s => { sprak = s; }, get sprak() { return S ? S.sprak : eget(); }};
})(globalThis);
