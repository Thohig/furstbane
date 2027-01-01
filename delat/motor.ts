// Regelmotorn, på ett enda ställe. deploy/packa.sh byter sökvägen till motor/engine.mjs i serverns paket.
// Alla måste använda samma fil: varje kopia av motorn har sin egen SLUMP.
export { Engine } from '../motor/bygge/engine.mjs';
export type {
  Arme, Bonus, Foremalsnamn, Fynd, Handelse as Motorhandelse, Hjalte, Karavan, Kistval, Klassnamn, Loggorder, Magi, Motor, Odjursuppdrag, Parti, Plats, Platsval,
  Ruta, Sida, Provuppdrag, Byuppdrag, Spejaruppdrag, Vilouppdrag, Skurkuppdrag, Stad, Steg, Strid, Stridsfalt, Stridshandelse as Motorstridshandelse, Stridsorder, Strom, Terrang, Trupp, Truppslag, Uppdrag, Uppdragsval, Vantande,
} from '../motor/bygge/engine.mjs';
