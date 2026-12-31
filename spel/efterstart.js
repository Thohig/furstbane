/* Byggd av bygg.mjs från klient/efterstart.ts. Ändra inte här. a6e975a38818c172 */ // efterStart(f): kör f när startbilden är framme, så att stridens, kartans och figurernas bilder inte tar nätet från den.
// Släpps av startvyn när alla dess bilder är klara, när spelaren går vidare från startskärmen, och annars efter 30 sekunder.
// Det som behövs genast (en strid, en karta som öppnas) hämtas som vanligt och väntar inte på det här.


window.efterStart = (() => {
  let ko                        = [];
  const klar = () => { const k = ko; ko = null; if (k) for (const f of k) f(); };
  const start = document.getElementById('start');
  if (start) new MutationObserver(() => { if (start.hidden) klar(); }).observe(start, {attributes:true, attributeFilter:['hidden']}); else klar();
  setTimeout(klar, 30000);
  return Object.assign((f            ) => { if (ko) ko.push(f); else f(); }, {klar});
})();
