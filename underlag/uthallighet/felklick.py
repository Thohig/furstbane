"""Letar efter varför ett tryck i striden inte tar: spelar in varje händelse på sidan. python felklick.py lagen/<fil>.json [tips]"""
import os, json, sys, threading, functools, http.server, collections
from playwright.sync_api import sync_playwright
import spelare as SP
lag = json.load(open(sys.argv[1])); tips = len(sys.argv) > 2
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(SP.Tyst, directory=SP.SPEL)); threading.Thread(target=srv.serve_forever, daemon=True).start()
IN = "window.__h=[];for(const t of ['pointerdown','pointerup','click'])addEventListener(t,e=>__h.push([t,Math.round(e.clientX),Math.round(e.clientY),B.namn(e.target),spel.F&&spel.F.big&&spel.F.big.vy?spel.F.big.vy.ruta(e.clientX,e.clientY):null,Math.round(performance.now())]),true);"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=SP.X, args=['--mute-audio', *SP.ARGS]); g = b.new_page(viewport={'width':1440, 'height':900}); g.add_init_script(SP.HJALP + IN + "if(!sessionStorage.k){sessionStorage.k=1;localStorage.setItem('baner-relik-5'," + json.dumps(lag['spar']) + ");" + ("" if tips else "localStorage.setItem('furstbane-tips',JSON.stringify({av:1,sedda:[],mal:null,malAv:1}));") + "}")
    g.goto(f'http://127.0.0.1:{srv.server_port}/index.html?sprak=sv'+(os.environ.get('KARTA') or '')); g.wait_for_timeout(1500); g.click('#s1'); g.wait_for_function("!spel.MK||spel.MK.lage==='pa'"); g.wait_for_timeout(500); g.click('#bEnd')
    for _ in range(300):
        g.wait_for_timeout(100); l = g.evaluate('B.lage()')
        if l['skarm'] == 'dlg': g.click('.stridsval button')
        if l['skarm'] == 'strid': break
    print(l['sig']); g.wait_for_timeout(430); n = fel = 0
    for v in range(12):
        q = g.evaluate('B.stridlage()')
        for u in q['egna']:
            for m in [u] + q['fi']:
                g.evaluate('__h.length=0'); P = g.evaluate('i=>B.falt(i)', m['pos'])
                if not P: print('ingen punkt', m); continue
                g.mouse.click(*P); s = g.evaluate('B.stridlage()'); n += 1; ok = s['pick'] == u['id'] if m is u else s['ord'].get(str(u['id'])) == {'target':m['id']}
                if not ok: fel += 1; print('FEL', v, u['t'], u['pos'], '->', m['t'], m['pos'], P, s['pick'], s['ord'].get(str(u['id'])), 'tips', g.evaluate("Nyborjare.aktivt"), g.evaluate('__h')) if fel < 12 else 0
    print(n, 'tryck', fel, 'fel'); b.close()
srv.shutdown()
