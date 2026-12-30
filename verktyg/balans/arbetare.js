// En process. Får motorerna som text och spelar ett block partier i taget.
'use strict';
const motor = require('./motor.js'), {parti} = require('./spela.js'), strategi = require('./strategi.js');
let V, val;
process.on('message', m => {
  if (m.slut) return process.exit(0);
  if (m.versioner) {
    val = m.val; V = m.versioner.map(v => ({E:motor.motorMed(v.kalla, {...val, regler:v.regler, karta:v.karta}), strat:v.strategi ? strategi.ladda(v.strategi) : null}));
    // Motorn ska dra all slump ur fröet. Gör den inte det är mätningen värdelös, så då stannar partiet med ett fel.
    Math.random = () => { throw new Error('motorn använder Math.random'); };
    return process.send({redo:true});
  }
  const {v, fran, till} = m, partier = [];
  for (let k = fran; k < till; k++) { try { partier.push(parti(V[v].E, m.fro + k, k, val, V[v].strat)); } catch (e) { partier.push({fel:String(e && e.message || e)}); } }
  process.send({v, fran, till, partier});
});
process.on('disconnect', () => process.exit(0));
