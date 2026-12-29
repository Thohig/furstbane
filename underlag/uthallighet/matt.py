import json,glob
for p in sorted(glob.glob('ut/[a-z].jsonl')):
    for l in open(p):
        r=json.loads(l); o=r['o']; print(p[3],r['nr'],f"{o['w']}x{o['h']}",'lugn' if o['lugn'] else '',r['karta'],'klart' if r['klart'] else r.get('fast') or r.get('provfel','')[-150:],'tur',len(r['turer']) and r['turer'][-1]['tur'],r.get('sparat efter slut'))
        for m in r['matt']: print('   ',m['var'],m['tur'],'heap',m['heap'],'noder',m['noder'],'lyss',m['lyssnare'],'sida',m['sida_mb'],'gpu',m['gpu_mb'], 'still',m.get('still') and list(m['still'].values()),'rull',m.get('rull') and list(m['rull'].values()),m.get('arbete_ms_per_ruta'))
