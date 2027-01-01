/* Byggd av bygg.mjs från delat/kontroll.ts. Ändra inte här. 2a344d57e47461bf */ // Fältkontroll utan beroenden. En kontroll svarar null när värdet stämmer, annars vägen till felet.
// Typen följer med kontrollen (Typ<typeof x>), så att den bara skrivs på ett ställe.
// Objekt är alltid stängda: ett okänt fält är ett fel. Det är så en läcka i ett svar från servern upptäcks.















const arObjekt = (v         )                               => typeof v === 'object' && v !== null && !Array.isArray(v);

export const heltal = (min        , max        )                   => (v, vag) =>
  Number.isInteger(v) && (v          ) >= min && (v          ) <= max ? null : vag;
export const tal                   = (v, vag) => (Number.isFinite(v) ? null : vag);
export const sant                    = (v, vag) => (typeof v === 'boolean' ? null : vag);
export const text = (monster        )                   => (v, vag) => (typeof v === 'string' && monster.test(v) ? null : vag);
/** ett av de uppräknade värdena, null går bra att räkna upp */
export const en =                                                      (...varden   )                      => (v, vag) =>
  (varden                      ).includes(v) ? null : vag;
export const ellerNull =    (k             )                     => (v, vag) => (v === null ? null : k(v, vag));
export const valfri =    (k             )            => Object.assign((v         , vag        ) => k(v, vag), { valfri: true          });

export const lista =    (k             , max = 10_000)                => (v, vag) => {
  if (!Array.isArray(v) || v.length > max) return vag;
  for (let i = 0; i < v.length; i++) { const fel = k(v[i], `${vag}[${i}]`); if (fel) return fel; }
  return null;
};
/** en lista med fast längd, till exempel [ruta, mark, väg] */
export const tupel =                                           (...ks   )                                                    => (v, vag) => {
  if (!Array.isArray(v) || v.length !== ks.length) return vag;
  for (let i = 0; i < ks.length; i++) { const fel = ks[i](v[i], `${vag}[${i}]`); if (fel) return fel; }
  return null;
};
export const objekt =                       (falt   )                      => (v, vag) => {
  if (!arObjekt(v)) return vag;
  for (const k of Object.keys(v)) if (!Object.hasOwn(falt, k)) return `${vag}.${k}`;
  for (const k of Object.keys(falt)) {
    const har = Object.hasOwn(v, k) && v[k] !== undefined;
    if (!har) { if ('valfri' in falt[k]) continue; return `${vag}.${k}`; }
    const fel = falt[k](v[k], `${vag}.${k}`); if (fel) return fel;
  }
  return null;
};
/** ett uppslag med fria nycklar av en viss form, till exempel trupp-id → order */
export const uppslag =    (nyckel        , k             , max = 200)                                    => (v, vag) => {
  if (!arObjekt(v)) return vag;
  const nycklar = Object.keys(v);
  if (nycklar.length > max) return vag;
  for (const n of nycklar) { if (!nyckel.test(n)) return `${vag}.${n}`; const fel = k(v[n], `${vag}.${n}`); if (fel) return fel; }
  return null;
};
/** någon av formerna. Vägen till felet blir hela värdet, eftersom ingen form passade */
export const nagon =                                           (...ks   )                           => (v, vag) =>
  ks.some(k => k(v, vag) === null) ? null : vag;
/** en kontroll som behöver sig själv eller något som står längre ned i filen */
export const senare =    (f                   )              => (v, vag) => f()(v, vag);
/** ett extra krav när formen redan stämmer. villkor svarar null eller vägen till felet */
export const med =    (k             , villkor                                      )              => (v, vag) =>
  k(v, vag) ?? villkor(v     , vag);
