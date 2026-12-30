// Räknar ihop partierna till resultat och skriver dem som Markdown. Samma partier ger alltid samma text.
'use strict';
const {MATT, RIKEN} = require('./matt.js'), st = require('./statistik.js'), {NAMN} = require('./motor.js');

// har: vad varje version har. svar: en lista per version med svaren från parti(), i samma ordning. Ett parti som gick fel är {fel}, och då räknas inte paret.
function sammanstall(har, svar) {
  const V = har.length, n = svar[0].length, hela = []; for (let i = 0; i < n; i++) if (svar.every(s => !s[i].fel)) hela.push(i);
  const fel = svar.map(s => { const o = {}; s.forEach(p => { if (p.fel) o[p.fel] = (o[p.fel] || 0) + 1; }); return o; }), rader = [], saknas = har.map(() => []);
  const lagg = (m, id, namn, G, finns) => {
    const v = G.map((g, k) => finns[k] ? st.ett(g, m.sort === 'andel') : null); if (!v.some(Boolean)) return;
    const d = V === 2 && v[0] && v[1] ? st.skillnad(G[0], G[1]) : null;
    rader.push({id, grupp:m.grupp, namn, sort:m.sort || 'tal', dec:m.dec == null ? 1 : m.dec, djup:!!m.djup, finns, v, d, grans:m.grans != null ? m.grans : m.sort === 'andel' ? .01 : v[0] ? Math.max(.05, Math.abs(v[0].v) * .02) : 0});
  };
  MATT.forEach((m, i) => {
    let finns = har.map(h => !m.finns || !!m.finns(h)); const ra = svar.map(s => hela.map(k => s[k][i]));
    if (m.gissad) { const anvands = ra.map(g => g.some(x => x && x[0])); if (!finns.some(Boolean) && !anvands.some(Boolean)) return; finns = finns.map((f, k) => f || anvands[k]); }
    const trasig = ra.map((g, k) => finns[k] ? g.find(x => x && x.fel) : null); finns = finns.map((f, k) => f && !trasig[k]);
    if (!m.id.startsWith('avvikare')) finns.forEach((f, k) => { if (!f) saknas[k].push((m.lista ? m.grupp : m.namn) + (trasig[k] && typeof trasig[k].fel === 'string' ? ` (gick inte att räkna: ${trasig[k].fel})` : '')); });
    if (!finns.some(Boolean)) return;
    if (!m.lista) return lagg(m, m.id, m.namn, ra.map(g => g.map(x => Array.isArray(x) ? x : [0, 0])), finns);
    for (const k of [...new Set(ra.flatMap(g => g.flatMap(x => x && x.fel == null ? Object.keys(x) : [])))].sort()) lagg(m, m.id + ':' + k, m.rad(k), ra.map(g => g.map(x => [(x || {})[k] || 0, 1])), finns);
  });
  // Huvudtabellen och fördjupningen bedöms var för sig, så att många extra rader inte döljer en skillnad i det viktiga.
  for (const djup of [false, true]) { const R = rader.filter(r => r.djup === djup && r.d), saker = st.holm(R.map(r => r.d.p)); R.forEach((r, k) => { r.omdome = st.omdome(r.d, saker[k], r.grans); }); }
  rader.forEach(r => { if (V === 2 && !r.omdome) r.omdome = 'saknas'; });
  return {partier:n, hela:hela.length, fel, saknas:saknas.map(s => [...new Set(s)]), rader};
}

const tal = (x, d) => { const t = Math.abs(x).toFixed(d).replace('.', ','); return (x < 0 && /[1-9]/.test(t) ? '−' : '') + t.replace(/\B(?=(\d{3})+(?!\d))(?<!,\d*)/g, ' '); };
const skriv = (r, v) => v ? r.sort === 'andel' ? `${tal(v.v * 100, 1)} % ±${tal(v.fm * 100, 1)}` : `${tal(v.v, r.dec)} ±${tal(v.fm, Math.max(1, r.dec))}` : 'saknas';
const skrivD = r => { if (!r.d) return ''; if (!r.d.olika) return '0'; const f = r.sort === 'andel' ? 100 : 1, d = r.sort === 'andel' ? 1 : Math.max(1, r.dec), t = tal(r.d.v * f, d); return `${r.d.v > 0 && /[1-9]/.test(t) ? '+' : ''}${t} ±${tal(r.d.fm * f, d)}`; };
const TEXT = {skillnad:'**SKILLNAD**', liten:'säker men liten', osäker:'osäker, kan vara slump', ingen:'för liten för att betyda något', få:'för få partier skiljer sig', lika:'exakt lika', saknas:''};
const cell = t => String(t).replace(/\|/g, '\\|');
const rad = c => `| ${c.map(cell).join(' | ')} |`;

