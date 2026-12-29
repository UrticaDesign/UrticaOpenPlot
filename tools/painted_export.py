"""Malt plansje til strektegning, del 3: plate.json til en datafil i core/plantPlates.

Bruk: python3 tools/painted_export.py <navn> <arbeidsmappe>
Små løse merker langt fra tegningen (siffer og papirflekker) tas bort, og strekene deles i grupper som henger sammen."""
import sys,json,os
import numpy as np
from scipy.spatial import cKDTree
here=os.path.dirname(os.path.abspath(__file__)); name,work=sys.argv[1:3]
v=json.load(open(os.path.join(here,'painted_plates.json')))[name]
d=json.load(open(os.path.join(work,'plate.json'))); S=[np.array(l,float).reshape(-1,2)*.4 for l in d['lines']]
def groups(S):
    X,O=[],[]
    for i,s in enumerate(S):
        for a,b in zip(s,s[1:]):
            m=max(1,int(np.hypot(*(b-a)))); t=np.arange(m)[:,None]/m; X.append(a+(b-a)*t); O.append(np.full(m,i))
        X.append(s[-1:]); O.append([i])
    X=np.vstack(X); O=np.concatenate(O); T=cKDTree(X); par=list(range(len(S)))
    def f(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for i,s in enumerate(S):
        for e in (s[0],s[-1]):
            for j in T.query_ball_point(e,2.2): par[f(i)]=f(int(O[j]))
    r=[f(i) for i in range(len(S))]; return r,X,np.array(r)[O]
S=[s for s in S if not any((s>=np.array(b[:2])*4).all() and (s<=np.array(b[2:])*4).all() for b in v.get('erase',[]))]  # siffer som er pekt ut
S=[np.round(s) for s in S]; S=[s[np.r_[True,np.any(np.diff(s,axis=0)!=0,axis=1)]] for s in S]; S=[s for s in S if len(s)>1]
g,X,O=groups(S); gone=set()
shut={q for s,q in zip(S,g) if np.hypot(*(s[0]-s[-1]))<3}  # lukkede former er frø i naturlig størrelse, ikke siffer
for q in set(g)-shut:
    p=X[O==q]; rest=X[O!=q]
    if len(rest) and max(np.ptp(p,axis=0))<140 and cKDTree(rest).query(p)[0].min()>160 and np.hypot(*np.ptp(p,axis=0))<170: gone.add(q)
S=[s for s,q in zip(S,g) if q not in gone]
pts=np.vstack(S); lo=pts.min(0)-8; W,H=(pts.max(0)-lo+8).astype(int).tolist(); S=[(s-lo).astype(int) for s in S]
S.sort(key=lambda a:-np.hypot(*np.diff(a,axis=0).T).sum()); g,_,_=groups([s.astype(float) for s in S]); ids={}; g=[ids.setdefault(q,len(ids)) for q in g]
book='billederafnorden01lind' if v['volume']==1 else 'billederafnorden02ment'
out=dict(w=W,h=H,lines=[s.ravel().tolist() for s in S],groups=g,joins=[],near=[])
early='en tidligere utgave av ' if v.get('early') else ''
open(os.path.join(here,'..','core','plantPlates',v['id']+'.js'),'w').write(f'''// core/plantPlates/{v['id']}.js
// Omtolket fra en malt plansje med {early}tools/painted_strokes.py og tools/painted_join.py: C. A. M. Lindman, «Billeder af Nordens Flora», bind {v['volume']}, tavle {v['plate']}
// https://archive.org/details/{book}/page/n{v['leaf']-1}/mode/1up . Hver linje er [x, y, x, y, …] i et rutenett på w × h. Lengste først.
// groups: gruppen hver strek hører til (streker som møtes). joins og near er tomme: strekene er bundet sammen i selve tegningen.
export default {json.dumps(out,separators=(',',':'))};
''')
print(name,v['id'],len(S),'streker',len(ids),'grupper',W,H,'tatt bort:',len(gone))
