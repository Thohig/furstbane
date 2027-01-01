// Förbindelsen till resans server. Ett svar per order, och order skickas en i taget. Bryts förbindelsen ansluter den igen med nyckeln och hämtar läget.
/** så länge väntar en order på svar. Sedan bryts förbindelsen, och läget hämtas på nytt */
const SVAR = 10000;
export function anslut({adress, ver, v, ordet, nyckel, sparaNyckel, pa}) {
  let ws = null, provat = false, stangt = false, nr = 0, vantar = null, forsok = 0;
  const svara = m => { const f = vantar; vantar = null; f?.(m); };
  function oppna() {
    ws = new WebSocket(adress); let redo = false;
    ws.onopen = () => ws.send(JSON.stringify({t:'resa-hej', v, ver}));
    ws.onmessage = e => {
      const m = JSON.parse(e.data); if (m.t === 'puls') return;
      if (m.t === 'resa-valkommen') { redo = true; forsok = 0; if (m.last) { const o = ordet(); if (o) { provat = false; return ws.send(JSON.stringify({t:'resa-las', ord:o})); } return pa.last(false); } provat = false; const n = nyckel(); if (n) ws.send(JSON.stringify({t:'resa-nyckel', nyckel:n})); else pa.ingen('ny'); return; }
      if (m.t === 'resa') { if (m.nyckel) sparaNyckel(m.nyckel, m.kod); pa.resa(m); return; }
      if (m.t === 'resa-svar' || m.t === 'resa-nej' && m.nr !== undefined) return svara(m);
      if (m.t === 'resa-nej' && m.kod === 'last') { const f = provat; provat = false; return pa.last(f); } if (m.t === 'resa-nej' && m.kod === 'manga' && provat) return pa.manga();
      if (m.t === 'resa-nej') { if (m.kod === 'stangt' || m.kod === 'tagen') stangt = true; return pa.ingen(m.kod); } if (m.t === 'ladda-om') { stangt = true; return pa.ingen('ladda'); }
    };
    ws.onclose = () => { svara({t:'resa-nej', kod:'nat'}); if (stangt) return; pa.nat(false); setTimeout(oppna, Math.min(8000, 400 * 2 ** forsok++)); };
  }
  oppna();
  return {las:o => { provat = true; if (ws.readyState === 1) ws.send(JSON.stringify({t:'resa-las', ord:o})); }, sag:m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, order:o => new Promise(r => { if (ws.readyState !== 1 || vantar) return r({t:'resa-nej', kod:'nat'}); const min = ws, t = setTimeout(() => min.close(), SVAR); vantar = m => { clearTimeout(t); r(m); }; ws.send(JSON.stringify({t:'resa-o', nr:++nr, ...o})); }), bryt:() => ws.close()};
}
