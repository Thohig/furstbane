"""Uppdragsmärkena för Skyttarnas prov, Den förbannade byn, De försvunna spejarna och Den sista vilan, ritade som platta former i samma stil som de tre i marken.webp.
   python ritamarken.py <gamla marken.webp> <utmapp>     skriver marken.webp (sju märken i rad, 160 px) och marken-stor.png"""
import sys, os, base64
from playwright.sync_api import sync_playwright
import cv2, numpy as np
GAMLA, UT = sys.argv[1], sys.argv[2]
K = '#1b100c'
ram = lambda d, bak: f'''<path d="{d}" fill="{K}" stroke="{K}" stroke-width="44" stroke-linejoin="round"/>
<path d="{d}" fill="#a86f1e" stroke="#a86f1e" stroke-width="20" stroke-linejoin="round"/>
<path d="{d}" fill="none" stroke="#e3a93c" stroke-width="16" stroke-linejoin="round" transform="translate(-3 -4)"/>
<path d="{d}" fill="{bak}" stroke="{K}" stroke-width="9" stroke-linejoin="round" transform="translate(256 256) scale(.86) translate(-256 -256)"/>'''
VIMPEL = 'M84 56 L428 56 L428 462 L256 384 L84 462 Z'
VALV = 'M84 452 L84 236 C84 120 168 62 256 44 C344 62 428 120 428 236 L428 452 Z'
prov = ram(VIMPEL, '#23304a') + f'''<g transform="translate(8 -44)">
<g stroke="{K}" stroke-width="11"><circle cx="246" cy="268" r="104" fill="#e9dcbc"/><circle cx="246" cy="268" r="70" fill="#a92c25"/><circle cx="246" cy="268" r="36" fill="#e9dcbc"/></g>
<path d="M246 164 A104 104 0 0 1 320 342 L296 318 A70 70 0 0 0 246 198 Z" fill="#000" opacity=".16"/>
<g stroke-linecap="round" stroke-linejoin="round"><path d="M250 264 L372 142" stroke="{K}" stroke-width="30"/><path d="M250 264 L372 142" stroke="#b9803f" stroke-width="13"/>
<path d="M330 184 L338 130 L384 84 L388 126 L430 130 L384 176 Z" fill="#dfe6ee" stroke="{K}" stroke-width="11"/><path d="M330 184 L388 126 L430 130 L384 176 Z" fill="#93a5bb"/><path d="M330 184 L392 122" stroke="{K}" stroke-width="8"/></g></g>'''
by = ram(VALV, '#2a1c3a') + f'''
<path d="M116 426 L116 392 Q256 350 396 392 L396 426 Z" fill="#17101f"/>
<g stroke="{K}" stroke-width="13" stroke-linejoin="round">
<path d="M150 424 L150 270 L362 270 L362 424 Z" fill="#a99f9a"/><path d="M290 424 L290 270 L362 270 L362 424 Z" fill="#6f6672" stroke="none"/><path d="M150 424 L150 270 L362 270 L362 424 Z" fill="none"/>
<path d="M118 286 L256 158 L394 286 Z" fill="#a5392b"/><path d="M256 158 L394 286 L300 286 Z" fill="#75261f" stroke="none"/><path d="M118 286 L256 158 L394 286 Z" fill="none"/>
<path d="M214 424 L214 346 Q256 296 298 346 L298 424 Z" fill="#7be05a"/><path d="M236 424 L236 362 Q256 338 276 362 L276 424 Z" fill="#c9f7a4" stroke="none"/></g>
<g fill="none" stroke-linecap="round"><path d="M256 150 C206 134 300 112 252 84" stroke="{K}" stroke-width="36"/><path d="M256 150 C206 134 300 112 252 84" stroke="#7be05a" stroke-width="18"/></g>'''
TRE = 'M256 52 L476 446 L36 446 Z'
spejare = ram(TRE, '#1f3330').replace('translate(256 256) scale(.86) translate(-256 -256)', 'translate(256 315) scale(.82) translate(-256 -315)') + f'''
<g stroke="{K}" stroke-width="12" stroke-linejoin="round">
<path d="M256 168 C276 222 338 256 322 326 C314 366 286 384 256 384 C226 384 198 366 190 326 C184 292 206 274 214 246 C226 262 232 268 240 272 C236 234 242 200 256 168 Z" fill="#e0701f"/>
<path d="M258 262 C268 292 298 308 290 344 C284 366 272 374 256 374 C240 374 226 364 224 342 C222 318 250 300 258 262 Z" fill="#f9d25a" stroke="none"/></g>
<g stroke-linecap="round"><path d="M172 404 L340 366 M340 404 L172 366" stroke="{K}" stroke-width="40"/><path d="M340 404 L172 366" stroke="#6d4327" stroke-width="20"/><path d="M172 404 L340 366" stroke="{K}" stroke-width="36"/><path d="M172 404 L340 366" stroke="#95613a" stroke-width="20"/></g>'''
STEN = 'M60 150 L150 60 L362 60 L452 150 L452 362 L362 452 L150 452 L60 362 Z'
vila = ram(STEN, '#1f2b26') + f'''
<g stroke="{K}" stroke-linejoin="round" stroke-linecap="round">
<path d="M138 388 L374 300 M374 388 L138 300" stroke-width="50"/><path d="M138 388 L374 300 M374 388 L138 300" stroke="#cfc19d" stroke-width="26"/>
<path d="M256 112 C182 112 140 162 144 222 C146 256 164 274 186 286 L190 334 L322 334 L326 286 C348 274 366 256 368 222 C372 162 330 112 256 112 Z" fill="#eadfc0" stroke-width="13"/>
<path d="M290 117 C340 130 370 172 368 222 C366 256 348 274 326 286 L322 334 L284 334 C330 270 326 180 290 117 Z" fill="#b5a684" stroke="none"/></g>
<g fill="{K}"><path d="M172 222 Q202 188 236 214 Q238 256 206 260 Q176 258 172 222 Z"/><path d="M340 222 Q310 188 276 214 Q274 256 306 260 Q336 258 340 222 Z"/><path d="M256 254 L240 288 L272 288 Z"/></g>
<path d="M222 334 L222 308 M256 334 L256 308 M290 334 L290 308" stroke="{K}" stroke-width="10"/>'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ['CHROMIUM']); s = b.new_page(viewport={'width': 2048, 'height': 512})
    s.set_content('<body style="margin:0;display:flex;background:transparent">' + ''.join(f'<svg width=512 height=512 viewBox="0 0 512 512">{x}</svg>' for x in (prov, by, spejare, vila)))
    r = cv2.imdecode(np.frombuffer(s.screenshot(omit_background=True), np.uint8), cv2.IMREAD_UNCHANGED); b.close()
g = cv2.imread(GAMLA, cv2.IMREAD_UNCHANGED)[:, :480]
def litet(x):
    f = x.astype(np.float32); a = f[..., 3:] / 255; f[..., :3] *= a; f = cv2.resize(f, (160, 160), interpolation=cv2.INTER_AREA); a = np.maximum(f[..., 3:] / 255, 1e-4); f[..., :3] /= a; return np.clip(f, 0, 255).astype(np.uint8)
cv2.imwrite(UT + '/marken-stor.png', r)
cv2.imwrite(UT + '/marken.webp', np.hstack([g] + [litet(r[:, k * 512:k * 512 + 512]) for k in (0, 1, 2, 3)]), [cv2.IMWRITE_WEBP_QUALITY, 92])
