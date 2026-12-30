// Hämtar en strategi: ett namn i strategier/, eller sökvägen till en egen fil. Efter kolon följer strategins egna värden: varva:krigare
'use strict';
const fs = require('node:fs'), path = require('node:path');
function dela(t) { const k = t.search(/:(?![\\/])/); return k < 0 ? [t, ''] : [t.slice(0, k), t.slice(k + 1)]; }
function fil(t) { const [n] = dela(t), f = [path.join(__dirname, 'strategier', n + '.js'), path.resolve(n)].find(f => fs.existsSync(f) && fs.statSync(f).isFile()); if (!f) throw new Error(`Hittar ingen strategi "${n}". Färdiga: ${fs.readdirSync(path.join(__dirname, 'strategier')).map(f => f.replace(/\.js$/, '')).join(', ')}`); return f; }
function ladda(t) { const s = require(fil(t))(dela(t)[1]); if (!s || !(s.order || s.strid)) throw new Error(`Strategin "${t}" har varken order eller strid`); return s; }
// kontrollerar mot motorn att strategin går att använda
function kolla(t, E) { const s = ladda(t); if (s.kolla) s.kolla(E); return s; }
module.exports = {ladda, fil, kolla};
