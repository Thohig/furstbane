// Slumpade partier med människor som kommer och går, struntar i att svara och skickar skräp, medan servern startar om och dör. Partiet är serverns eget, på det
// provade bordet, och händelseloggen skrivs till riktiga filer. För handelser.prov.mjs. Samma nummer ger samma parti.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Bord } from '../bord.ts';
import { tarning } from '../spel.ts';

const SKRAP = [{ t: 'o', nr: 9, o: 'marsch', a: 987654321, till: 5 }, { t: 'klar', pa: true }, { t: 'strid', i: 3, runda: 1, ord: {} }, { t: 'valj', i: 3 }, { t: 'auto', i: 3 }, { t: 'svar', h: 1, nr: 1, typ: 'kista', val: 'guld' }, { t: 'igen' }];
/** Bocker utan sin egen klocka: provet bestämmer när det skrivs, och det som inte är skrivet när processen dör är borta */
export const skriv = b => b.fabrik.bocker.skrivNu();
export const do_ = b => b.fabrik.bocker.ko.clear();
const summorI = t => [...t.matchAll(/"s":"([0-9a-f]{12})"/g)].map(x => x[1]);
/** Det som försvann i kraschen, utan att fråga verktyget: hur många delar filen har, och om partiet hann sparas med något som loggen inte fick */
function dog(b, mapp) {
  const fil = join(mapp, `${b.id}.handelser`), t = existsSync(fil) ? readFileSync(fil, 'utf8') : '', borta = summorI(b.fabrik.bocker.ko.get(b.id)?.text ?? ''); do_(b);
  return { delar: t.split('\n').filter(x => x.startsWith('{"logg"')).length, sparat: borta.length > 0, hal: borta.length > 0 && borta.at(-1) !== summorI(t).at(-1) };
}
/** svaret på det senaste kan ha försvunnit när servern dog: roboten börjar om med turen och striderna */
export const omRobot = r => { r.gjort.clear(); r.tur = 0; r.ko = []; };

/** val: {uppst, langd, krascher, omstarter, kod(k)}. vid(b, vad) anropas efter varje skrivning och före varje omstart. Svarar med bordet när partiet är slut */
export function slumpparti(k, mapp, { uppst, langd = 'kort', lugn = false, hogst = 1e9, granser, id, vid = () => {} } = {}) {
  const r = tarning(k * 7919 + 1), b = new Bord(uppst, { k: k % 60000 + 1, robotar: { slumpade: r.hel(0, 3) }, mapp, kod: 'prov000001', langd, granser, id }), rakna = { avbrott: 0, krascher: 0, omstarter: 0, skrap: 0, missar: 0, lamnar: 0 }, hal = new Map();
  const M = b.manniskor(), inne = p => b.anslutna.has(p), kvar = () => M.filter(p => b.parti.d.platser[p].typ === 'manniska'); b.in(...M);
  for (let n = 0; b.parti.d.fas !== 'slut' && n < hogst; n++) {
    if (r() < .1) { skriv(b); vid(b, 'skrivet'); }
    const x = lugn ? 1 : r();
    if (x < .012) { const p = r.ta(M); if (inne(p)) { b.ut(p); rakna.avbrott++; } }
    else if (x < .02) { b.ga(r.ta([1, 25, 70, 130, 200])); rakna.missar++; }
    else if (x < .024) { skriv(b); vid(b, 'stangs'); b.parti.stang(); skriv(b); b.omstart(false, r.hel(0, 5e6)); for (const p of M) omRobot(b.spelare[p].robot); b.in(...kvar().filter(() => r() < .8)); rakna.omstarter++; }
    else if (x < .028) { const x = dog(b, mapp); if (x.sparat) hal.set(x.delar, x.hal); b.omstart(false, r.hel(0, 5e6)); for (const p of M) omRobot(b.spelare[p].robot); b.in(...kvar()); rakna.krascher++; }
    else if (x < .1) { const p = r.ta(M); if (inne(p)) { b.skicka(p, { tur: r() < .5 ? b.S.turn : b.S.turn + 1, ...r.ta(SKRAP) }); rakna.skrap++; } }
    else if (x < .1015 && kvar().filter(inne).length > 1) { const p = r.ta(kvar().filter(inne)); b.skicka(p, { t: 'lamna' }); rakna.lamnar++; }
    const redo = M.filter(p => inne(p) && b.spelare[p].robot.ko.length);
    if (redo.length) { const p = r.ta(redo); b.parti.ta(p, b.spelare[p].robot.ko.shift()); if (r() < .7) b.klocka.ga(0); }
    // de som datorn har tagit över för tar tillbaka sin plats
    else if (r() < .1 && kvar().some(inne)) for (const p of kvar().filter(inne)) b.skicka(p, { t: 'har' }).skicka(p, { t: 'klar', tur: b.S.turn, pa: true });
    else { const ute = kvar().filter(p => !inne(p)); if (ute.length && r() < .5) b.in(r.ta(ute)); else if (!kvar().some(inne)) { if (!kvar().length) break; b.in(...kvar()); } else b.ga(r() < .7 ? 0 : 5); }
  }
  skriv(b); return { b, rakna, hal: [...hal].filter(([n, x]) => n && x).map(([n]) => n) };
}
