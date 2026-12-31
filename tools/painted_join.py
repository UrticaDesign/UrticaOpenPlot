"""Malt plansje til strektegning, del 2: ett helt omriss, små hull lukkes langs blekket, og ender festes til streken de møter.

Bruk: python3 tools/painted_join.py <navn> <arbeidsmappe>   Skriver plate.json (linjene) og v.png (maleriet ved siden av strekene)."""
import sys,pickle,json,os
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage import measure,morphology
from skimage.graph import route_through_array
name,WORK=sys.argv[1:3]; D=pickle.load(open(WORK+'/s1.pkl','rb')); globals().update(D)
K.update({k:v for k,v in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'painted_plates.json')))[name].items() if k in ('loose','dust','ring','grad')})  # valg som bare gjelder dette steget, leses på nytt
im=Image.open(WORK+'/crop.png')
L=lambda a: float(np.hypot(*np.diff(a,axis=0).T).sum())
at=lambda m,p: bool(m[min(max(int(round(p[1])),0),H-1),min(max(int(round(p[0])),0),W-1)])
def smooth(a,n):
    if len(a)<=n: n=max(3,len(a)//2*2-1)
    if len(a)<4: return a
    b=np.pad(a,((n//2,n//2),(0,0)),'edge'); k=np.ones(n)/n
    b=np.stack([np.convolve(b[:,i],k,'valid') for i in (0,1)],1); b[0],b[-1]=a[0],a[-1]; return b
def even(a,st=1.0):
    t=np.r_[0,np.cumsum(np.hypot(*np.diff(a,axis=0).T))]; u=np.linspace(0,t[-1],max(2,int(round(t[-1]/st))+1))
    return np.stack([np.interp(u,t,a[:,i]) for i in (0,1)],1)
Q=ndi.gaussian_filter(mix,.8)
# 1. flaten: farge, og bleke partier som er lukket inne av streker
dev=np.abs(ndi.gaussian_filter(r,(2,2,0))-1).mean(2)
drop=np.zeros((H,W),bool)
for x0,y0,x1,y1 in K['drop']: drop[y0:y1,x0:x1]=True
hb=np.zeros((H,W),bool)
for x0,y0,x1,y1 in K.get('hair',[]): hb[y0:y1,x0:x1]=True
outer=outer&~hb
wall=ndi.binary_closing(np.pad((col|outer|(f&(ndi.gaussian_filter(black,.6)>.025)))&~drop,6),structure=morphology.disk(4))[6:-6,6:-6]
holes,n=ndi.label(~wall); size=np.bincount(holes.ravel()); hdev=np.bincount(holes.ravel(),weights=dev.ravel())/np.maximum(size,1); hf=np.bincount(holes.ravel(),weights=f.ravel())/np.maximum(size,1)
bg=holes[0,0]; ok=(hdev>.035)|(hf>.9)|(size<60); ok[bg]=False; ok[0]=True
body=ok[holes]; body=ndi.binary_opening(body&~R,structure=morphology.disk(3))|(col&~R)|(ndi.binary_opening(body&R,structure=morphology.disk(9)))
body=morphology.remove_small_objects(ndi.binary_opening(body,structure=morphology.disk(2)),max_size=500)
pal=ndi.binary_opening(body,structure=morphology.disk(6)); body=np.where(f|hb,pal|(col&body),body)  # tynne utvekster er streker, ikke kant
GE,GV=[],[]
import os
gp=WORK+'/guide.json'
if os.path.exists(gp):  # AI-en peker ut hvor kantene går; streken selv følger blekket mellom punktene
    from skimage.graph import route_through_array
    J=json.load(open(gp)); G0=1/(np.clip(ndi.gaussian_filter(mix,.7),0,.2)+.012)
    def follow(w):
        o=[]
        for a,b in zip(w,w[1:]):
            a,b=np.array(a),np.array(b); x0,y0=np.maximum(np.minimum(a,b)-7,0); x1,y1=np.maximum(a,b)+8; ab=b-a; n=np.hypot(*ab)
            yy,xx=np.mgrid[y0:y1,x0:x1]; off=np.abs((xx-a[0])*ab[1]-(yy-a[1])*ab[0])/n
            p,_=route_through_array(G0[y0:y1,x0:x1]+4*np.maximum(off-3,0)**2+6,(a[1]-y0,a[0]-x0),(b[1]-y0,b[0]-x0)); o+=[(x+x0,y+y0) for y,x in p][(1 if o else 0):]
        return smooth(even(np.array(o,float)),13)
    w2=[]
    for w in J['edge']+J['vein']:  # punktene flyttes til det mørkeste like ved
        q=[]
        for x,y in w: s0=mix[y-3:y+4,x-3:x+4]; i=np.unravel_index(ndi.gaussian_filter(s0,.7).argmax(),s0.shape); q.append((x-3+int(i[1]),y-3+int(i[0])))
        w2.append(follow(q))
    GE,GV=w2[:len(J['edge'])],w2[len(J['edge']):]
    pm=Image.new('L',(W,H)); pd=ImageDraw.Draw(pm)
    for i in J['petals']: pd.polygon([tuple(v) for v in GE[i]],fill=1)
    kx,ky,krx,kry=K['knob']; pd.ellipse((kx-krx,ky-kry,kx+krx,ky+kry),fill=1)
    petal=ndi.binary_dilation(np.asarray(pm)>0,iterations=2); body=np.where(f,col,body)&~petal; body=ndi.binary_opening(body,structure=morphology.disk(3))|(col&~petal); body=morphology.remove_small_objects(body&~ndi.binary_dilation(petal&f,iterations=1),max_size=500)
    pink=(ndi.gaussian_filter(r.max(2)-r.min(2),2.5)>.085)&petal&~ctr
np.save(WORK+'/body.npy',body)
# 2. omrisset: kanten av flaten legges inntil den trykte streken like ved, uten å slippe taket
def snap(c,B=5,lam=.010):
    c=even(c); 
    if len(c)>7: c=np.roll(np.c_[ndi.uniform_filter1d(c[:-1,0],5,mode='wrap'),ndi.uniform_filter1d(c[:-1,1],5,mode='wrap')],0,axis=0); c=np.vstack([c,c[:1]])
    t=np.roll(c[:-1],-2,0)-np.roll(c[:-1],2,0); nrm=np.c_[-t[:,1],t[:,0]]/np.maximum(np.hypot(*t.T),1e-6)[:,None]; p=c[:-1]
    off=np.arange(-B,B+.1,.5); X=p[:,None]+nrm[:,None]*off[None,:,None]
    v=-ndi.map_coordinates(Q,[X[...,1],X[...,0]],order=1,mode='nearest')+.004*np.abs(off)
    v=np.vstack([v,v[:40]]); m=len(off); dif=lam*np.abs(np.arange(m)[:,None]-np.arange(m)[None]); dif[np.abs(np.arange(m)[:,None]-np.arange(m)[None])>2]=9
    cost=v[0]; back=np.zeros(v.shape,int)
    for i in range(1,len(v)):
        q=cost[None]+dif; back[i]=q.argmin(1); cost=q.min(1)+v[i]
    k=int(cost.argmin()); path=[k]
    for i in range(len(v)-1,0,-1): k=back[i,k]; path.append(k)
    path=np.array(path[::-1]); path=np.r_[path[len(p):len(p)+40],path[40:len(p)]] if len(p)>60 else path[:len(p)]
    q=p+nrm*off[path][:,None]; q=np.vstack([q,q[:1]]); return smooth(q,5)
gx=ndi.gaussian_gradient_magnitude(r.mean(2),2.0)+ndi.gaussian_gradient_magnitude(r[...,2],2.0)*.5
edge=(ndi.maximum_filter(Q,5)>.035)|(ndi.maximum_filter(gx,5)>K.get('grad',.022))
def real(q):  # omrisset følger bare kanter som finnes på plansjen; glidende overganger får ingen kant
    q=even(q); ok=np.array([at(edge,p) for p in q[:-1]]); n=len(ok)
    if n<30: return [q] if ok.mean()>.5 else []
    def runs(b):
        k=int(np.argmin(b==b[0])) if not (b==b[0]).all() else 0; b=np.roll(b,-k); l,m=ndi.label(b); return k,b,l,m
    for want,mn in ((False,26),(True,22)):
        k,b,l,m=runs(ok==want)
        if m==1 and b.all(): continue
        for i in range(1,m+1):
            z=l==i
            if z.sum()<mn: b=b&~z
        ok=np.roll(b,k); ok=ok if want else ~ok
    if ok.all(): return [q]
    if not ok.any(): return []
    k,b,l,m=runs(ok); p=np.roll(q[:-1],-k,0); return [p[l==i] for i in range(1,m+1)]
rings=[]
for c in measure.find_contours(np.pad(ndi.gaussian_filter(body.astype(float),.8),1),.5):
    lo,hi=c[:,::-1].min(0)-1,c[:,::-1].max(0)-1
    if any(x0<=lo[0] and hi[0]<=x1 and y0<=lo[1] and hi[1]<=y1 for x0,y0,x1,y1 in K.get('rot',[])) and max(hi-lo)<150: continue  # papir mellom trådene i en tett rot
    if len(c)>K.get('ring',45): rings+=real(snap(c[:,::-1]-1.0))  # ring: minste omkrets som får omriss (små gule midter i hvite blomster)
if anth is not None:
    kn=[]
    for i in range(1,anth.max()+1):
        cs=measure.find_contours(ndi.gaussian_filter((anth==i).astype(float),.9),.42)
        if cs: kn.append(even(smooth(max(cs,key=len)[:,::-1],3)))
else: kn=[]
for cx,cy,rx,ry in K.get('disc',[]):  # midten av en kurvblomst: kanten legges inntil blekket rundt den oppgitte ellipsen
    t=np.linspace(0,2*np.pi,90); e=np.c_[cx+rx*np.cos(t),cy+ry*np.sin(t)]; e[-1]=e[0]; kn.append(snap(e))
    out=[a for a in out if ((a[len(a)//2]-[cx,cy])**2/[rx*rx,ry*ry]).sum()>1]
if GE: out=[a for a in out if at(ctr,a[len(a)//2]) or not at(petal,a[len(a)//2]) or (at(pink,a[len(a)//2]) and L(a)>9)]; rings+=GE
# 3. strekene inni: det som ligger oppå omrisset, tas bort, resten jevnes
ins=list(GV); rt=cKDTree(np.vstack(rings)); rp=np.vstack(rings)
for a in out:
    dt=at(fine,a[len(a)//2]); a=even(smooth(a,3 if dt else 9))  # små, buktede streker jevnes lite, ellers rettes de ut
    if len(a)<4: continue
    p=a[len(a)//2]
    if at(drop,p): continue
    if not(at(body,p) or GE and at(petal,p) or at(R,p) or at(fine,p) or L(a)>60 and at(ndi.binary_dilation(body,iterations=1),p) or at(free,p) or rt.query(p)[0]<14): continue
    far=rt.query(a)[0]>(2.2 if at(fine,p) or at(hb,p) else 3.4); lab,n=ndi.label(far)
    for i in range(1,n+1):
        ix=np.nonzero(lab==i)[0]
        if len(ix)<(4 if at(fine,p) or at(hb,p) or at(ctr,p) else 8): continue
        q=a[ix[0]:ix[-1]+1]
        if rt.query(q)[0].max()<6 and not at(fine,p) and not at(hb,p): continue  # samme trykte strek som omrisset, sett dobbelt
        def onto(q):  # møter omrisset på skrå, slik en hånd ville ført streken inn
            h=q[0]-q[min(6,len(q)-1)]; h=h/(np.hypot(*h)+1e-9); return np.vstack([rp[rt.query(q[0]+h*5)[1]],q[1:]])
        if ix[0]>0 and len(q)>3: q=onto(q)
        if ix[-1]<len(a)-1 and len(q)>3: q=onto(q[::-1])[::-1]
        ins.append(smooth(q,3 if dt else 13 if len(q)>40 else 7))
zone=body|free|R|fine|(petal if GE else f); S=rings+kn+ins; fixed=len(rings)+len(kn)
# 4. løse ender føres videre langs blekket til streken de peker mot
cost=1/(np.clip(Q,0,.25)+.012)
def owners():
    P=np.vstack(S); O=np.concatenate([np.full(len(s),i) for i,s in enumerate(S)]); I=np.concatenate([np.arange(len(s)) for s in S]); return P,O,I
def reachout(k,e,T,P,O,I,reach,cone):
    """Beste fortsettelse fra en løs ende: rett fram, kort, og helst der det finnes blekk."""
    s=S[k]; p=s[e]; nb=[j for j in T.query_ball_point(p,reach) if O[j]!=k]
    if not nb: return None
    nb=np.array(nb); v=P[nb]-p; d=np.hypot(*v.T)
    if d.min()<=2.5: return 0,P[nb][d.argmin()],None
    b=s[min(12,len(s)-1)] if e==0 else s[max(-13,-len(s))]; h=(p-b)/(np.hypot(*(p-b))+1e-9); al=v@h/d; g=al>cone
    if not g.any(): return None
    nb,d,al=nb[g],d[g],al[g]; best=None
    for j in np.argsort(d/al**4)[:1]:
        q=P[nb[j]]; n=max(2,int(d[j])); ln=p+(q-p)*(np.arange(1,n)/n)[:,None]; ink=ndi.maximum_filter(Q[max(int(min(p[1],q[1]))-4,0):int(max(p[1],q[1]))+5,max(int(min(p[0],q[0]))-4,0):int(max(p[0],q[0]))+5],3).mean()
        if d[j]>12 and np.mean([at(zone,z) for z in ln])<.7: return None  # aldri en strek over tomt papir
        path=None
        if d[j]>10:
            x0,y0=int(min(p[0],q[0]))-8,int(min(p[1],q[1]))-8; x0,y0=max(x0,0),max(y0,0); x1,y1=int(max(p[0],q[0]))+9,int(max(p[1],q[1]))+9
            yy,xx=np.mgrid[y0:min(y1,H),x0:min(x1,W)]; off=np.abs((xx-p[0])*(q[1]-p[1])-(yy-p[1])*(q[0]-p[0]))/d[j]
            cl=lambda z:(min(max(int(round(z[1])),0),H-1)-y0,min(max(int(round(z[0])),0),W-1)-x0); tr,_=route_through_array(cost[y0:y1,x0:x1]+3*np.maximum(off-1,0)**1.5+8,cl(p),cl(q),geometric=True)
            path=smooth(np.array(tr,float)[:,::-1]+[x0,y0],9)[1:-1]
        best=(d[j]/al[j]**4,q,path)
    return best
def attach(k,e,b):
    s=S[k]; pt=np.vstack([s[e][None]]+([b[2]] if b[2] is not None and len(b[2]) else [])+[b[1][None]])
    S[k]=np.vstack([pt[::-1],s[1:]]) if e==0 else np.vstack([s[:-1],pt])
def comps():
    P,O,I=owners(); par=list(range(len(S)))
    def fd(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    T=cKDTree(P)
    for i,s in enumerate(S):
        for e in (0,-1):
            for j in T.query_ball_point(s[e],1.2):
                if O[j]!=i: par[fd(i)]=fd(int(O[j]))
    return np.array([fd(i) for i in range(len(S))])
n1=n2=0
# loose: i små blomster og prikkede flater bindes strekene ikke sammen. Formen blir som i originalen, og pennen løftes oftere.
free_=lambda k: bool(K.get('loose')) and at(fine,S[k][len(S[k])//2])
for _ in range(2):
    P,O,I=owners(); T=cKDTree(P)
    for k in [i for i in range(fixed) if i<len(rings) and np.hypot(*(S[i][0]-S[i][-1]))>2]+list(range(fixed+len(GV),len(S))):
        if free_(k): continue
        for e in (0,-1):
            p=S[k][len(S[k])//2]; ln=L(S[k]); b=reachout(k,e,T,P,O,I,(60 if at(f,p) else 40) if ln>40 else 14,.93)
            if b: n1+=b[0]>0; attach(k,e,b)
def link():
    global n2
    for _ in range(3):
        g=comps(); w={}
        for i,s in enumerate(S): w[g[i]]=w.get(g[i],0)+L(s)
        P,O,I=owners(); done=set(); Gp=g[O]
        for c in sorted(w,key=w.get):
            ks=[k for k in np.nonzero(g==c)[0] if k>=fixed and not free_(k)]
            if c==max(w,key=w.get) or not ks: continue
            m=Gp!=c; T=cKDTree(P[m]); best=None
            for k in ks:
                p=S[k][len(S[k])//2]
                es=(0,-1)
                if k<fixed+len(GV): kc=np.array(K['knob'][:2]); es=(0,) if np.hypot(*(S[k][0]-kc))<np.hypot(*(S[k][-1]-kc)) else (-1,)  # årer festes inn mot midten
                for e in es:
                    b=reachout(k,e,T,P[m],O[m],I[m],70 if at(f,p) else 40 if w[c]>40 else 22,.6)
                    if b and (best is None or b[0]<best[0][0]): best=(b,k,e)
            if best: attach(best[1],best[2],best[0]); n2+=1
# hver støvknapp henger i en tråd inn mot midten
if kn and 'knob' in K:
    cx,cy=K['knob'][:2]; b0=len(rings)
    for i in range(b0,b0+len(kn)):
        P,O,I=owners(); q=S[i]; m=O!=i; T=cKDTree(P[m]); d,j=T.query(q)
        if d.min()<2.6: a=int(d.argmin()); S.append(np.vstack([q[a],P[m][j[a]]])); continue
        a=int(np.argmin(np.hypot(q[:,0]-cx,q[:,1]-cy))); p=q[a]; g=np.array([cx,cy])-p; g/=np.hypot(*g)+1e-9
        nb=T.query_ball_point(p,45); v=P[m][nb]-p; dd=np.hypot(*v.T); gd=(v@g)/np.maximum(dd,1e-9)>.8
        if gd.any(): jj=np.array(nb)[gd][dd[gd].argmin()]; S.append(np.vstack([p,P[m][jj]]))
# 5. støv: korte streker som ikke henger i noe
link()
g=np.array(comps()); tot={}
for i,s in enumerate(S): tot[g[i]]=tot.get(g[i],0)+L(s)
S=[s for i,s in enumerate(S) if tot[g[i]]>=(60 if not (at(fine,s[len(s)//2]) or at(hb,s[len(s)//2])) else (K.get('dust',6) if K.get('loose') else 16)) or i<len(rings)+len(kn)]
# 6. eksakte møtepunkter: enden legges på streken, og streken får et knekkpunkt der
S=[measure.approximate_polygon(s,.45) for i,s in enumerate(S) if i<fixed or L(s)>=(15 if at(f,s[len(s)//2]) and not at(ctr,s[len(s)//2]) else 5)]
def weld(tol=2.6):
    ins_at={}
    seg=[(i,k) for i,s in enumerate(S) for k in range(len(s)-1)]; A=np.array([S[i][k] for i,k in seg]); B=np.array([S[i][k+1] for i,k in seg]); own=np.array([i for i,_ in seg])
    for i,s in enumerate(S):
        if np.hypot(*(s[0]-s[-1]))<1 and L(s)>8: s[-1]=s[0]; continue
        for e in (0,-1):
            p=s[e]; ab=B-A; t=np.clip(((p-A)*ab).sum(1)/np.maximum((ab**2).sum(1),1e-9),0,1); pr=A+ab*t[:,None]; d=np.hypot(*(pr-p).T); d[own==i]=99; j=int(d.argmin())
            if d[j]<=tol: q=np.round(pr[j],1); s[e]=q; ins_at.setdefault(seg[j],[]).append((float(t[j]),q))
    for i in range(len(S)):
        new=[]
        for k in range(len(S[i])):
            new.append(S[i][k])
            for t,q in sorted(ins_at.get((i,k),[]),key=lambda z:z[0]): new.append(q)
        S[i]=np.array(new)
S=[np.round(s,1) for s in S]; weld()
if D.get('direct'):
    T0=cKDTree(np.vstack([even(s_) for s_ in S if len(s_)>1])) if S else None
    twice=lambda a: T0 is not None and (T0.query(a)[0]<2.2).mean()>.6  # samme strek er alt tegnet av omrisset
    def fresh(a):  # av en lang kant beholdes bare de delene som ikke alt er tegnet like ved
        if T0 is None or L(a)<60: return [a]
        a=even(a); far=T0.query(a)[0]>4.5; lab,n=ndi.label(far); return [a[lab==i] for i in range(1,n+1) if (lab==i).sum()>=12]
    S+=[np.round(measure.approximate_polygon(b,.12),1) for a in D['direct'] if not at(drop,a[len(a)//2]) and not twice(a) for b in fresh(a)]  # blomster og prikker, tatt rett fra trykket
S.sort(key=lambda a:-L(a)); print('hull i flaten',n,int(body[60:120,370:480].mean()*100)); print(name,'streker',len(S),'grupper',len(set(comps())),'hull lukket',n1,n2,'lengde',round(sum(map(L,S))))
sc=20
json.dump(dict(w=W*10,h=H*10,lines=[[int(round(v*10)) for v in s.ravel()] for s in S]),open(WORK+'/plate.json','w'))
def draw(i2,c,w,k):
    d=ImageDraw.Draw(i2)
    for a in S: d.line([tuple(v*k) for v in a],fill=c,width=w,joint='curve')
    return i2
ds=ndi.distance_transform_edt(np.asarray(draw(Image.new('L',(W,H)),1,1,1))==0)
ink=morphology.remove_small_objects((np.where(f,tone,black)>.10)&(body|f)&~drop,max_size=12); print('mørkt blekk dekket %.0f %%'%(100*(ds[ink]<=3.5).mean()))
big=im.resize((W*3,H*3),3); b=draw(Image.new('RGB',(W*3,H*3),'white'),'black',9,3); ov=draw(big.copy(),(230,0,60),3,3)
o=Image.new('RGB',(2*W,H),'white'); o.paste(im,(0,0)); o.paste(b.resize((W,H),1),(W,0)); o.resize((int(W*1.3),int(H*.65)),1).save(WORK+'/v.png')
Bx=[(190,20,740,430),(620,560,1170,970),(1000,900,1550,1310),(60,1000,610,1410)]
o=Image.new('RGB',(1650,1640))
for j,q in enumerate(Bx):
    for i,x in enumerate((big,b,ov)): o.paste(x.crop([v*3 for v in q]).resize((550,410),1),(550*i,410*j))
o.save(WORK+'/z.png')
