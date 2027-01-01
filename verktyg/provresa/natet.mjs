// Förbindelsen till resans server. Ett svar per order, och order skickas en i taget. Bryts förbindelsen ansluter den igen med nyckeln och hämtar läget.
export function anslut({adress, ver, v, nyckel, sparaNyckel, pa}) {
  let ws = null, nr = 0, vantar = null, forsok = 0;
  const svara = m => { const f = vantar; vantar = null; f?.(m); };
  function oppna() {
    ws = new WebSocket(adress); let redo = false;
    ws.onopen = () => ws.send(JSON.stringify({t:'resa-hej', v, ver}));
    ws.onmessage = e => {
      const m = JSON.parse(e.data); if (m.t === 'puls') return;
      if (m.t === 'resa-valkommen') { redo = true; forsok = 0; const n = nyckel(); if (n) ws.send(JSON.stringify({t:'resa-nyckel', nyckel:n})); else pa.ingen('ny'); return; }
      if (m.t === 'resa') { if (m.nyckel) sparaNyckel(m.nyckel, m.kod); pa.resa(m); return; }
      if (m.t === 'resa-svar' || m.t === 'resa-nej' && m.nr !== undefined) return svara(m);
      if (m.t === 'resa-nej') return pa.ingen(m.kod); if (m.t === 'ladda-om') return pa.ingen('ladda-om');
    };
    ws.onclose = () => { svara({t:'resa-nej', kod:'nat'}); pa.nat(false); setTimeout(oppna, Math.min(8000, 400 * 2 ** forsok++)); };
  }
  oppna();
  return {sag:m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, order:o => new Promise(r => { if (ws.readyState !== 1 || vantar) return r({t:'resa-nej', kod:'nat'}); vantar = r; ws.send(JSON.stringify({t:'resa-o', nr:++nr, ...o})); }), bryt:() => ws.close()};
}
