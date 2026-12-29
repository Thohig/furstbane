import json,glob,collections
F={}
for p in sorted(glob.glob('ut/[a-z]-fynd.json')):
    for f in json.load(open(p)):
        k=(f['typ'],f['text']); g=F.setdefault(k,{'antal':0,'fil':[], 'var':[]}); g['antal']+=f['antal']; g['fil'].append(f.get('fil')); g['var']+=f['var']
for (t,x),g in sorted(F.items()): v=g['var'][0]; print(g['antal'],'|',t,'|',x[:200],'|',g['fil'],{(q['parti'],q['tur'],q['fonster'],q['sprak']) for q in g['var'][:4]})
