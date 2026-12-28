import asyncio,pathlib
from playwright.async_api import async_playwright
_c={}
def n_(k):
  _c[k]=_c.get(k,0)+1;return _c[k]%2
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    async def run(name,w,h,turns):
      c=await b.new_context(viewport={'width':w,'height':h},reduced_motion='reduce' if name in 'nk' else None);pg=await c.new_page()
      pg.on('pageerror',lambda e:print(name,'ERR',e))
      await pg.goto((pathlib.Path(__file__).resolve().parent/'index.html').as_uri(),wait_until='domcontentloaded');await pg.wait_for_timeout(900)
      await pg.screenshot(path=f'{name}-0.png');await pg.click('#s3');await pg.wait_for_timeout(200);await pg.click('#dlg .go');await pg.click('#s2');await pg.wait_for_timeout(300);await pg.screenshot(path=f'{name}-5.png');await pg.click('#dlg [data-v="%s"]'%{'d':2,'n':3,'m':0,'k':1}[name]);await pg.wait_for_timeout(300);await pg.screenshot(path=f'{name}-1.png')
      shot=0
      for t in range(turns):
        # give the human sensible orders through the AI for even turns; tap real target on first
        if t==0:
          await pg.evaluate("()=>{const S=spel.S,h=S.armies.find(a=>a.owner===0&&a.hero);S.players[0].gold=2000;const c=S.cities.filter(c=>c.owner<0).sort((a,b)=>Engine.dist(a.i,h.i)-Engine.dist(b.i,h.i))[0];spel.tap(c.i)}")
          await pg.wait_for_timeout(200);print(await pg.inner_text('#toast'))
          await pg.evaluate("()=>spel.tap(spel.S.cities[0].i)");await pg.click('#kH');await pg.click('[data-b][data-n]:not([disabled])');await pg.wait_for_timeout(200);await pg.screenshot(path=f'{name}-1.png')
          print(await pg.evaluate("JSON.stringify(spel.S.armies.filter(a=>a.owner===0))"))
        else: await pg.evaluate("()=>Engine.aiPlan(spel.S,0)")
        await pg.click('#bEnd')
        for k in range(400):
          await pg.wait_for_timeout(100)
          ph=await pg.evaluate("[spel.phase,!!spel.F,!document.getElementById('dlg').hidden,spel.F&&spel.F.busy,spel.F&&spel.F.auto&&!spel.F.L.every(x=>x.b.done)]")
          if ph[2]:
            if ph[0]=='over':break
            await pg.click('#dlg .go' if n_(name) else '#dlg [data-v]:last-child');continue
          if ph[1]:
            if ph[3] or ph[4]:
              if shot==2 and ph[3]: await pg.wait_for_timeout(500);await pg.screenshot(path=f'{name}-3.png');shot=3
              continue
            if shot==0 or (shot==1 and await pg.evaluate("spel.F.L.filter(x=>x.ctl).length>1")): await pg.screenshot(path=f'{name}-2.png');shot+=1 if shot==0 else 1
            if not await pg.evaluate("spel.F.auto||spel.F.L.every(x=>x.b.done)") and not globals().get('fired'+name):
              globals()['fired'+name]=1;ks=await pg.evaluate("Engine.spellsOf(spel.S.players[0].fac)")
              await pg.click(f'[data-k={ks[0]}]')
              xy=await pg.evaluate("()=>{const x=spel.F.act,k=document.querySelector('#mag [aria-pressed=true]').dataset.k,q=Engine.alive(x.b,Engine.SPELL[k].on==='vän'?x.side:1-x.side)[0],r=x.cv.getBoundingClientRect(),R=Math.sqrt(3);return [r.left+x.ox+x.s*R*(q.pos%7+.5*((q.pos/7|0)&1)+.5),r.top+x.s*(1.5*(q.pos/7|0)+2)]}")
              await pg.mouse.click(*xy);print(name,await pg.evaluate("JSON.stringify(spel.F.act.ord)"),await pg.inner_text('#bMsg'));await pg.screenshot(path=f'{name}-6.png')
              await pg.click('#bRound');await pg.wait_for_timeout(260);await pg.screenshot(path=f'{name}-7.png');continue
            await pg.click('#bRound');continue
          if ph[0]=='plan':break
        else: print('stuck',ph)
        if ph[0]=='over':print('over');break
      await pg.screenshot(path=f'{name}-4.png');print(name,'turn',await pg.evaluate("spel.S.turn"),'overflow',await pg.evaluate("document.documentElement.scrollWidth-innerWidth"));await c.close()
    await asyncio.gather(run('d',1200,760,5),run('m',400,800,3))
    await b.close()
asyncio.run(main())
