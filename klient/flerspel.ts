// Skärmarna före partiet: de öppna spelen på startskärmen, listan, skapa ett spel och väntrummet (PLAN.md avsnitt 11), och starten av ett parti mot datorn.
//   const vy = Flerspel.bygg({rot:$('start'), app:$('app'), oppna:(k, nytt) => …, nytt:() => …, farger:[[ljus, mörk], …]})   saknar sidan serverns adress kontaktas ingen, och startskärmen säger att servern inte svarar
//   vy.visa(text)             öppnar listan, med ett meddelande om det behövs
//   vy.nytt()                 knappen Mot datorn. Frågar om ett parti redan finns, och ropar sedan på nytt (valet av rike)
//   vy.motDatorn(m)           börjar partiet m = {t:'mot-datorn', antal, langd, niva, odet, rike}. Det gamla kastas när det nya är i gång
//   Flerspel.namn([a, b])     spelarens slumpade namn på sidans språk
// Adressen är en inställning i sidan: <meta name="furstbane-server" content="wss://…/furstbane">.
// Listan hämtas med vanlig HTTP var tionde sekund medan startskärmen syns. En WebSocket öppnas först när spelaren går in i ett spel, skapar ett eller fortsätter sitt parti.
// Svarar inte servern går det inte att spela. Startskärmen säger det, med en knapp för att försöka igen.
/** En rad ur /lista: ett öppet spel */
interface Oppetspel { id: string; vard: Namn; antal: number; inne: number; tomma: string; langd: string; niva?: string }
type Rumsplats = Ut<'rum'>['platser'][number];
/** Meddelandet som öppnar ett rum. Efter knappen Mot datorn finns först bara t, resten kommer från valet av rike */
type Rumsstart = { t: 'skapa' | 'ga-in' | 'ga-in-kod' | 'mot-datorn'; id?: string; kod?: string; privat?: boolean; datorer?: number; antal?: number; tomma?: string; langd?: string; niva?: string; odet?: boolean; rike?: number | null };
/** nu är det innehåll som senast sattes, så att samma sak inte ritas om */
type Ritad = HTMLElement & { nu?: string | null };
type Knapprad = [id: string, text: string, go?: boolean | null, av?: boolean];
interface Flerspelsval { rot: HTMLElement; app: HTMLElement; /** nytt: partiet börjar nu och är mot datorn */ oppna(k: Serverkoppling, nytt: boolean): void; nytt(): void; farger: string[][] }
interface Flerspelsvyn {
  visa(text?: string): void; nytt(): void; /** knappen Spela: mot datorn, ett öppet spel eller en privat match */ valj(): void; motDatorn(m: Rumsstart): void;
  readonly vy: string | null; readonly lista: Oppetspel[] | false | null; readonly K: Serverkoppling | null;
}
declare var Flerspel: { bygg(o: Flerspelsval): Flerspelsvyn; namn(n: readonly number[]): string };
((root: typeof globalThis) => {
'use strict';
const txt = (...a: [string, Textdata?]) => root.Sprak.t(...a), namn = (n: readonly number[]) => txt('namn.a.' + n[0]) + ' ' + txt('namn.b.' + n[1]);
const HAMTA = 10000, IGEN = 30000, TAK = 7000, FAS = 'data-f';
const NAT: { [lage: string]: string } = {bruten:'nat.bruten', omstart:'nat.omstart', annanflik:'nat.annanflik', laddaom:'nat.laddaom', uppdaterad:'nat.uppdaterad', stilla:'nat.stilla', gammalt:'nat.gammalt', fullt:'nat.fullt', nere:'fler.nere'};
const NEJ: { [kod: string]: string } = {fullt:'nej.fullt', borta:'nej.borta', startat:'nej.startat', rike:'nej.rike', 'server-full':'nej.serverfull', manga:'nej.manga', ensam:'rum.ensam', nyckel:'nat.gammalt', kod:'nej.kod'};
const heltal = (x: unknown, a: number, b: number) => Number.isInteger(x) && (x as number) >= a && (x as number) <= b, arNamn = (n: unknown) => Array.isArray(n) && n.length === 2 && n.every(x => heltal(x, 0, 23));
// bara rader som ser ut som avtalet säger visas
const giltig = (r: Oppetspel | null) => r && /^[a-z0-9]{6}$/.test(r.id) && arNamn(r.vard) && heltal(r.antal, 2, 4) && heltal(r.inne, 1, 3) && /^(ai|tom)$/.test(r.tomma) && /^(normal|kort)$/.test(r.langd) && (r.niva === undefined || /^(latt|normal|svar)$/.test(r.niva));

function bygg({rot, app, oppna, nytt:valjRike, farger}: Flerspelsval): Flerspelsvyn {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="furstbane-server"]'), given = (meta && meta.content || '').trim().replace(/\/+$/, ''), adress = /^wss?:\/\/./.test(given) ? given : '';
  const Koppling = root.Koppling, q = (e: Element, s: string) => e.querySelector<HTMLElement>(s)!; Koppling.adress = adress;

  // ---- startskärmen: knappen och de tre senaste spelen ovanför den
  const remsa: Ritad = document.createElement('section'), nav = q(rot, 'nav');
  remsa.id = 'oppna'; remsa.dataset.aria = 'fler.rubrik'; remsa.hidden = true; nav.before(remsa);
  // ---- rutan
  const ruta = document.createElement('div'); ruta.className = 'ov'; ruta.id = 'fler'; ruta.hidden = true;
  for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'fRub']]) ruta.setAttribute(k, v);
  ruta.innerHTML = '<div><div id="fIn"></div><p id="fLage"></p><p id="fSag" role="status"></p><div class="row" id="fKnp"></div></div>'; rot.after(ruta);
  const inne: Ritad = q(ruta, '#fIn'), sag = q(ruta, '#fSag'), knp: Ritad = q(ruta, '#fKnp'), rad: Ritad = q(ruta, '#fLage');

  let vy: string | null = null, lista: Oppetspel[] | false | null = null, besked = '', K: Serverkoppling | null = null, forst: FranKlient | null = null, varRum = false, timer = 0, hamtar = 0, efter: Rumsstart | null = null, solo: { igen(): void } | null = null; // solo: {igen} medan ett parti mot datorn börjar eller fortsätts, då stannar beskeden i en egen ruta. lista: null innan den har hämtats, false när servern inte svarar
  const val: { antal: number; tomma: string; langd: string; niva: string; odet: boolean; rike: number | null; /** bara i en privat match: så många bjuds in, och så många spelar datorn */ vanner: number; datorer: number; kod: string } = {kod:'', vanner:1, datorer:2, antal:4, tomma:'ai', langd:'normal', niva:'normal', odet:true, rike:null}; let motor: Motor | null = null; // motorn ger talen i texten om partiets längd. Hämtas först när någon skapar ett spel eller står i ett väntrum

  // ---- listan
  const serStart = () => !rot.hidden && !document.hidden && (!vy || vy === 'valj' || vy === 'lista' || vy === 'ansluter' && !K);
  async function hamta() {
    clearTimeout(timer); if (!serStart()) return; const nr = ++hamtar; let ny: Oppetspel[] | false = false;
    if (adress) try {
      const s = new AbortController(), t = setTimeout(() => s.abort(), TAK);
      try { const r = await fetch(adress.replace(/^ws/, 'http') + '/lista', {signal:s.signal, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'}); if (r.ok) ny = root.Sprak.rensa(await r.json()); else if (r.status === 429) ny = lista || []; /* servern är uppe men vill ha lugnare takt */ } finally { clearTimeout(t); }
      ny = Array.isArray(ny) && ny.filter(giltig);
    } catch (e) { ny = false; }
    if (nr !== hamtar) return; lista = ny; if (ny && besked === 'fler.nere') besked = ''; ritaStart(); if (vy === 'lista' || vy === 'valj') rita(); clearTimeout(timer); if (serStart()) timer = setTimeout(hamta, ny ? HAMTA : IGEN);
  }
  // ett parti från det gamla ensamspelet går att fortsätta utan server
  const nere = () => q(nav, '#s1').hidden || !q(nav, '#s1').dataset.pagar ? 'fler.nere' : 'fler.nere.gamla';
  const platsText = (r: Oppetspel) => `${txt('fler.rad', {n:r.inne, av:r.antal})}`, tomText = (t: string) => txt(t === 'ai' ? 'fler.tomma.ai' : 'fler.tomma.tom'), nivaText = (n?: string) => txt('niva.' + (n || 'normal')), langdText = (l: string) => txt(l === 'kort' ? 'fler.langd.kort' : 'fler.langd.normal');
  const rubrik = (p: Sparadplats) => p.slut ? 'start.resultat' : 'fler.fortsatt'; // ett parti som är slut går bara att titta på
  const vem = (p: Sparadplats) => p.ensam ? `<small>${txt('start.motdatorn')}</small>` : arNamn(p.namn) ? `<small>${namn(p.namn)}</small>` : '';
  function ritaStart() {
    const p = Koppling.plats(), L = lista || [], h: string[] = [];
    if (lista === false) { byt(remsa, `<p role="status">${txt(nere())}</p><div><button class="go" ${FAS}="s-igen">${txt('nat.igen')}</button></div>`); remsa.hidden = false; return; }
    if (p && (lista || p.ensam)) h.push(`<button class="go" ${FAS}="s-fortsatt"><b>${txt(rubrik(p))}</b>${vem(p)}</button>`);
    for (const r of L.slice(0, 3 - h.length)) h.push(`<button data-id="${r.id}" ${FAS}="s-${r.id}"><b>${namn(r.vard)}</b><small>${platsText(r)}<br>${langdText(r.langd)}${r.tomma === 'ai' ? `<br>${txt('niva.datorn', {niva:nivaText(r.niva)})}` : ''}</small><em>${txt('fler.gain')}</em></button>`);
    byt(remsa, h.length ? `${L.length ? `<h2>${txt('fler.oppna.antal', {n:L.length})}</h2>` : p && p.ensam ? '' : `<h2>${txt('fler.knapp')}</h2>`}<div>${h.join('')}</div>` : ''); remsa.hidden = !h.length;
  }
  remsa.onclick = e => { const b = (e.target as Element).closest('button'); if (!b) return; if (b.dataset.id) gaIn(b.dataset.id); else if (b.getAttribute(FAS) === 's-igen') { b.textContent = txt('fler.ansluter'); remsa.nu = null; hamta(); } else fortsatt(); };

  // Byter innehåll utan att tappa tangentbordets plats. Knappar och val känns igen på data-f
  function byt(e: Ritad, html: string) { if (e.nu !== html) { const a = document.activeElement, f = e.contains(a) ? a!.getAttribute(FAS) : null; e.innerHTML = e.nu = html; if (f) { const b = q(e, `[${FAS}="${f}"]:not(:disabled)`); if (b) b.focus({preventScroll:true}); } } }
  const knappar = (L: (Knapprad | false | null)[]) => (L.filter(Boolean) as Knapprad[]).map(([id, k, go, av]) => `<button ${FAS}="${id}" class="${go ? 'go' : ''}" ${av ? 'disabled' : ''}>${txt(k)}</button>`).join('');
  // val med riktiga radioknappar: piltangenter, skärmläsare och en synlig prick kommer med
  const radio = (grupp: string, varde: string | number, vald: boolean, text: string | number, av?: boolean, mer = '') => `<label class="fVal ${vald ? 'pa' : ''} ${av ? 'av' : ''}"><input type="radio" name="f-${grupp}" value="${varde}" ${FAS}="${grupp}-${varde}" ${vald ? 'checked' : ''} ${av ? 'disabled' : ''}>${mer}<span>${text}</span></label>`;
  const falt = (rub: string, kl: string, h: string) => `<fieldset class="${kl}"><legend>${txt(rub)}</legend>${h}</fieldset>`;
  const antalVal = (n: number, minst: number) => falt('fler.antal', 'fRad', [2, 3, 4].map(x => radio('antal', x, x === n, x, x < minst)).join(''));
  const tomVal = (t: string) => falt('fler.tomma', 'fRad', ['ai', 'tom'].map(x => radio('tomma', x, x === t, tomText(x))).join(''));
  const vannerVal = (n: number, minst: number) => falt('privat.vanner', 'fRad', [1, 2, 3].map(x => radio('vanner', x, x === n, x, x < minst)).join('')), datorerVal = (n: number, vanner: number) => falt('privat.datorer', 'fRad', [0, 1, 2].map(x => radio('datorer', x, x === n, x, x > 3 - vanner)).join(''));
  const ren = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8), visaKod = (k: string) => k.length > 4 ? k.slice(0, 4) + '-' + k.slice(4) : k; // koden skrivs i två grupper, och läses utan streck och mellanslag
  const nivaVal = (n: string, tomma: string) => tomma === 'ai' ? falt('niva.rubrik', 'fRad', ['latt', 'normal', 'svar'].map(x => radio('niva', x, x === n, nivaText(x))).join('')) : ''; // bara när datorn fyller platserna
  function langdRad(l: string, antal: number) { // beskrivningen med talen för så många furstar
    if (!motor) { Koppling.flermotor().then(M => { motor = M; if (vy === 'skapa' || vy === 'privat' || vy === 'rum') rita(); }, () => {}); return ''; }
    const R = motor.motorForAntal(antal, l === 'kort' ? 'kort' : undefined); return txt(`langd.${l}.text`, {n:R.MAXT, bitar:R.DIG});
  }
  const langdVal = (l: string, antal: number) => falt('start.langd', 'fLangd', ['normal', 'kort'].map(x => radio('langd', x, x === l, `<b>${txt('langd.' + x)}</b><small>${langdRad(x, antal)}</small>`)).join(''));
  const odetVal = (med: boolean) => falt('ode.val', 'fRad', [true, false].map(x => radio('odet', x ? 'med' : 'utan', x === med, txt(x ? 'ode.val.med' : 'ode.val.utan'))).join(''));
  const rikeVal = (vald: number | null, tagna: { [rike: number]: string }) => falt('rum.rike', 'fRiken', [0, 1, 2, 3].map(f => radio('rike', f, f === vald, `<b>${txt('rike.' + f)}</b><small>${tagna[f] ? tagna[f] : txt(`rike.${f}.drag`)}</small>`, !!tagna[f], `<img src="img/rike/${f}.webp" width="900" height="420" alt="">`)).join('') + radio('rike', 'x', vald == null, `<b>${txt('rum.rike.lottas')}</b>`, false));

  // ---- vyerna. Varje ger [innehåll, knappar, raden ovanför knapparna]
  const VY: { [vy: string]: () => [innehall: string, knappar: string, rad?: string] } = {
    valj() { const L = lista || [], rad = (id: string, mer = '') => `<button class="fRadk" ${FAS}="val-${id}"><b>${txt(`spela.${id}`)}</b><small>${txt(`spela.${id}.text`)}${mer}</small></button>`;
      return [`<h2 id="fRub">${txt('spela.rubrik')}</h2>${rad('dator')}${rad('oppet', L.length ? ` ${txt('fler.oppna.antal', {n:L.length})}.` : '')}${rad('privat')}${rad('aventyr')}`, knappar([['kod', 'privat.harkod'], ['stang', 'fler.tillbaka']])]; },
    privat:() => [`<h2 id="fRub">${txt('spela.privat')}</h2><p>${txt('privat.text')}</p>${vannerVal(val.vanner, 1)}${datorerVal(val.datorer, val.vanner)}${val.datorer ? nivaVal(val.niva, 'ai') : ''}${odetVal(val.odet)}${langdVal(val.langd, 1 + val.vanner + val.datorer)}${rikeVal(val.rike, {})}`, knappar([['privat-ja', 'privat.skapa', true], ['valj', 'fler.tillbaka']])],
    kod:() => [`<h2 id="fRub">${txt('privat.harkod')}</h2><p>${txt('privat.kod.text')}</p><label class="fKod"><span>${txt('privat.kod')}</span><input ${FAS}="kodruta" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${visaKod(val.kod)}"></label>`, knappar([['kod-ja', 'fler.gain', true], ['valj', 'fler.tillbaka']])],
    lista() {
      const p = Koppling.plats(), L = lista || [];
      return [`<h2 id="fRub">${txt('fler.rubrik')}</h2>` + (p ? `<button class="fRadk go" ${FAS}="fortsatt"><b>${txt(rubrik(p))}</b>${vem(p)}</button>` : '')
        + (lista === null ? `<p>${txt('fler.ansluter')}</p>` : lista === false ? besked === 'fler.nere' ? '' : `<p>${txt(nere())}</p>` : !L.length ? `<p>${txt('fler.inga')}</p>`
        : `<ul class="fSpel">${L.map(r => `<li><span><b>${namn(r.vard)}</b><small>${platsText(r)}. ${r.tomma === 'ai' ? txt('niva.fyller', {niva:nivaText(r.niva).toLowerCase()}) : tomText(r.tomma)}. <b class="fL ${r.langd}">${langdText(r.langd)}</b></small></span><button data-id="${r.id}" ${FAS}="in-${r.id}" aria-label="${txt('fler.gain')}: ${namn(r.vard)}">${txt('fler.gain')}</button></li>`).join('')}</ul>`),
      knappar([besked === 'nat.laddaom' && ['nyladd', 'nat.laddaom.knapp', true], lista && ['skapa', 'fler.skapa', !p], lista === false && ['hamta', 'nat.igen', true], ['stang', 'fler.tillbaka']])];
    },
    skapa:() => [`<h2 id="fRub">${txt('fler.skapa')}</h2>${antalVal(val.antal, 2)}${tomVal(val.tomma)}${nivaVal(val.niva, val.tomma)}${odetVal(val.odet)}${langdVal(val.langd, val.antal)}${rikeVal(val.rike, {})}`, knappar([['skapa-ja', 'fler.skapa', true], ['lista', 'fler.tillbaka']])],
    byter:() => [`<h2 id="fRub">${txt('fler.byter')}</h2><p>${txt('fler.byter.text')}</p>`, knappar([['fortsatt', 'fler.fortsatt', true], ['byter-ja', 'fler.byter.ja'], [efter && efter.t === 'mot-datorn' ? 'stang' : 'lista', 'fler.tillbaka']])],
    // varför ett parti mot datorn inte gick att börja eller fortsätta
    besked:() => [`<h2 id="fRub">${txt('start.motdatorn')}</h2>`, knappar([besked === 'nat.laddaom' ? ['nyladd', 'nat.laddaom.knapp', true] : !/^nat\.(gammalt|uppdaterad)$/.test(besked) && ['igen', 'nat.igen', true], ['stang', 'fler.tillbaka']])],
    ansluter:() => [`<h2 id="fRub">${txt(solo ? 'start.motdatorn' : 'fler.knapp')}</h2><p>${txt('fler.ansluter')}</p>`, knappar([['avbryt', 'fler.tillbaka']])],
    rum() {
      const r = K!.rum!, L = r.platser, jag = L[r.jag], vard = r.vard === r.jag, med = L.filter(x => x.namn).length, tagna: { [rike: number]: string } = {}; for (const x of L) if (x !== jag && x.namn && x.rike != null) tagna[x.rike] = namn(x.namn);
      const sate = (x: Rumsplats, i: number) => x.namn ? `<li class="${i === r.jag ? 'jag' : ''}"><i ${x.rike == null ? 'class="lott"' : `style="background:${farger[x.rike][0]}"`}></i><span><b>${namn(x.namn)}${i === r.jag ? ` (${txt('rum.du')})` : ''}</b><small>${x.rike == null ? txt('rum.rike.lottas') : txt('rike.' + x.rike)}${i === r.vard ? ` · ${txt('rum.vard')}` : ''}${x.ansluten ? '' : ` · ${txt('rum.borta')}`}</small></span></li>` : `<li class="ledig"><i></i><span><b>${txt('rum.ledig')}</b><small>${txt(r.tomma === 'ai' ? 'rum.ledig.ai' : 'rum.ledig.tom')}</small></span></li>`;
      const datorer = r.datorer || 0, ai = r.kod ? datorer ? 'ai' : 'tom' : r.tomma, datorn = `<li class="ledig"><i></i><span><b>${txt('privat.datorn')}</b><small>${txt('niva.datorn', {niva:nivaText(r.niva)})}</small></span></li>`.repeat(datorer);
      const bjud = r.kod ? `<div class="fBjud"><span>${txt('privat.kod')}</span><output id="fKod">${visaKod(r.kod)}</output><button ${FAS}="kopiera">${txt('privat.kopiera')}</button></div>` : '';
      const lage = r.frist != null ? '<b id="fNed" role="timer"></b>' : med < 2 ? txt('rum.ensam') : vard ? '' : txt('rum.vantarvard', {namn:namn(L[r.vard].namn!)});
      return [`<h2 id="fRub">${txt('rum.rubrik')}</h2><p>${txt('rum.dittnamn', {namn:`<b>${namn(jag.namn!)}</b>`})}</p>${bjud}${vard ? '' : `<p class="fLangdrad"><b>${langdText(r.langd)}.</b> ${langdRad(r.langd, r.antal)}</p>${ai === 'ai' ? `<p class="fNivarad">${txt('niva.rum', {niva:nivaText(r.niva)})}</p>` : ''}<p class="fNivarad">${txt(r.odet ? 'ode.rum.med' : 'ode.rum.utan')}</p>`}<ul class="fPlatser">${L.map(sate).join('')}${datorn}</ul>${rikeVal(jag.rike, tagna)}${vard ? (r.kod ? vannerVal(L.length - 1, med - 1) + datorerVal(datorer, L.length - 1) : antalVal(r.antal, Math.max(2, med)) + tomVal(r.tomma)) + nivaVal(r.niva, ai) + odetVal(r.odet) + langdVal(r.langd, r.antal) : ''}`,
        knappar([vard && ['starta', 'rum.starta', true, med < 2], ['lamna', 'rum.lamna']]), lage];
    },
  };
  function rita(ny?: boolean) {
    if (!vy) return; const [a, b, c = ''] = VY[vy](); byt(inne, a); byt(knp, b); byt(rad, c); const n = K && vy === 'rum' && K.nat.lage !== 'pa' ? NAT[K.nat.lage] || 'nat.bruten' : besked, t = n ? txt(n === 'fler.nere' ? nere() : n) : ''; if (sag.textContent !== t) sag.textContent = t; ruta.dataset.vy = vy; ned();
    if (ny) { ruta.scrollTop = ruta.firstElementChild!.scrollTop = 0; } if (!ruta.contains(document.activeElement)) { const f = q(ruta, '.go:not(:disabled)') || q(ruta, 'button:not(:disabled)'); if (f) f.focus({preventScroll:true}); }
  }
  function ga(v: string, text = '') { const bytt = vy !== v; vy = v; besked = text; if (ruta.hidden) { ruta.hidden = false; rot.inert = app.inert = true; } if (bytt && document.activeElement) (document.activeElement as HTMLElement).blur(); rita(bytt); if (bytt && v === 'lista') hamta(); }
  function visa(text?: string) { slapp(); if (solo && text) return ga('besked', text); solo = null; ga('lista', text); }
  function dolj(tillStart?: boolean) { vy = null; solo = null; ruta.hidden = true; rot.inert = app.inert = false; for (const e of [inne, knp, rad]) { e.nu = null; e.innerHTML = ''; } if (tillStart) { const f = q(nav, '#s2'); efter = null; ritaStart(); hamta(); f.focus({preventScroll:true}); } }
  const ned = () => { const e = q(rad, '#fNed'); if (e && K && K.rum && K.rum.frist != null) e.textContent = txt('rum.startar', {n:Math.max(0, Math.ceil((K.rum.frist - performance.now()) / 1000))}); };
  setInterval(ned, 250);

  // ---- förbindelsen fram till att partiet börjar. Därefter sköter index.html den
  function slapp() { const k = K; K = null; forst = null; varRum = false; if (k) k.stang(); }
  function anslut(meddelande: Rumsstart | null, nyckel: string | null, kastas?: string | null) { // meddelande: skapa, ga-in eller mot-datorn. nyckel: platsen som ska fortsätta, null för en ny. kastas: nyckeln till partiet som ersätts
    slapp(); const k = K = Koppling.server({nyckel}); forst = meddelande as FranKlient | null; ga('ansluter');
    const pa = <H extends keyof Kopplingsrop>(n: H, f: (...a: Kopplingsrop[H]) => void) => k.pa(n, (...a: Kopplingsrop[H]) => { if (k === K) f(...a); });
    pa('anslutning', nat => {
      if (nat.lage === 'pa') { if (forst) { const m = forst; forst = null; k.sag(m); } else if (varRum) rita(); return; }
      if (nat.lage === 'ansluter' || varRum && /^(bruten|omstart)$/.test(nat.lage)) { if (varRum) rita(); return; } // ett avbrott i väntrummet: platsen finns kvar en minut
      visa(NAT[nat.lage] === 'nat.bruten' ? 'fler.nere' : NAT[nat.lage] || 'fler.nere'); if (nat.lage === 'nere' || nat.lage === 'bruten') { lista = false; rita(); ritaStart(); }
    });
    pa('rum', () => { varRum = true; if (kastas) { kasta(kastas); kastas = null; } val.kod = ''; ga('rum'); });
    pa('nej', kod => {
      if (vy === 'rum' && !/^(borta|nyckel)$/.test(kod)) { besked = NEJ[kod] || 'nej.order'; return rita(); }
      if (!varRum && meddelande && meddelande.t === 'ga-in-kod') { slapp(); return ga('kod', NEJ[kod] || 'nej.order'); } // koden står kvar, så att den går att rätta
      const rum = varRum; if (rum) k.glom(); visa(rum && kod === 'nyckel' ? 'nej.borta' : solo && kod === 'server-full' ? 'ensam.fullt' : NEJ[kod] || 'nej.order');
    });
    k.redo.then(() => { if (k !== K) return; K = null; varRum = false; dolj(); if (kastas) kasta(kastas); }); oppna(k, !!meddelande && !!solo); // partiet har börjat
  }
  const fortsatt = () => { const p = Koppling.plats(); solo = p && p.ensam ? {igen:fortsatt} : null; if (p) { anslut(null, p.nyckel); const k = K!; k.redo.then(() => { if (k.jagLage.taget) k.har(true); }); } }; // den som väljer att fortsätta vill ha platsen, och ska inte behöva säga det en gång till
  // En webbläsare har en plats i taget. Den gamla lämnas ordentligt, så att de andra slipper vänta på den
  const upptagen = () => { const p = Koppling.plats(); return !!p && !p.slut; }; // ett parti som är slut finns det inget kvar att lämna i
  function ny(meddelande: Rumsstart) { solo = null; if (upptagen()) { efter = meddelande; return ga('byter'); } anslut(meddelande, null); }
  const gaIn = (id: string) => ny({t:'ga-in', id});
  // ger true när den gamla platsen är lämnad. Går servern inte att nå finns platsen kvar
  function lamnaGamla() {
    slapp(); const k = K = Koppling.server({nyckel:Koppling.plats()!.nyckel}); ga('ansluter');
    return new Promise<boolean>(r => {
      const klar = (ok: boolean, text?: string) => { clearTimeout(t); if (k !== K) return r(false); k.stang(); K = null; if (ok) k.glom(); else visa(text); r(ok); }, t = setTimeout(() => klar(false, 'fler.nere'), TAK);
      k.pa('anslutning', (n: Natlage) => { if (n.lage === 'pa') { k.sag({t:'lamna', kasta:true}); klar(true); } else if (/^(gammalt|uppdaterad|fullt)$/.test(n.lage)) klar(true); else if (n.lage !== 'ansluter') klar(false, n.lage === 'bruten' ? 'fler.nere' : NAT[n.lage]); });
    });
  }

  function valj() { solo = null; ga('valj'); hamta(); }
  // ---- mot datorn
  function nytt() {
    efter = {t:'mot-datorn'}; if (lista === false) { solo = {igen:nytt}; ga('ansluter'); hamta().then(() => { if (vy === 'ansluter' && !K) lista ? nytt() : ga('besked', 'fler.nere'); }); return; }
    if (upptagen()) return ga('byter'); if (vy) dolj(true); valjRike();
  }
  function motDatorn(m: Rumsstart) { const g = Koppling.plats(); solo = {igen:() => motDatorn(m)}; efter = {t:'mot-datorn'}; anslut(m, null, g && g.nyckel); }
  // Det gamla partiet, när det nya redan är i gång: mot datorn glöms det, med andra tar datorn över. Går det inte att nå försvinner det av sig självt
  function kasta(nyckel: string) {
    const k = Koppling.server({nyckel}), slut = () => { clearTimeout(t); k.stang(); }, t = setTimeout(slut, TAK);
    k.pa('anslutning', (n: Natlage) => { if (n.lage === 'pa') { k.sag({t:'lamna', kasta:true}); slut(); } else if (n.lage !== 'ansluter') slut(); });
  }

  const GOR: { [knapp: string]: () => void } = {
    valj, 'val-dator':nytt, 'val-oppet':() => visa(), 'val-privat':() => ga('privat'), 'val-aventyr':() => { location.href = 'aventyr.html' + location.search; }, privat:() => ga('privat'), kod:() => ga('kod'),
    igen:() => solo ? solo.igen() : visa(), hamta:() => { lista = null; rita(); hamta(); },
    stang:() => { slapp(); dolj(!rot.hidden); }, lista:() => visa(), avbryt:() => solo ? GOR.stang() : visa(), skapa:() => ga('skapa'), fortsatt,
    'privat-ja':() => ny({t:'skapa', privat:true, antal:1 + val.vanner + val.datorer, datorer:val.datorer, tomma:'tom', langd:val.langd, niva:val.niva, odet:val.odet, rike:val.rike}),
    'kod-ja':() => { val.kod = ren((q(inne, 'input') as HTMLInputElement).value); inne.nu = null; if (!/^[A-HJKMNP-Z2-9]{8}$/.test(val.kod)) { besked = 'nej.kod'; return rita(); } ny({t:'ga-in-kod', kod:val.kod}); },
    kopiera:() => { const e = q(inne, '#fKod'), b = q(inne, `[${FAS}=kopiera]`), markera = () => { const s = getSelection()!; s.removeAllRanges(); const r = document.createRange(); r.selectNodeContents(e); s.addRange(r); }; if (navigator.clipboard) navigator.clipboard.writeText(e.textContent!).then(() => { b.textContent = txt('privat.kopierad'); setTimeout(() => { if (b.isConnected) b.textContent = txt('privat.kopiera'); }, 2000); }, markera); else markera(); }, // går det inte att kopiera markeras koden i stället
    'skapa-ja':() => ny({t:'skapa', antal:val.antal, tomma:val.tomma, langd:val.langd, niva:val.niva, odet:val.odet, rike:val.rike}),
    'byter-ja':async () => { const m = efter!; if (m.t === 'mot-datorn') { dolj(true); return valjRike(); } if (m.t === 'ga-in-kod') return anslut(m, null, Koppling.plats() && Koppling.plats()!.nyckel); /* det gamla lämnas först när koden visade sig vara rätt */ if (!Koppling.plats() || await lamnaGamla()) anslut(m, null); }, nyladd:() => location.reload(),
    starta:() => { besked = ''; K!.sag({t:'starta'}); },
    lamna:() => { K!.sag({t:'lamna'}); K!.glom(); visa(); },
  };
  ruta.addEventListener('click', e => { const b = (e.target as Element).closest('button'); if (!b || b.disabled) return; if (b.dataset.id) gaIn(b.dataset.id); else GOR[b.getAttribute(FAS)!](); });
  ruta.addEventListener('change', e => {
    const [g, v] = (e.target as Element).getAttribute(FAS)!.split('-'), x = /^(antal|vanner|datorer)$/.test(g) ? +v : g === 'rike' ? v === 'x' ? null : +v : g === 'odet' ? v === 'med' : v;
    if (g === 'kodruta') return; if (vy === 'privat') { (val as { [grupp: string]: unknown })[g] = x; val.datorer = Math.min(val.datorer, 3 - val.vanner); return rita(); }
    if (vy === 'skapa') { (val as { [grupp: string]: unknown })[g] = x; return rita(); } if (vy !== 'rum') return; besked = '';
    const {antal, tomma, langd, niva, odet, kod, datorer = 0} = K!.rum!; if (kod && /^(vanner|datorer)$/.test(g)) { const v = g === 'vanner' ? x as number : antal - datorer - 1, d = Math.min(g === 'datorer' ? x as number : datorer, 3 - v); inne.nu = null; if (!K!.sag({t:'val', antal:1 + v + d, datorer:d, tomma, langd, niva, odet} as FranKlient)) rita(); return; }
    if (!K!.sag((g === 'rike' ? {t:'rike', rike:x} : {t:'val', antal, tomma, langd, niva, odet, ...(kod ? {datorer} : null), [g]:x}) as FranKlient)) { inne.nu = null; rita(); } // utan förbindelse gäller det servern senast sade
    else inne.nu = null; // valet syns redan. Säger servern nej ritas det gamla tillbaka
  });
  // Escape går ett steg tillbaka, men lämnar aldrig ett väntrum
  ruta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && (e.repeat || (e.target as HTMLInputElement).type === 'radio')) e.preventDefault(); /* annars trycker samma tangent ned knappen i nästa vy */ if (e.key === 'Enter' && !e.repeat && (e.target as HTMLInputElement).type === 'radio') { const g = q(knp, '.go:not(:disabled)'); if (g && (vy === 'skapa' || vy === 'privat')) g.click(); } if (e.key === 'Enter' && !e.repeat && (e.target as HTMLElement).getAttribute(FAS) === 'kodruta') { e.preventDefault(); GOR['kod-ja'](); return; } if (e.key === 'Escape' && vy !== 'rum') { e.preventDefault(); if (vy === 'kod' || vy === 'privat') return valj(); GOR[vy === 'valj' || vy === 'lista' || vy === 'besked' || vy === 'ansluter' && solo || vy === 'byter' && efter!.t === 'mot-datorn' ? 'stang' : 'lista'](); } });
  document.addEventListener('visibilitychange', hamta); new MutationObserver(() => { if (!rot.hidden) { ritaStart(); hamta(); } else clearTimeout(timer); }).observe(rot, {attributes:true, attributeFilter:['hidden']}); hamta();
  return {visa, nytt, valj, motDatorn, get vy() { return vy; }, get lista() { return lista; }, get K() { return K; }};
}
root.Flerspel = {bygg, namn};
})(globalThis);
