// Ett låtsat gh för prov/verktyg/lagg-ut.prov.mjs. Skickar det som gh skulle ha gjort till provets egen server på den här datorn
const stycken = []; if (process.argv.includes('--input')) for await (const x of process.stdin) stycken.push(x);
const r = await fetch(process.env.LATS_GH, { method: 'POST', body: JSON.stringify({ a: process.argv.slice(2), inmat: Buffer.concat(stycken).toString() }) }), t = await r.text();
if (!r.ok) { console.error(`gh: ${t} (HTTP ${r.status})`); process.exit(1); } console.log(t);
