/* Byggd av bygg.mjs från delat/resekod.ts. Ändra inte här. 1d4b5effb2b0f696 */ // Resekoden i Den tomma tronen: fyra tal under 256 på servern, fyra ord för spelaren. Ordet med samma nummer betyder samma sak på båda språken.
// Ordningen får aldrig ändras: då slutar alla utskrivna koder att gälla. En kod som skrevs av på svenska går att använda på engelska.
const ORD                                         = {
  sv: (
  'korp silver bro vinter varg eld sten skog torn kung drake lykta hamn segel storm guld ' +
  'järn koppar tenn bly ros tistel ek bok asp alm lind tall gran hassel björk en ' +
  'ljung mossa lav ormbunke klöver lilja vallmo nejlika örn falk uggla svan trana hök duva sparv ' +
  'kaja lom tjäder orre rapphöna hare räv björn lo grävling utter mård igelkott hjort älg ren ' +
  'vildsvin get lamm oxe häst föl katt mus iller snok groda padda krabba lax gädda abborre ' +
  'ekollon fjäll dal kulle klippa grotta källa bäck flod sund holme strand vik udde ås mosse ' +
  'myr hed äng åker snö is frost dimma regn hagel åska blixt norrsken måne stjärna sol ' +
  'gryning skymning natt höst sommar vår middag kväll svärd sköld spjut yxa dolk båge pil hjälm ' +
  'brynja sporre sadel tygel banér fana horn trumma luta flöjt harpa klocka krona spira ring mantel ' +
  'handske stövel bälte spegel kam nål tråd väv ull linne siden skinn päls knapp nyckel lås ' +
  'bröd ost mjöd honung salt peppar rova lök kål äpple päron plommon körsbär hallon blåbär valnöt ' +
  'havre råg korn vete bagare smed vävare fiskare jägare munk riddare page drottning prins hertig härold ' +
  'vandrare skald narr spelman mjölnare murare snickare garvare borg kapell kvarn smedja stuga lada brunn port ' +
  'valv trappa källare vind tak spis bord stol såg krus fat karta brev sigill penna bläck ' +
  'rulle visa gåta svar skatt mynt pung kista tunna korg rep ankare roder mast koj skägg ' +
  'yta klo fjäder tass svans hals vinge nos ben tand öga hjärta hand fot rygg röst '
  ).trim().split(' '),
  en: (
  'raven silver bridge winter wolf fire stone forest tower king dragon lantern harbor sail storm gold ' +
  'iron copper tin lead rose thistle oak beech aspen elm linden pine spruce hazel birch juniper ' +
  'heather moss lichen fern clover lily poppy carnation eagle falcon owl swan crane hawk dove sparrow ' +
  'jackdaw loon grouse pheasant partridge hare fox bear lynx badger otter marten hedgehog deer moose reindeer ' +
  'boar goat lamb ox horse foal cat mouse ferret snake frog toad crab salmon pike perch ' +
  'acorn mountain valley hill cliff cave fountain brook river strait islet beach bay cape ridge bog ' +
  'marsh moor meadow field snow ice frost fog rain hail thunder lightning aurora moon star sun ' +
  'dawn dusk night autumn summer spring noon evening sword shield spear axe dagger bow arrow helmet ' +
  'mail spur saddle bridle banner flag horn drum lute flute harp bell crown scepter ring cloak ' +
  'glove boot belt mirror comb needle thread weave wool linen silk leather fur button key lock ' +
  'bread cheese mead honey salt pepper turnip onion cabbage apple pear plum cherry raspberry blueberry walnut ' +
  'oats rye barley wheat baker smith weaver fisher hunter monk knight page queen prince duke herald ' +
  'wanderer poet jester minstrel miller mason joiner tanner castle chapel mill forge cottage barn well gate ' +
  'vault stairs cellar attic roof hearth table chair saw jug plate map letter seal pen ink ' +
  'scroll song riddle answer treasure coin purse chest barrel basket rope anchor rudder mast bunk beard ' +
  'surface claw feather paw tail mane wing snout bone tooth eye heart hand foot back voice '
  ).trim().split(' '),
};
/** utan prickar och stora bokstäver, så att koden går att skriva på alla tangentbord */
const slat = (t        )         => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const TAL = [ORD.sv, ORD.en].map(l => new Map(l.map((o, i) => [slat(o), i])));

/** '12-200-3-77' till ord, för att visas */
export const tillOrd = (kod        , sprak             )         => kod.split('-').map(n => ORD[sprak][+n]).join('-');
/** Det spelaren skrev, till talen. Ord på något av språken, med mellanslag, komma eller streck emellan. null: det är ingen resekod */
export function franOrd(text        )                {
  const ord = slat(text.slice(0, 80)).split(/[^a-z]+/).filter(Boolean); if (ord.length !== 4) return null;
  for (const m of TAL) { const n = ord.map(o => m.get(o)); if (n.every(x => x !== undefined)) return n.join('-'); } return null;
}
