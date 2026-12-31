// FELSOKNINGSLAGET följer aldrig med ut (deploy/utan-felsok.sh)
// Körs på servern av hamta.mjs, genom ssh och node, utan att läggas där. LÄSER BARA: skriver, ändrar och startar inget.
//   lista        en rad per parti: aldrig nyckeln, läget eller något annat dolt
//   hamta <id>   partiets fil och logg, efter en rad med deras längd
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
const MAPP = process.env.FURSTBANE_DATA || '/var/lib/furstbane', [vad, id] = process.argv.slice(2), HOGST = 8 << 20;
const las = fil => { const s = lstatSync(fil); if (!s.isFile() || s.size > HOGST) throw new Error('ingen vanlig fil'); return readFileSync(fil); }, forsok = f => { try { return f(); } catch { return null; } };
const parti = i => forsok(() => { const d = JSON.parse(las(`${MAPP}/${i}.json`)); return { tur: d.l.S.turn, fas: d.paus && d.fas !== 'slut' ? 'paus' : d.fas, manniskor: d.platser.filter(x => x.typ === 'manniska').length, furstar: d.platser.length, senast: d.andrad }; });
const logg = i => forsok(() => {
  let ut = null; for (const rad of las(`${MAPP}/${i}.handelser`).toString().split('\n')) { const x = rad && forsok(() => JSON.parse(rad)); if (!x) continue; if (x.logg) ut = { tur: x.tur, version: x.kod, manniskor: x.manniskor, furstar: x.antal, fran: x.datum, senast: x.datum, handelser: 0 }; else if (ut && x.n) { ut.tur = x.tur ?? ut.tur; ut.senast = ut.fran + x.ms; ut.handelser++; } } return ut;
});
if (vad === 'lista') {
  let namn; try { namn = readdirSync(MAPP); } catch { process.exit(3); }
  for (const i of new Set(namn.map(f => /^([a-z0-9]{6})\.(json|handelser)$/.exec(f)?.[1]).filter(Boolean))) {
    const d = parti(i), l = logg(i); if (!d && !l) continue;
    console.log(JSON.stringify({ id: i, tur: d?.tur ?? l.tur, fas: d?.fas ?? 'borta', manniskor: d?.manniskor ?? l.manniskor, furstar: d?.furstar ?? l.furstar, version: l?.version ?? null, senast: Math.max(d?.senast ?? 0, l?.senast ?? 0), fil: !!d, logg: !!l }));
  }
} else if (vad === 'hamta' && /^[a-z0-9]{6}$/.test(id)) {
  // filen först: då har loggen hunnit minst lika långt, så när som på den sista sekunden
  const f = forsok(() => las(`${MAPP}/${id}.json`)), l = forsok(() => las(`${MAPP}/${id}.handelser`)); if (!f && !l) process.exit(4);
  process.stdout.write(Buffer.concat([Buffer.from(`${JSON.stringify({ fil: f?.length ?? null, logg: l?.length ?? null })}\n`), f ?? Buffer.alloc(0), l ?? Buffer.alloc(0)]));
} else process.exit(2);