function markdown(k, res) {
  const V = k.versioner.length, ut = [], P = ['A', 'B'].slice(0, V), namnet = v => [v.namn, v.regler && 'regler ' + JSON.stringify(v.regler), v.karta && 'karta ' + JSON.stringify(v.karta), v.strategi && 'en furste med strategin ' + v.strategi].filter(Boolean).join(', ');
  ut.push(V === 2 ? '# Balans: två versioner' : '# Balans', '', ...k.versioner.map((v, i) => `- **${P[i]}:** ${namnet(v)}. Summa \`${v.summa}\``));
  ut.push(`- **Partier:** ${tal(res.partier, 0)} per version, ${k.val.furstar} furstar, ${k.val.langd === 'kort' ? 'kort' : 'normalt'} parti, frö ${k.fro}–${k.fro + res.partier - 1}. ${V === 2 ? 'Samma frön i båda. ' : ''}Datorn spelar alla.`);
  if (V === 2 && k.versioner[0].nyckel === k.versioner[1].nyckel) ut.push('- **A och B är samma version.** Då ska alla rader vara exakt lika.');
  ut.push('- **±** är felmarginalen, 95 %.' + (V === 2 ? ' För skillnaden räknas den inom varje par av partier med samma frö.' : ''), '');
  res.fel.forEach((f, i) => { const n = Object.values(f).reduce((a, b) => a + b, 0); if (n) ut.push(`> **${n} partier gick fel i ${P[i]}** och räknas inte${V === 2 ? ', inte heller i den andra versionen' : ''}: ${Object.entries(f).slice(0, 5).map(([t, m]) => `${t} (${m})`).join(', ')}`, ''); });
  if (!res.hela) return ut.join('\n') + '\nInga partier gick att räkna.\n';

  const H = res.rader.filter(r => !r.djup), hitta = (R, o) => R.filter(r => r.omdome === o);
  const trasiga = res.partier - res.hela; ut.push('## Kort svar', '');
  if (trasiga) ut.push(`- **Mätningen går inte att lita på.** ${tal(trasiga, 0)} av ${tal(res.partier, 0)} partier gick fel. Kraschar motorn i vissa lägen saknas just de partierna, så allt nedan kan vara snett. Rätta felet och mät igen.`);
  if (V === 2) {
    const s = hitta(H, 'skillnad'), l = hitta(H, 'liten'), o = hitta(H, 'osäker'), f = hitta(H, 'få');
    if (H.every(r => !r.d || r.omdome === 'lika')) ut.push(trasiga ? `- De ${tal(res.hela, 0)} partier som gick att räkna är lika, men det säger inget om dem som gick fel.` : '- Partierna är exakt lika. Ingen skillnad alls.');
    else if (!s.length && !l.length) ut.push('- **Ingen säker skillnad** i något av måtten.');
    if (s.length) ut.push(`- **${s.length} säkra skillnader:**`, ...s.map(r => `  - ${r.grupp}, ${r.namn}: ${skriv(r, r.v[0])} → ${skriv(r, r.v[1])}`));
    if (l.length) ut.push(`- ${l.length} säkra men små skillnader: ${l.map(r => r.namn).join(', ')}.`);
    if (o.length) ut.push(`- ${o.length} osäkra, som mycket väl kan vara slump: ${o.map(r => r.namn).join(', ')}.`);
    if (f.length) ut.push(`- ${f.length} där färre än ${st.MINST} partier skiljer sig: ${f.map(r => r.namn).join(', ')}.`);
  }
  if (k.mal) for (let i = 0; i < V; i++) {
    const R = H.filter(r => /^rike\d$/.test(r.id) && r.v[i]), [a, b] = k.mal.map(x => x / 100), bred = st.flera(R.length), fm = r => r.v[i].fm * bred, ute = R.filter(r => r.v[i].v + fm(r) < a || r.v[i].v - fm(r) > b), inne = R.filter(r => r.v[i].v - fm(r) >= a && r.v[i].v + fm(r) <= b), kant = R.filter(r => !ute.includes(r) && !inne.includes(r));
    ut.push(`- **Målet ${tal(k.mal[0], 0)}–${tal(k.mal[1], 0)} % per rike${V === 2 ? ', ' + P[i] : ''}:** ${[inne.length && `säkert inom: ${inne.map(r => r.namn).join(', ')}`, kant.length && `går inte att avgöra: ${kant.map(r => r.namn).join(', ')}`, ute.length && `säkert utanför: ${ute.map(r => r.namn).join(', ')}`].filter(Boolean).join('. ')}.`);
  }
  ut.push('');
  const tabell = R => {
    ut.push(rad(V === 2 ? ['Mått', 'A', 'B', 'Skillnad B − A', 'Omdöme'] : ['Mått', 'Värde']), rad(Array(V === 2 ? 5 : 2).fill('---'))); let g = null;
    for (const r of R) { if (r.grupp !== g) { g = r.grupp; ut.push(rad([`**${g}**`, ...Array(V === 2 ? 4 : 1).fill('')])); } ut.push(rad(V === 2 ? [r.namn, skriv(r, r.v[0]), skriv(r, r.v[1]), skrivD(r), r.d ? TEXT[r.omdome] : 'går inte att jämföra'] : [r.namn, skriv(r, r.v[0])])); }
    ut.push('');
  };
  ut.push('## Mått', ''); tabell(H);
  if (V === 2) ut.push('**Så läses omdömet.**', '',
    `- ${TEXT.skillnad}: säker, även med hänsyn till att många mått jämförs samtidigt, och stor nog att märkas (minst 1 procentenhet för andelar, annars minst 2 % av värdet i A och minst 0,05).`, '- *säker men liten*: skillnaden finns, men är mindre än så.',
    '- *osäker, kan vara slump*: utanför sin egen felmarginal, men med så här många mått är det väntat att något hamnar där. Mät igen med nya frön.', '- *för liten för att betyda något*: mindre än felmarginalen.', '- Skillnader för andelar är i procentenheter.', '');
  ut.push('## Vad versionerna har', '', rad(['', ...P]), rad(Array(V + 1).fill('---')), rad(['Antal furstar', ...k.har.map(h => h.furstar.join(', '))]), rad(['Sista turen', ...k.har.map(h => h.sistaTur)]));
  for (const n in NAMN) ut.push(rad([NAMN[n][0].toUpperCase() + NAMN[n].slice(1), ...k.har.map(h => h[n] ? 'ja' : 'nej')]));
  if (V === 2) { const R = k.har.map(h => h.regel), sk = [...new Set(R.flatMap(Object.keys))].filter(x => JSON.stringify(R[0][x]) !== JSON.stringify(R[1][x])); ut.push('', sk.length ? 'Regler med olika tal: ' + sk.map(x => `\`${x}\` ${R.map(r => r[x] == null ? 'saknas' : JSON.stringify(r[x])).join(' → ')}`).join(', ') + '.' : 'Alla tal i motorns `REGEL` är lika.'); }
  ut.push('', ...res.saknas.map((s, i) => `**Mått som saknas i ${P[i]}:** ${s.length ? s.join(', ') : 'inga'}.`).flatMap(t => [t, '']));
  const D = res.rader.filter(r => r.djup); if (D.length) { ut.push('## Fördjupning', '', V === 2 ? 'Raderna här bedöms för sig.' : 'Fler uppdelningar.', ''); tabell(D); }
  return ut.join('\n').replace(/\n+$/, '\n');
}
module.exports = {sammanstall, markdown, tal, skriv, RIKEN};
