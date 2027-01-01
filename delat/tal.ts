// Alla tider och gränser i flerspelet, på ett ställe (PLAN.md avsnitt 4.2, 8 och 9). Tider i millisekunder.
// Tiderna får justeras när partier med människor har provats.

const S = 1000, MIN = 60 * S, TIM = 60 * MIN, DYGN = 24 * TIM;

export const TIDER = {
  // partiet
  orderForsta: 180 * S, order: 120 * S,
  marsch: 4 * S,
  val: 20 * S, rundaForsta: 30 * S, runda: 20 * S, uppspelning: 6 * S, fraga: 20 * S,
  stridTak: 240 * S,
  fasEfterOmstart: 30 * S,
  brutenIStrid: 10 * S,
  pausUtanAnslutna: 60 * S,
  pausUtanMeddelanden: 30 * MIN,
  /** partier mot datorn, med en enda människa: där går ingen klocka alls. Har inget kommit från spelaren på så här länge pausas partiet och platsen blir ledig. Klienten hör av sig när spelaren rör något */
  ensamUtanMeddelanden: 30 * MIN,
  /** ett parti mot datorn som är slut: spelaren har redan allt, så förbindelsen stängs snart och lämnar plats åt andra */
  ensamEfterSlut: 5 * MIN,
  slutSparas: TIM,
  pausatSparas: 7 * DYGN,
  /** händelseloggen för ett parti som är slut, från den sista raden. Städas en gång i timmen, och ska aldrig bli äldre än 7 dygn räknat från slutet */
  handelserSparas: 7 * DYGN - 3 * TIM,
  langstaParti: 12 * TIM,
  igen: 5 * S,
  /** så länge får en order vänta på att sparas */
  spara: S / 2,
  // väntrummet
  autostart: 15 * S,
  rumBruten: 60 * S,
  rumStilla: 30 * MIN,
  // förbindelsen
  hej: 10 * S,
  puls: 20 * S,
  /** en förbindelse som varken är i ett väntrum eller ett parti. Annars skulle en glömd flik räknas som en spelare för alltid */
  utanPlats: 5 * MIN,
  /** klienten räknar förbindelsen som död efter så här lång tystnad */
  tyst: 45 * S,
};

export const GRANSER = {
  forbindelserPerAdress: 8, forbindelser: 300,
  nyaPerMinut: 30,
  skapadePerTimme: 6, oppnaPerAdress: 2,
  platserPerAdress: 4,
  /** fel koder till privata matcher. Koden har 31^8 möjligheter, så ingen hinner gissa sig in */
  felKoderPerTimme: 20,
  httpPerMinut: 60,
  meddelandenPerSekund: 10, meddelandenSvep: 40, slapptaIRad: 200,
  felForm: 3,
  obesvaradePing: 2,
  in: 4 << 10, ut: 512 << 10,
  rum: 40, partier: 40,
  filer: 200, filerByte: 60 << 20,
  // Partier mot datorn räknas för sig, så att de aldrig tar en plats eller en fil från partier med flera människor.
  // Uppmätt med robotar, se prov/matning.ts och deploy/STEG.md. ensamma: så många får starta. ensammaIgen: så många får pågå när någon fortsätter ett sparat
  ensamma: 60, ensammaIgen: 80,
  // ensammaPerAdress: sparade, också de som pågår. ensamPagaendePerAdress: de som pågår, så att några få adresser inte kan ta alla platser
  ensamStartadePerTimme: 20, ensammaPerAdress: 20, ensamPagaendePerAdress: 6,
  ensamFiler: 200, ensamFilerByte: 40 << 20,
  // händelseloggarna, vid sidan av partiernas filer. Är de fulla försvinner de äldsta avslutade, sedan de som har vilat längst. Spelet märker inget
  handelserPerParti: 512 << 10, handelserByte: 40 << 20,
};

export type Tider = typeof TIDER;
export type Granser = typeof GRANSER;
