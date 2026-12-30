// Fursten spelar som datorn men värderar saker annorlunda. Exempel: --strategi vikter:aiStad=90,aiHuvud=160 går hårdare åt andra furstars städer.
// Vikterna är talen som börjar med ai, och spana, i motorns REGEL. De gäller bara medan just den här fursten ger order.
'use strict';
module.exports = text => {
  const v = Object.fromEntries(text.split(',').filter(Boolean).map(x => { const [k, t] = x.split('='); if (!k || t === '' || !isFinite(t)) throw new Error('Skriv vikterna som aiStad=90,aiHuvud=160'); return [k.trim(), +t]; }));
  return {
    namn:'andra vikter: ' + text,
    kolla(E) { if (!Object.keys(v).length) throw new Error('Strategin vikter behöver minst en vikt, till exempel vikter:aiStad=90'); const fel = Object.keys(v).filter(k => !(k === 'spana' || /^ai/.test(k)) || !E.REGEL || !(k in E.REGEL)); if (fel.length) throw new Error('Motorn har ingen vikt för datorn som heter ' + fel.join(', ')); },
    order({E, dator}) { const forut = {}; for (const k in v) { forut[k] = E.REGEL[k]; E.REGEL[k] = v[k]; } try { dator(); } finally { Object.assign(E.REGEL, forut); } },
  };
};
