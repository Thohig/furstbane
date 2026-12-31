// Det som motorn har utöver den handskrivna JavaScript-motor som facit gjordes med. Facit, jamfor.js och slumpprov.js räknar bort just detta i motorns innehåll.
// I LÄGET finns inget nytt för ett parti från newGame(frö, rike), så där räknas ingenting bort.
// Partier med platser har dessutom: s.karta, players[p].typ, players[p].plats, p i varje fråga i s.ask. s.logg finns bara om den som kör motorn lägger dit den.
'use strict';
const NYA = ['NIVAER', 'nivaForslag', 'kannedom', 'manniska', 'fragor', 'svara', 'kollaPlatser', 'PLANER', 'SLUMP', 'grav', 'stopp', 'skapaMotor', 'motorForAntal', 'motorFor', 'guldvy', 'guldlas'];
const utan = (o, ...bort) => Object.fromEntries(Object.entries(o).filter(([k]) => !bort.includes(k)));
// Motorns innehåll som jämförs: samma ordning på det gamla, utan det nya. T har fått okänd mark, '?'.
module.exports = E => Object.fromEntries(Object.keys(E).filter(k => !NYA.includes(k)).map(k => [k, k === 'T' ? utan(E.T, '?') : E[k]]));
module.exports.PARAMETRAR = {march:'3,4', deep:'1,2'};
// march tar emot mot, deep tar emot partiet
