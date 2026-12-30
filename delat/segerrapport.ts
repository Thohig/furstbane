// Segerrapporten: utgången av en strid som spelare p själv ledde, för segerskärmen (spel/segervy.js). Körs bara på servern.
// Samma uppgifter som Segervy.avsluta ger i ensamspelet. Allt byggs fält för fält ur striden som p har sett, p:s egna härar och hjältar och p:s egna rader i loggen.
//   foreStrid   före motorns finishBattle        efterStrid   efter den, med raderna som den lade till
// Det enda om den andre är sådant som p vet: trupperna på fältet, namnen, och vad en fånge är värd (nivån syns i striden).
import { Engine } from './motor.ts';
import type { Motorhandelse, Parti, Plats, Strid, Trupp } from './motor.ts';
import { rader } from './vy.ts';
import type { Seger, Textnyckel } from './protokoll.ts';

type Skrivbar<T> = T extends readonly (infer _)[] ? { -readonly [K in keyof T]: Skrivbar<T[K]> } : T extends object ? { -readonly [K in keyof T]: Skrivbar<T[K]> } : T;
/** Det som måste läsas av innan motorn avslutar striden */
export interface Fore { seger: Skrivbar<Seger>; harar: number[]; agare: number; hjaltar: { id: number; lvl: number; xp: number }[] }
type Rad = { k: string; d: { n?: number; g?: number; av?: number; namn?: string; stad?: string; fran?: string; over?: Textnyckel[]; foremal?: Textnyckel; verkan?: Textnyckel; odjur?: Textnyckel; vem?: Textnyckel; skurk?: Textnyckel } };

export function foreStrid(S: Parti, b: Strid, p: Plats): Fore {
  if (b.ao !== p && b.dp !== p) throw new Error('striden är någon annans');
  if (!b.done) throw new Error('striden pågår');
  const E = Engine.motorFor(S), z = b.ao === p ? 0 : 1, rike = (q: Plats) => (q < 0 ? -1 : S.players[q].fac), stad = E.cityAt(S, b.i);
  const harar = (z ? b.defIds : b.attIds).filter(id => S.armies.some(a => a.id === id));
  const part = (s: 0 | 1): Seger['part'][0] => ({ jag: s === z, rike: rike(s ? b.dp : b.ao), hjalte: b.hn[s] || null, skurk: (s && b.vill) || null, odjur: (s && b.odjur) || null });
  const trupper = (s: 0 | 1) => b.st.filter(q => q.side === s).map(q => ({ t: q.t, n0: q.n0, foll: q.n0 - q.n, kvar: q.n, over: 0, bort: 0 }));
  const hjaltar = harar.flatMap(id => { const a = S.armies.find(x => x.id === id)!, h = a.hero ? E.hero(S, a.hero) : undefined; return h ? [{ id: h.id, lvl: h.lvl, xp: h.xp }] : []; });
  return {
    harar, agare: stad ? rike(stad.owner) : -1, hjaltar,
    seger: {
      z, utfall: b.done === 'T' ? (z ? 'holl' : 'retratt') : (b.done === 'D') === !!z ? 'seger' : 'nederlag', done: b.done, moral: b.broke ?? -1, rundor: E.ROUNDS,
      plats: typeof b.where === 'string' ? b.where : { k: b.where.k }, ruta: b.i, part: [part(0), part(1)], trupper: [trupper(0), trupper(1)],
      hjaltar: [], fangar: [], foremal: [], nya: [], rader: [], stad: null, beloning: null, bit: null, sista: false,
    },
  };
}

/** logg: det motorn skrev när striden avslutades. Andras rader sorteras bort här */
export function efterStrid(f: Fore, S: Parti, p: Plats, logg: readonly Motorhandelse[]): Seger {
  const r = f.seger, E = Engine.motorFor(S), z = r.z as 0 | 1, mina = r.trupper[z], dess = r.trupper[1 - z as 0 | 1], kvar: Motorhandelse[] = [];
  for (const l of logg.filter(x => x.p === p)) {
    const { k, d } = l as unknown as Rad;
    if (/^h\.(seger|nederlag|avvarjt|forlorad|holl|fangad|besegrad|niva)$/.test(k)) continue; // står redan i utfall och hjaltar
    if (k.startsWith('h.moral.')) {
      for (const u of d.over ?? []) {
        const t = u.k.split('.')[1], n = u.d?.n ?? 0, rad = (r.moral === z ? mina : dess).find(q => q.t === t); if (rad) rad.over += n;
        if (r.moral !== z) { const ny = r.nya.find(q => q.t === t && q.hur === 'over'); if (ny) ny.n += n; else r.nya.push({ t, n, hur: 'over' }); }
      }
    } else if (k === 'h.skelett') r.nya.push({ t: 'skelett', n: d.n!, hur: 'reser' });
    else if (k === 'h.fange') {
      const q = S.players.findIndex((x, i) => i !== p && x.heroes.some(h => h.name === d.namn && h.by === p)), h = q >= 0 ? S.players[q].heroes.find(x => x.name === d.namn) : undefined;
      if (h) r.fangar.push({ namn: h.name, rike: S.players[q].fac, losen: E.ransom(h), turer: h.back - 1 }); else kvar.push(l);
    } else if (k === 'h.stad.tog' || k === 'h.stad.fallit') r.stad = { tog: k === 'h.stad.tog', namn: d.stad!, rike: k === 'h.stad.tog' ? f.agare : r.part[1 - z].rike };
    else if (k === 'h.foremal' || k === 'h.foremal.byte' || k === 'h.odjur') {
      r.foremal.push({ id: d.foremal!.k.slice(8), verkan: d.verkan!, namn: d.namn!, fran: d.fran || null, odjur: d.odjur || null });
      if (k === 'h.odjur') r.beloning = { vem: d.odjur!, g: d.g!, odjur: 1 };
    } else if (k === 'h.foremal.forlorat') r.foremal.push({ id: d.foremal!.k.slice(8), namn: d.namn!, till: d.vem! });
    else if (k === 'h.beloning') r.beloning = { vem: d.skurk!, g: d.g! };
    else if (k === 'h.bit') r.bit = { n: d.n!, av: d.av! };
    else kvar.push(l);
  }
  r.rader = rader(kvar);
  // när moralen brast flydde de som inte gick över
  if (r.moral >= 0) for (const q of r.trupper[r.moral as 0 | 1]) { q.bort = q.kvar - q.over; q.kvar = 0; }
  // fallna som återvände (föremål): skillnaden mot vad de egna härarna har nu
  if (r.utfall === 'seger') {
    const nu: Trupp[] = f.harar.flatMap(id => S.armies.find(a => a.id === id)?.units ?? []), summa = (l: { t: string; n: number }[], t: string) => l.reduce((s, u) => s + (u.t === t ? u.n : 0), 0);
    for (const q of mina) { const ater = summa(nu, q.t) - summa(r.nya, q.t) - q.kvar; if (ater > 0 && ater <= q.foll) q.ater = ater; }
  }
  r.hjaltar = f.hjaltar.map(x => {
    const h = E.hero(S, x.id)!;
    return { namn: h.name, rike: S.players[p].fac, xp: h.xp - x.xp, niva: h.lvl > x.lvl ? h.lvl : 0, ode: !h.back ? null : h.by != null ? 'fange' : 'besegrad', turer: h.back - 1, losen: h.by != null ? E.ransom(h) : 0 };
  });
  return r;
}
