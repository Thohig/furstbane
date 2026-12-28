import pathlib
from playwright.sync_api import sync_playwright as P
with P() as p:
  b=p.chromium.launch();g=b.new_page(viewport={'width':1000,'height':700});g.on('pageerror',lambda e:print('ERR',e))
  u=(pathlib.Path(__file__).resolve().parent/'index.html').as_uri();g.goto(u,wait_until='domcontentloaded');g.wait_for_timeout(500);g.click('#s2');g.click('#dlg [data-v="0"]');g.wait_for_timeout(300)
  g.evaluate("()=>{const S=spel.S;S.players[0].gold=900}");t=g.evaluate("spel.S.seed")
  g.click('[data-b=riddare]');g.wait_for_timeout(200)
  g.evaluate("()=>{const S=spel.S,h=S.armies.find(a=>a.owner===0&&a.hero);const c=S.cities.filter(c=>c.owner<0).sort((a,b)=>Engine.dist(a.i,h.i)-Engine.dist(b.i,h.i))[0];spel.tap(c.i)}")
  g.reload(wait_until='domcontentloaded');g.wait_for_timeout(600);print('fortsätt',g.is_visible('#s1'));g.click('#s1');g.wait_for_timeout(300);print('samma',g.evaluate("spel.S.seed")==t)
  g.click('#bHelp');g.click('#kP');print('av',g.evaluate("sprite.paint"));g.click('#kP');g.click('#dlg .go')
  for k in range(3):
    g.click('#bEnd')
    for i in range(60):
      g.wait_for_timeout(100)
      if g.evaluate("!!spel.F||spel.phase=='plan'"):break
    if g.evaluate("!!spel.F"):break
  g.wait_for_timeout(300);g.screenshot(path='t2.png')
