"""Malt plansje (Lindman) til strektegning, del 1: strekene hentes fra det svarte trykket under fargen.

Bruk: python3 tools/painted_strokes.py <navn> <bilde.jpg> <arbeidsmappe>
Navnet slår opp utsnitt og innstillinger i tools/painted_plates.json. Deretter kjøres tools/painted_join.py.
Lysest av de tre fargene per bildepunkt viser det svarte trykket: fargen blekner, de trykte linjene blir stående."""
import sys,json,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage import morphology, measure, filters
from skimage.segmentation import watershed
from skimage.feature import peak_local_max
import trace_ink, os
from trace_ink import bars, WAYS, BLOCK, prune
from trace_lines import skeleton_paths, join_straight, meet
# crop: utsnitt i skannet. pale: hvite blomster med svake linjer. knob: ellipse med støvknapper. roots: tynne røtter er streker.
# fine: små ting med mye tegning inni. drop: siffer og papirflekker. Alt unntatt crop er i utsnittets egne bildepunkter.
name=sys.argv[1]; Z=2
WORK=sys.argv[3]; HINT=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'painted_plates.json')))[name]
K=dict(crop=tuple(HINT['crop']),drop=[])
K['crop']=K['crop'][:3]+(K['crop'][3]-22,)
K.update({k:v for k,v in HINT.items() if k!='crop' or HINT.get('exact')})
im=Image.open(sys.argv[2]).convert('RGB').crop(K['crop']); W,H=im.size
def box(key):
    m=np.zeros((H,W),bool)
    for x0,y0,x1,y1 in K.get(key,[]): m[y0:y1,x0:x1]=True
    return m
a=np.asarray(im).astype('f4')
paper=np.stack([ndi.gaussian_filter(ndi.percentile_filter(a[::12,::12,c],70,size=41),6) for c in range(3)],2)
page=np.percentile(a.reshape(-1,3)[::50],75,axis=0); paper=np.maximum(paper,page*K.get("floor",.93))
paper=np.stack([np.asarray(Image.fromarray(paper[...,c]).resize(im.size,Image.BILINEAR)) for c in range(3)],2)
r=(a/paper).astype('f4')
def hat(g,s=11,b=.5):
    g=ndi.gaussian_filter(g,b); bg=ndi.gaussian_filter(ndi.grey_closing(g,size=(s,s)),1.5)
    return np.clip((bg-g)/np.maximum(bg,.25),0,1).astype('f4')
black=hat(r.max(2)); tone=hat(r.mean(2)); mix=np.maximum(black,.6*tone)
f,R,fine=box('pale'),box('roots'),box('fine')
s=ndi.gaussian_filter(r,(1,1,0)); sat=s.max(2)-s.min(2)
col=(sat>.10)|(s.mean(2)<.80)
col=ndi.binary_closing(col,iterations=2); col=ndi.binary_fill_holes(col)&(col|(ndi.uniform_filter(col.astype('f4'),25)>.8))
# siffer: små, frie, fargeløse merker
dg=ndi.binary_dilation((tone>.05)|(sat>.13),iterations=5); lb,_=ndi.label(dg)
for i,sl in enumerate(ndi.find_objects(lb),1):
    h,w=sl[0].stop-sl[0].start,sl[1].stop-sl[1].start
    if any(x0<sl[1].start<x1 and y0<sl[0].start<y1 for x0,y0,x1,y1 in K.get('keep',[])): continue
    if h>76 or w>76: continue
    q=(lb[sl]==i); i2=q&(tone[sl]>.05)
    if h<24 or i2.sum()<25 or np.median(sat[sl][i2])<.13 or sl[0].start<190 and sl[1].start>W-330: K['drop']=list(K['drop'])+[(sl[1].start,sl[0].start,sl[1].stop,sl[0].stop)]
