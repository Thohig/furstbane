// Dialogen i Den tomma tronen, efter den godkända skissen. Texterna är utkast och står här så länge. De flyttas till språktabellerna när ägaren har läst dem.
const MINNS = {kungariket:'Kungariket', skogsriket:'Skogsriket', kusten:'Kusten'}, STOD = ['har aldrig hört ditt namn', 'vet vem du är', 'litar på dig', 'röstar på dig'];
// start: när du hör talas om det. spar: ett stycke per spår. mal: inför valet. val: [knappen, det som står till höger, vad som hände]. Ett hjältenamn i vem ger porträttet
export const SAMTAL = {
  spejarna:{namn:'Spejarna som inte kom hem', vem:'tyra', var:'Vid stadsporten', start:['"Jag skickade fem man norrut. Tre kom tillbaka, och de vill inte tala om det."', 'Tyra räcker dig en handritad karta med tre kryss.'],
    spar:['En kall eldstad. Någon har ritat en pil i askan och sedan försökt sudda den.', 'Ett avslitet spännband i Kungarikets färger hänger i en gren, högt nog för att någon skulle hitta det.', 'Hjulspår och barfotaspår. Fångarna har fått gå.'],
    mal:['Två män sitter bundna vid en kärra. Runt elden räknar orcher mynt som de inte kan dela lika.', 'Ledaren ser dig och ler. "Hundratjugo. Eller kom och ta dem."'],
    val:{sla:['Anfall lägret', 'Tyra gillar det', '"Ni kom", säger den ene spejaren, som om han hade slagit vad om det. Tyra kastar upp sin packning på din häst. "Jag rider med er."'], losen:['Betala lösen', 'Vakterna blir kvar', 'Orcherna räknar en gång till och går. Tyra ser efter dem länge. "Jag följer med er. Men de där kommer att göra om det."']}},
  kvarnen:{namn:'Kvarnen vid vadet', vem:null, titel:'Mjölnaren', var:'På torget', start:['"Kvarnen står. Det är inte hjulet det är fel på, det är knektarna. De tar hälften och kallar det beskydd."'],
    mal:['Sex knektar utan vapenmärken sitter på mjölsäckarna. De är magra, men svärden är välskötta.', '"Vår herre betalade inte", säger den äldste. "Mjölnaren gör det."'],
    val:{driv:['Driv bort dem', '', 'Hjulet börjar gå igen innan du har torkat av svärdet. Mjölnaren ger dig ett bröd och säger inget, och det är mycket sagt.'], tjanst:['Ta dem i tjänst', 'Tre svärdsmän följer med', 'De reser sig utan att fråga om lönen. Mjölnaren ser på säckarna som fattas och stänger luckan.']}},
  svardet:{namn:'Svärdet i väggen', vem:null, titel:'En inskrift', var:'Över en igenmurad port', start:['"Den som bar mig sist bar mig inte länge."', 'Under raden står två stadsnamn, huggna av samma hand.'],
    spar:['"Jag vilar där kungen sov, men inte i hans säng."', '"Räkna stenarna från fönstret. Den nionde är varm."'],
    mal:['Den nionde stenen ger efter. Bakom den ligger ett svärd insvept i en barnfilt, utan en fläck av rost.', 'Furst Alariks vakter har redan hört dunsen.'],
    val:{lamna:['Lämna det till fursten', '', 'Alarik håller svärdet en lång stund. Nästa morgon hänger en ny fana från tornet.'], behall:['Behåll det', 'En runklinga', 'Du är ute på gården innan någon har räknat stenarna. Hålet i väggen gapar bakom dig.']}},
  skogen:{namn:'Den märkta skogen', vem:null, titel:'Den äldsta i byn', var:'Under en märkt ek', start:['"De har målat vita kryss på träden. Varje kryss är någons mor."', 'Kungarikets huggare väntar bara på att marken ska torka.'],
    extra:'Under mossan ligger en gränssten med två vapen. Det ena är Kungarikets, och linjen går inte där huggarna tror.',
    mal:['Yxorna ligger framme. Förmannen har ett brev med sigill, och skogsfolket står tysta mellan träden.', 'Båda ser på dig.'],
    val:{stoppa:['Stoppa huggarna', '', 'Förmannen viker ihop brevet. "Det här får fursten höra." På kvällen tvättar någon bort kryssen, ett i taget.'], hugg:['Låt dem hugga', '', 'Det första trädet faller före middagen. Ingen skriker. De går bara därifrån.'], stenen:['Visa gränsstenen', 'Båda ger sig lite', 'De gräver fram stenen tillsammans. Ingen är nöjd, och ingen har förlorat.']}},
  hjorten:{namn:'Den vita hjorten', vem:null, titel:'Jägarens hustru', var:'Vid skogsbrynet', start:['"Han sköt den rakt i bringan. Den såg på honom och gick, och han gick efter."', 'Det var nio dagar sedan. Han var inte den förste.'],
    spar:['Klövspår i sten. Bredvid dem ligger en jaktkniv, prydligt nedlagd.', 'Nio pilar i en cirkel, alla hela. Långt borta hörs någon sjunga.'],
    mal:['Hjorten står stilla mellan två björkar. Den väntar tills du har lagt an.', 'Bakom den är gräset nedtrampat av många fötter.'],
    val:{fall:['Skjut', 'Ett ovanligt byte', 'Hjorten faller utan ett ljud. Kvar i gräset ligger en båge som ingen har tappat. Sången har tystnat.'], folj:['Följ den', '', 'I gläntan sitter sju män runt en eld som inte värmer. De reser sig när du säger deras namn.']}},
  skulden:{namn:'Ragnas skuld', alltid:1, vem:'ragna', var:'Krogen vid hamnen', start:['"Hundrafemtio guld. I går var det hundrafyrtio. Krögaren räknar fortare än jag dricker."', 'Tre karlar vid dörren har slutat låtsas att de spelar tärning.'], mal:['"Hundrafemtio guld. I går var det hundrafyrtio. Krögaren räknar fortare än jag dricker."', 'Tre karlar vid dörren har slutat låtsas att de spelar tärning.'],
    folj:['tyra', '"Vi lämnar henne inte här."'],
    val:{slass:['Dra svärdet', 'Ragna gillar det', 'Ragna är först över bordet. Efteråt ställer hon upp stolarna igen. "Jag rider med er. Jag har ändå ingenstans att sova."'], spela:['Spela om skulden', 'Ungefär varannan gång', 'Tärningarna stannar. Krögaren ser på dem, sedan på dig, och river lappen. Ragna hämtar sin stridsklubba.', 'Tärningarna stannar fel. Krögaren sopar in mynten. "En gång till?"'], betala:['Betala krögaren', 'Ragna ogillar mutor', 'Mynten försvinner under disken. Ragna följer med, men hon ser på din pung och inte på dig.']}},
  fyren:{namn:'Fyren utan låga', vem:null, titel:'Fiskaren', var:'På kajen', start:['"Tre skepp sedan nymåne. Fyren är inte trasig, den är tyst."'],
    mal:['Fyrvaktaren har gott om ved och en ny rock. "Någon betalar mig för att sova om nätterna", säger han. "Tio guld om dagen."', 'Han kan inte säga vem. Han kan säga att mynten är nya.'],
    val:{tand:['Tänd fyren', '', 'Lågan tar sig. Långt ute svarar någon med en lykta.'], tagover:['Ta över betalningen', '10 guld om dagen så länge den är släckt', 'Vaktaren rycker på axlarna och delar ut din andel. På natten hörs trä mot sten.']}},
  kistan:{namn:'Kistan från söder', vem:null, titel:'En köpman utan vagn', var:'I ett magasin', start:['"Den ska fram hel, och den ska fram stängd. Fråga inte, så slipper jag ljuga."', 'Kistan är mindre än den väger.'],
    mal:['Mottagaren har väntat. Hon ser på låset först och på dig sedan.', 'Det skramlar inte när du lyfter kistan. Den är full.'],
    val:{lamna:['Lämna den stängd', '80 guld', '"Du öppnade den inte." Det är ingen fråga. Hon skriver upp ditt namn i en mycket liten bok.'], oppna:['Öppna den', '300 guld', 'Nya mynt, hundratals, präglade i den döde kungens namn. När du ser upp har någon just lämnat dörren.']}},
};
const namnet = v => v[0].toUpperCase() + v.slice(1);
/** k: {m: kartan, arme(), get s(), gor(order)}. visa(steg) tar händelserna från servern och visar dem i tur och ordning */
export function nyttSamtal(k) {
  const d = document.createElement('div'); d.id = 'samtal'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); document.body.append(d); let ko = [], klar = null;
  const esc = t => String(t).replace(/[&<>]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;'})[c]);
  const med = id => k.s.bok.uppdrag.some(u => u.steg === 3 && (id === 'tyra' ? u.id === 'spejarna' : u.id === 'skulden'));
  function stang() { if (d.hidden) return; d.hidden = true; document.body.classList.remove('samtalar'); k.m.till(k.arme().i); const f = klar; klar = null; f?.(); }
  const nasta = () => { const x = ko.shift(); if (x) rita(x); else stang(); };
  /** kartan får bara ytan ovanför rutan (samtalstopp i sida.mjs), så att hjälten och stadens skylt alltid syns */
  const flyttaKartan = () => k.m.till(k.arme().i, true);
  function rita({id, stycken, val, stod, dar}) {
    const x = SAMTAL[id], harvem = dar || x.alltid, por = harvem && x.vem && window.STRID_DATA.hjaltar.figurer[x.vem] ? x.vem : null, f = val && x.folj && med(x.folj[0]) ? x.folj : null;
    const hoger = v => { const t = x.val[v.id], a = []; if (v.kostar) a.push(v.kostar + ' guld'); if (v.strid) a.push('Strid'); if (t[1]) { const c = / gillar /.test(t[1]) ? 'ja' : / ogillar /.test(t[1]) ? 'nej' : ''; a.push(c ? `<i class="${c}">${esc(t[1])}</i>` : esc(t[1])); } for (const [l, n] of Object.entries(v.minns)) a.push(`<i class="${n > 0 ? 'ja' : 'nej'}">${MINNS[l]} ${n > 0 ? 'gillar' : 'ogillar'} det</i>`); return a.join(' · '); };
    d.innerHTML = `<div class="sruta${por ? '' : ' utan'}">${por ? `<div class="por"><canvas data-por="${por}"></canvas></div>` : ''}<h2 id="samtalnamn">${esc(!harvem ? x.namn : x.vem ? namnet(x.vem) : x.titel)}</h2>${harvem ? `<small>${esc(x.namn)} · ${esc(x.var)}</small>` : ''}${stycken.map(t => `<p>${esc(t)}</p>`).join('')}${(stod || []).map(h => `<p class="stod"><b>${MINNS[h.trakt]}</b> ${STOD[h.ord]}.</p>`).join('')}${f ? `<div class="folj"><canvas data-por="${f[0]}"></canvas><div><b>${namnet(f[0])}:</b> ${esc(f[1])}</div></div>` : ''}<div class="val">${val ? val.map(v => `<button data-svar="${v.id}"${v.rad ? '' : ' disabled'}><b>${esc(x.val[v.id][0])}</b><span>${hoger(v)}</span></button>`).join('') + '<button data-svar=""><b>Gå härifrån</b><span>Du kan komma tillbaka</span></button>' : '<button data-svar=""><b>Fortsätt</b></button>'}</div></div>`;
    d.setAttribute('aria-labelledby', 'samtalnamn'); d.hidden = false; document.body.classList.add('samtalar'); for (const c of d.querySelectorAll('[data-por]')) window.Stridshjalte.portratt(c, c.dataset.por, 1, 'vila', Math.min(3, devicePixelRatio || 1)); flyttaKartan(); d.querySelector('button:not(:disabled)').focus({focusVisible:false});
    d.onclick = e => { const b = e.target.closest('button'); if (!b) return; const v = b.dataset.svar; if (!v) return nasta(); ko = []; stang(); k.gor({o:'valj', id, val:v}); };
  }
  d.addEventListener('keydown', e => { const l = [...d.querySelectorAll('button:not(:disabled)')], i = l.indexOf(document.activeElement); if (e.key === 'Escape') { e.stopPropagation(); nasta(); } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Tab') { e.preventDefault(); l[(i + (e.key === 'ArrowUp' || e.shiftKey ? l.length - 1 : 1)) % l.length].focus(); } });
  addEventListener('resize', () => { if (!d.hidden) flyttaKartan(); });
  const valet = id => k.s.bok.val.find(x => x.id === id)?.val;
  return {get oppen() { return !d.hidden; }, stang() { ko = []; stang(); },
    /** öppnar valet där hjälten står */
    tala(id) { const val = valet(id); if (val) rita({id, stycken:SAMTAL[id].mal, val}); },
    visa(h) { for (const x of h) { const t = SAMTAL[x.id];
        if (x.typ === 'upptackt') ko.push({id:x.id, stycken:[t.extra]}); else if (x.typ === 'miste') ko.push({id:x.id, stycken:[t.val[x.val][3]], val:valet(x.id)}); else if (x.typ === 'valt') ko.push({id:x.id, dar:!!t.vem, stycken:[t.val[x.val][2], ...(x.fullt ? ['Ryggsäcken är full, så du säljer fyndet för 150 guld.'] : [])], stod:h.filter(y => y.typ === 'stod')});
        else if (x.typ === 'uppdrag') { if (x.steg === 'framme') { const val = valet(x.id); if (val) { if (t.mal[0] === t.start[0]) ko = ko.filter(y => y.id !== x.id); ko.push({id:x.id, stycken:t.mal, val}); } } else ko.push({id:x.id, dar:x.steg === 'nytt', stycken:x.steg === 'nytt' ? t.start : [t.spar[x.n - 1]]}); } }
      if (!ko.length || !d.hidden) return Promise.resolve(); return new Promise(r => { klar = r; nasta(); }); }};
}
/** uppdragsboken: det hjälten har hört, lovat och gjort */
export function bokHtml(b) {
  const rad = u => { const x = SAMTAL[u.id]; return `<div class="rad"><span><b>${x.namn}</b><small>${u.steg === 3 ? `Dag ${u.dag}. ${x.val[u.val][0]}.` : u.steg === 1 ? `${u.n} av ${u.av} spår hittade` : 'Platsen är känd'}</small></span>${u.mal.length ? `<button data-dit="${u.mal[0]}">Visa på kartan</button>` : ''}</div>`; }, l = b.uppdrag;
  return `<div class="bokstod">${Object.entries(b.stod).map(([t, n]) => `<p><b>${MINNS[t]}</b> ${STOD[n]}</p>`).join('')}</div>${l.length ? '' : '<p>Du har inte hört om något än. Gå in i städerna och se dig omkring.</p>'}${l.filter(u => u.steg < 3).map(rad).join('')}${l.some(u => u.steg === 3) ? '<h2 class="gjort">Gjort</h2>' + l.filter(u => u.steg === 3).map(rad).join('') : ''}`;
}
