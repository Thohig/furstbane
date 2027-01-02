// Kröningen i Den tomma tronen: varför varje trakt valde hjälten, med det som hjälten faktiskt har gjort, och vilken sorts kung det blev. Räknas ur boken som spelaren redan ser. Planen: koncept/huvudhistorien.md i ägarens anteckningar.
import { UPPDRAG } from './uppdrag.ts';
import type { Uppdragsnamn } from './uppdrag.ts';
import type { Traktnamn } from './varld.ts';

export type Kungaslag = 'folkets' | 'furstarnas' | 'egen' | 'tingets';
/** vad varje val säger om den som gjorde det */
const SLAG: { [id in Uppdragsnamn]: { [val: string]: Exclude<Kungaslag, 'tingets'> } } = {
  spejarna:{ sla:'furstarnas', losen:'furstarnas' }, kvarnen:{ driv:'folkets', tjanst:'egen' }, svardet:{ lamna:'furstarnas', behall:'egen' }, skogen:{ stoppa:'folkets', hugg:'furstarnas', stenen:'folkets' }, hjorten:{ fall:'egen', folj:'folkets' },
  skulden:{ slass:'folkets', spela:'egen', betala:'furstarnas' }, fyren:{ tand:'folkets', tagover:'egen' }, kistan:{ lamna:'folkets', oppna:'egen' }, odjuret:{ lat:'folkets', fall:'furstarnas' }, passet:{ vakta:'folkets', lova:'furstarnas' }, graven:{ oppna:'folkets', lamna:'egen' },
  eldboken:{ radda:'folkets', kop:'furstarnas' }, tjansten:{ tig:'folkets', beratta:'egen' }, porten:{ lat:'folkets', bryt:'egen' }, ylet:{ mata:'folkets', jaga:'egen' }, gruvan:{ folket:'folkets', malmen:'furstarnas' }, smedjan:{ vapen:'furstarnas', plogar:'folkets' },
  byn:{ forsvara:'folkets', vila:'furstarnas' }, klockan:{ ring:'folkets', salj:'egen' }, stolden:{ tyst:'furstarnas', beratta:'folkets' }, gorm:{ slass:'folkets', avtal:'egen' }, ysolda:{ slass:'folkets', avtal:'egen' }, morkna:{ slass:'furstarnas', avtal:'egen' }, benkung:{ slass:'furstarnas', avtal:'egen' }, relikgrav:{ in:'furstarnas' }, relik:{ ge:'furstarnas', tinget:'folkets', behall:'egen' }, brunnsrost:{ ned:'egen', mura:'folkets' }, karavanen:{ sanning:'folkets', vanta:'folkets' }, farjan:{ betala:'folkets', skrubba:'egen' }, regnet:{ prasten:'furstarnas', lamna:'folkets' }, jagaren:{ tina:'folkets', vand:'egen' }, skidsparet:{ framat:'egen', bakat:'egen' }, biblioteket:{ minne:'egen', brann:'furstarnas' }, vagen:{ hjalp:'folkets', stoppa:'furstarnas' },
};
export interface Gjort { id: Uppdragsnamn; steg: number; val?: string; dag?: number }
/** Det som trakten minns bäst: valet som gav mest, och av lika det senaste. null när stödet kom av vägar som blev fria och vakter som slogs */
export function skalet(gjort: readonly Gjort[], t: Traktnamn): { id: Uppdragsnamn; val: string } | null {
  const l = gjort.flatMap(p => { const v = p.steg === 3 ? UPPDRAG[p.id].val.find(x => x.id === p.val) : undefined, n = v?.stod?.[t] || 0; return v && n > 0 ? [{ id:p.id, val:v.id, n, dag:p.dag || 0 }] : []; });
  const b = l.sort((x, y) => y.n - x.n || y.dag - x.dag)[0]; return b ? { id:b.id, val:b.val } : null;
}
/** Det vanligaste slaget bland valen. Är två lika vanliga blev det den som tinget kunde enas om */
export function slagetAvKung(gjort: readonly Gjort[]): Kungaslag {
  const n = { folkets:0, furstarnas:0, egen:0 }; for (const p of gjort) { const q = p.steg === 3 && p.val ? SLAG[p.id][p.val] : undefined; if (q) n[q]++; }
  const l = (Object.keys(n) as (keyof typeof n)[]).sort((a, b) => n[b] - n[a]); return n[l[0]] > n[l[1]] ? l[0] : 'tingets';
}
/** så att provet kan se att varje val har ett slag */
export const SLAGEN = SLAG;