K['drop']+=[(W-330,0,W,125)]; DR=box('drop')
col=morphology.remove_small_objects(ndi.binary_opening(col,iterations=2),max_size=400)
col&=~DR; col=np.where(R,ndi.binary_opening(col,structure=morphology.disk(9)),col)
up=lambda m: np.asarray(Image.fromarray(m).resize((W*Z,H*Z),Image.NEAREST))
from functools import lru_cache
from scipy import fft as FF
N=1024
@lru_cache(None)
def kernels(wide,long):
    r=int(3*long); y,x=np.mgrid[-r:r+1,-r:r+1].astype(np.float32); o=[]
    for i in range(WAYS):
        t=np.pi*i/WAYS; u,v=x*np.cos(t)+y*np.sin(t),y*np.cos(t)-x*np.sin(t)
        k=(1-v*v/wide**2)*np.exp(-v*v/(2*wide**2)-u*u/(2*long**2)); o.append(FF.rfft2((k-k.mean())/(2*np.pi*wide*long),(N,N)))
    return r,o
def tiled(d,wide,long,need):  # samme svar som bars(), men regnet i ruter, og bare der det trengs
    r,ks=kernels(wide,long); st=N-2*r-1 if N-2*r>400 else None
    h,w=d.shape; best=np.full(d.shape,-1,np.float32); way=np.zeros(d.shape,np.uint8); st=N-2*r-2*r; P=np.pad(d,((r,N),(r,N)))
    for y in range(0,h,st):
        for x in range(0,w,st):
            if not need[y:y+st,x:x+st].any(): continue
            f=FF.rfft2(P[y:y+N-2*r,x:x+N-2*r],(N,N)); b=best[y:y+st,x:x+st]; g=way[y:y+st,x:x+st]
            for i,k in enumerate(ks):
                q=FF.irfft2(f*k,(N,N))[2*r:2*r+b.shape[0],2*r:2*r+b.shape[1]]; m=q>b; b[m]=q[m]; g[m]=i
    return best,way
def lines(d,long,lo,hi,where,rel=.35,flow=0,strict=.72,wide=.85):
    if not where.any(): return np.zeros((H*Z,W*Z),bool)
    ys,xs=np.nonzero(where); y0,y1,x0,x1=max(0,ys.min()-30),min(H,ys.max()+30),max(0,xs.min()-30),min(W,xs.max()+30)
    D=np.asarray(Image.fromarray(d[y0:y1,x0:x1]).resize(((x1-x0)*Z,(y1-y0)*Z),Image.BICUBIC))
    nd=ndi.binary_dilation(where[y0:y1,x0:x1][::4,::4],iterations=8); nd=np.asarray(Image.fromarray(nd).resize((D.shape[1],D.shape[0]),Image.NEAREST)); q,way=tiled(D,wide*Z,long*Z,nd); t=way*np.pi/WAYS
    nx,ny=-np.sin(t).astype('f4'),np.cos(t).astype('f4'); yy,xx=np.indices(D.shape).astype('f4')
    sd=lambda k: ndi.map_coordinates(q,[yy+k*ny,xx+k*nx],order=1,mode='nearest')
    ok=(q>=sd(1))&(q>sd(-1))&(q>rel*ndi.maximum_filter(q,size=5*Z+1))
    if flow:  # bare streker som følger samme retning som strekene rundt: korn i fargen har ingen retning
        w=np.maximum(q,0)**2; c2=ndi.gaussian_filter(w*np.cos(2*t),flow*Z); s2=ndi.gaussian_filter(w*np.sin(2*t),flow*Z)
        ok&=np.cos(2*t-np.arctan2(s2,c2))>strict
    ok&=up(where)[y0*Z:y1*Z,x0*Z:x1*Z]; ok=ndi.binary_dilation(ok,BLOCK)
    out=np.zeros((H*Z,W*Z),bool); out[y0*Z:y1*Z,x0*Z:x1*Z]=filters.apply_hysteresis_threshold(np.where(ok,q,0),lo,hi)&ok
    return out
inner=ndi.binary_erosion(col,iterations=4)&~f&~fine
if 'direct' in K: inner=morphology.remove_small_objects(inner,max_size=K.get('isle',700))  # små fargeøyer (gule midter) hører til det lyse
def level(d,ref):  # kornet i fargen måles på stedet: grov grunn krever tydeligere strek, rolig grunn slipper svake streker med
    w=inner.astype('f4'); g=ndi.gaussian_filter(np.minimum(d,.035)*w,22)/np.maximum(ndi.gaussian_filter(w,22),.02); return d/np.clip(g/ref,K.get('soft',.5),K.get('hard',1.0))
