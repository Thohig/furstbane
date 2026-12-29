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
  slutSparas: TIM,
  pausatSparas: 7 * DYGN,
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
  httpPerMinut: 60,
  meddelandenPerSekund: 10, meddelandenSvep: 40, slapptaIRad: 200,
  felForm: 3,
  obesvaradePing: 2,
  in: 4 << 10, ut: 512 << 10,
  rum: 40, partier: 40,
  filer: 200, filerByte: 60 << 20,
};

export type Tider = typeof TIDER;
export type Granser = typeof GRANSER;