bl2=np.where(inner,level(np.maximum(black,.45*tone),.0125),black).astype('f4')
near=(R|ndi.binary_dilation(col,iterations=14)|box('near'))&~f&~fine
vd=ndi.binary_dilation(ndi.gaussian_filter(r.max(2),5)<K.get('vd',.56),iterations=3)&~R&inner
dk=ndi.gaussian_filter(r.mean(2),5)<.925
m=lines(bl2,5,.016,.035,inner&~vd,flow=K.get('flow',0),strict=K.get('strict',.72))|lines(mix,9,K.get('vlo',.010),K.get('vhi',.021),vd,rel=.4,flow=9,strict=.88)
m|=lines(black,4,.007,.017,near&~inner)|lines(tone,3.2,.012,.035,R&~inner&~f)
m|=lines(mix,2.8,.016,.036,fine)
Z3=3
def centre(d,lo,hi,where,blob,least=5):
    """Midtlinjene i alt som er mørkt nok innenfor where, i tre ganger oppløsning og uten utretting: korte, buktede linjer
    (kronblad) beholder formen. Mørke klatter (blomstermidter, prikker) tegnes som en ring langs kanten."""
    if not where.any(): return []
    ys,xs=np.nonzero(where); y0,y1,x0,x1=max(0,ys.min()-6),min(H,ys.max()+7),max(0,xs.min()-6),min(W,xs.max()+7)
    big=lambda a,how: np.asarray(Image.fromarray(a).resize(((x1-x0)*Z3,(y1-y0)*Z3),how))
    D=ndi.gaussian_filter(big(d[y0:y1,x0:x1],Image.BICUBIC),.9); mk=filters.apply_hysteresis_threshold(D,lo,hi)&big(where[y0:y1,x0:x1],Image.NEAREST)
    if K.get('drel'): mk&=D>K['drel']*ndi.maximum_filter(D,size=4*Z3+1)  # bare ryggen av hver linje: to linjer tett ved hverandre flyter ikke sammen
    mk=morphology.remove_small_objects(mk,max_size=6*Z3*Z3)
    mk=ndi.binary_closing(mk,structure=morphology.disk(K.get('dclose',2)))  # små brudd i en linje lukkes
    if blob:
        b=morphology.remove_small_objects(ndi.binary_opening(mk,structure=morphology.disk(int(blob*Z3))),max_size=20*Z3*Z3); lb_,n_=ndi.label(b)
        if n_:  # bare virkelig mørke klatter får ring. Brede, svake felt (grå skygge) får bare midtlinjen
            dark=np.r_[False,ndi.mean(D,lb_,np.arange(1,n_+1))>=K.get('bdark',.12)]; b=dark[lb_]
            g=ndi.binary_dilation(b,iterations=2); mk=(mk&~g)|(g&~b)
    sk=prune(morphology.skeletonize(mk),2*Z3); out=[]
    raw=[np.array([(x,y) for y,x in p],float) for p in skeleton_paths(sk)]
    # en løs ende føres fram til streken den peker mot, når trykket går sammenhengende dit: færre penneløft, ingen ny strek
    if raw and K.get('dreach',8):
        P_=np.vstack(raw); O_=np.concatenate([np.full(len(a),i) for i,a in enumerate(raw)]); T_=cKDTree(P_); n1=0
        for i,a in enumerate(raw):
            if len(a)<4: continue
            for e in (0,-1):
                p=a[e]; nb=[j for j in T_.query_ball_point(p,K.get('dreach',8)*Z3) if O_[j]!=i]
                if not nb: continue
                dist=np.hypot(*(P_[nb]-p).T)
                if dist.min()<1.6: continue  # henger alt sammen
                h=p-a[min(6,len(a)-1)] if e==0 else p-a[max(-7,-len(a))]; h=h/(np.hypot(*h)+1e-9); al=((P_[nb]-p)@h)/np.maximum(dist,1e-9)
                for j in np.argsort(dist/np.maximum(al,.05)**2)[:3]:
                    if al[j]<.3: break
                    q=P_[nb[j]]; n=max(2,int(dist[j])); ln=p+(q-p)*(np.arange(n+1)/n)[:,None]
                    if ndi.map_coordinates(D,[ln[:,1],ln[:,0]],order=1).min()>=lo*K.get('dink',.45):
                        raw[i]=np.vstack([q[None],raw[i]]) if e==0 else np.vstack([raw[i],q[None]]); n1+=1; break
        print('ender ført sammen',n1,'av',2*len(raw))
    for a in raw:
        if len(a)>12: nk=K.get('dsmooth',9); k=np.hanning(nk+2)[1:-1]; k/=k.sum(); b2=np.pad(a,((nk//2,nk//2),(0,0)),'edge'); closed=np.hypot(*(a[0]-a[-1]))<2; a2=np.stack([np.convolve(b2[:,i],k,'valid') for i in (0,1)],1); a2[0],a2[-1]=(a2[0],a2[0]) if closed else (a[0],a[-1]); a=a2
        a=a/Z3+[x0,y0]
        if len(a)>=2 and np.hypot(*np.diff(a,axis=0).T).sum()>=least: out.append(a)
    return out
DIRECT=[]; OWN=np.zeros((H,W),bool)  # OWN: der blomster og prikker tegnes for seg, tegner resten av løypa ingenting
# direct: lyse deler (hvite blomster) der de trykte linjene er korte og buktet. Der tas alt som er mørkt nok, uten krav om rett strek,
# men bare der det står tett med linjer, så flekker i papiret ikke kommer med.
if 'direct' in K:
    lo,hi=K['direct']; dd=np.maximum(black,.8*tone); lite=~inner&~DR&~fine; lite[:25]=lite[-6:]=False; lite[:,:25]=lite[:,-25:]=False
    d0=morphology.remove_small_objects(filters.apply_hysteresis_threshold(dd,lo*.5,hi*.55)&lite,max_size=K.get('dmin',10))
    zone=(ndi.uniform_filter(d0.astype('f4'),K.get('dzone',61))>K.get('dfill',.05))|(ndi.binary_dilation(col,iterations=6) if K.get('dcol') else False)|box('pale')
    zoneP=lite&zone&ndi.binary_dilation(d0,iterations=K.get('dgrow',6))
    # ikke inntil blader og stengler: der tegner den vanlige løypa kanten, og blomstermetoden ville laget små løkker i bladtaggene
    zoneP&=~ndi.binary_dilation(morphology.remove_small_objects(col,max_size=K.get('dleaf',3000)),iterations=K.get('dfar',7)); fineP=fine|zoneP
    DIRECT+=centre(dd,lo,hi,zoneP,K.get('blob',4)); OWN|=zoneP; print('direct',len(DIRECT))
else: fineP=fine
# garn: der strekene krysser hverandre tett, beholdes bare de som følger en felles retning
def knots(m):
    k=morphology.skeletonize(m); n=ndi.convolve(k.astype('u1'),np.ones((3,3),'u1')); j=k&(n>=4); return ndi.gaussian_filter(j.astype('f4'),16*Z)[::Z,::Z]*1e4
net=(knots(m)>K.get('net',60))&inner&~vd
if net.any():
    gul=ndi.uniform_filter((s[...,2]<.62).astype('f4')*(s[...,0]>.72),15)>.5  # gule og oransje kurver: bare de tydeligste merkene
    m&=~up(net); m|=lines(mix,6,.016,.036,net&~gul,rel=.4,flow=8,strict=.9)
    if (net&gul).any(): m|=lines(black,K.get('gl',2.6),K.get('glo',.022),K.get('ghi',.05),net&gul,rel=.5)
print('garn',round(net.sum()/inner.sum(),3))
# dots: i gule kurver og frukter er trykket prikker og korte streker. De tas rett fra trykket, og hver prikk blir en liten ring.
# deep: nerver og skyggestrøk i bladene tas på samme måte. Prøvd på ryllik, hundekjeks og reinfann: bladene ble ikke bedre av det,
# for strøkene er omtrent en pennebredde brede, og den vanlige løypa tegner dem alt som streker. Derfor av som standard.
gulz=np.zeros((H,W),bool)
if 'dots' in K:
    dlo,dhi=K['dots']; gulz=ndi.binary_opening(ndi.uniform_filter(((s[...,2]<.62)&(s[...,0]>.72)).astype('f4'),15)>.5,iterations=3)&col
    fineP=fineP|gulz; DIRECT+=centre(black,dlo,dhi,gulz&inner,1.5,least=3); OWN|=gulz&inner; print('dots',len(DIRECT))
# stipple: prikkene i en gul kurv er så små at pennen setter dem som prikker: én bitte liten strek i hver mørke topp.
# Kanten av kurven tegnes der det gule slutter.
if 'stipple' in K:
    gulz=ndi.binary_opening(ndi.uniform_filter(((s[...,2]<.62)&(s[...,0]>.72)).astype('f4'),15)>.5,iterations=3)&col
    G3=ndi.gaussian_filter(np.asarray(Image.fromarray(black).resize((W*Z3,H*Z3),Image.BICUBIC)),1.2)
    lbz=np.asarray(Image.fromarray(gulz&inner).resize((W*Z3,H*Z3),Image.NEAREST)).astype(int)
    pk=peak_local_max(G3,min_distance=K.get('sgap',4),threshold_abs=K['stipple'],labels=lbz,exclude_border=False)
    DIRECT+=[np.array([[x/Z3-.35,y/Z3],[x/Z3+.35,y/Z3]]) for y,x in pk]
    for c in measure.find_contours(ndi.gaussian_filter(gulz.astype('f4'),1.5),.5):
        if len(c)>60: DIRECT.append(c[:,::-1])
    fineP=fineP|gulz; OWN|=gulz&inner; print('stipple',len(pk))
if 'deep' in K: DIRECT+=centre(black,*K['deep'],inner&~gulz&~DR,0,least=K.get('dleast',8)); print('deep',len(DIRECT))
extra=[]; ctr=np.zeros((H,W),bool); anth=None
if 'knob' in K:
    cx,cy,rx,ry=K['knob']; yy0,xx0=np.mgrid[:H,:W]; ctr=((xx0-cx)/rx)**2+((yy0-cy)/ry)**2<1
    rs=ndi.gaussian_filter(r,(.7,.7,0)); orange=ctr&(rs[...,0]-rs[...,2]>.24)&(rs[...,0]-rs[...,1]>.04)
    orange=morphology.remove_small_objects(ndi.binary_opening(orange),max_size=14)
    dt=ndi.gaussian_filter(ndi.distance_transform_edt(orange),.8); pk=peak_local_max(dt,min_distance=4,labels=orange.astype(int),exclude_border=False)
    mk=np.zeros((H,W),int); mk[tuple(pk.T)]=range(1,len(pk)+1); anth=watershed(-dt,mk,mask=orange)
    m|=lines(np.maximum(black,.7*tone),3,.02,.045,ctr&~ndi.binary_dilation(orange))
m|=lines(black,9,.0030,.0066,f&~ctr&~dk)|lines(black,5,.004,.0105,f&~ctr&~dk)|lines(black,5,.011,.024,f&~ctr&dk)|lines(mix,5,.007,.018,f&~ctr)
# lyse og hvite deler: trykte linjer på rent papir, bare når de er lange nok til å være tegnet
# hovednerver: brede, rolige drag i fargen
s7=morphology.skeletonize(lines(np.clip(tone,0,.35),13,K.get('mlo',.016),K.get('mhi',.034),inner&~vd,rel=.5,flow=10,strict=.93,wide=2.0))
lb3,_=ndi.label(s7,np.ones((3,3))); z3=np.bincount(lb3.ravel()); k3=z3>=70*Z; k3[0]=False; s7=k3[lb3]
have=ndi.binary_dilation(m,iterations=9*Z); m|=ndi.binary_dilation(s7&~have,iterations=1)
free=~inner&~DR&~f&~fine&~OWN
free[:25]=free[-6:]=False; free[:,:25]=free[:,-25:]=False
fl=lines(np.maximum(black,.8*tone),6,K.get('flo',.009),K.get('fhi',.021),free,rel=.45)
fb=box('faint')  # svært svake linjer på rent papir: lavere terskel bare her
if fb.any(): fl|=lines(np.maximum(black,.8*tone),6,.0015,.005,free&fb,rel=.45)
fs=morphology.skeletonize(fl); lb2,_=ndi.label(fs,np.ones((3,3))); sz=np.bincount(lb2.ravel()); keep=sz>=K.get('flen',40)*Z; keep[0]=False
free=keep[lb2]; m|=ndi.binary_dilation(free,iterations=1); free=ndi.binary_dilation(free[::Z,::Z]|free[1::Z,1::Z]|free[1::Z,::Z]|free[::Z,1::Z],iterations=5)
m&=~up(OWN); sk0=morphology.skeletonize(m); sk=np.where(up(box('hair')|fineP),prune(sk0,3*Z),np.where(up(inner&(ndi.gaussian_filter(r.max(2),3)<K.get('calm',.8))),prune(sk0,K.get('spur',9)*Z),prune(sk0,5*Z)))
lb4,_=ndi.label(sk,np.ones((3,3))); z4=np.bincount(lb4.ravel()); k4=z4>=K.get('least',14)*Z; k4[0]=False; sk&=k4[lb4]|up(fineP)
def rungs(raw,mx):  # små tverrstykker mellom to streker som begge går rett videre
    at={}
    for i,p in enumerate(raw):
        for e in (0,-1): at.setdefault(p[e],[]).append((i,e))
    def hd(i,e):
        p=raw[i]; q=p if e==0 else p[::-1]; v=np.subtract(q[min(len(q)-1,8)],q[0]).astype(float); return v/(np.hypot(*v) or 1)
    bad=set()
    for i,p in enumerate(raw):
        if len(p)>mx*Z or p[0]==p[-1]: continue
        t=0
        for e in (0,-1):
            o=[hd(*q) for q in at[p[e]] if q[0]!=i and q[0] not in bad]; me=hd(i,e)
            t+=any(a@b<-.75 and abs(a@me)<.75 for k,a in enumerate(o) for b in o[k+1:])
        if t==2: bad.add(i)
    return [p for i,p in enumerate(raw) if i not in bad]
raw=skeleton_paths(sk)
for _ in range(2):
    raw=rungs(raw,9); g=Image.new('L',(W*Z,H*Z)); dr=ImageDraw.Draw(g)
    for p in raw: dr.line([(x,y) for y,x in p],fill=1)
    raw=skeleton_paths(np.asarray(g)>0)
def smooth(a,n=7):
    if len(a)<=n: return a
    b=np.pad(a,((n//2,n//2),(0,0)),'edge'); k=np.ones(n)/n
    b=np.stack([np.convolve(b[:,i],k,'valid') for i in (0,1)],1); b[0],b[-1]=a[0],a[-1]; return b
L=lambda a: float(np.hypot(*np.diff(a,axis=0).T).sum())
at=lambda m,p: bool(m[min(max(int(p[1]),0),H-1),min(max(int(p[0]),0),W-1)])
def unhook(a):  # kutter en krok på inntil 9 bildepunkter i enden av en lengre strek
    for _ in range(2):
        a=a[::-1]
        if len(a)<60: continue
        for k in range(18,3,-1):
            u,v=a[k]-a[0],a[min(k+22,len(a)-1)]-a[k]; nu,nv=np.hypot(*u),np.hypot(*v)
            if nv and (nu<2 or u@v*-1/(nu*nv)>.98 and False or (-(u@v))/(max(nu,.1)*nv)<.25): a=a[k:]; break
    return a
out=[]
for p in join_straight(raw):
    a=smooth(np.array([(x,y) for y,x in p],float))/Z
    if len(a)<2 or (L(a)<16 and np.hypot(*(a[0]-a[-1]))<4): continue
    q=a[len(a)//2]
    if not at(fineP,q) and not at(ctr,q): a=unhook(a)
    if L(a)>=(10 if at(vd,q) else 9 if at(inner,q) else 5 if at(fineP,q) else 8): out.append(a)

import pickle; os.makedirs(WORK,exist_ok=True)
outer=(np.asarray(Image.fromarray(((lines(black,4,.006,.015,(near|f)&~inner)|(m&up(f)))*255).astype('u1')).resize((W,H),Image.BOX))>60)
pickle.dump(dict(direct=DIRECT,out=out,anth=anth,col=col,f=f,R=R,fine=fineP,ctr=ctr,black=black,tone=tone,mix=mix,r=r,vd=vd,inner=inner,outer=outer,free=free,K=K,W=W,H=H),open(WORK+'/s1.pkl','wb'))
im.save(WORK+'/crop.png'); print(name,len(out))
