"""Sporer Archaeopteryx-fossilet i Berlin fra tavle I i Wilhelm Dames: «Ueber Archaeopteryx» (1884, fri for opphavsrett).

Skannet: https://archive.org/details/ueberarchaeopter00dame, side 0095 i full størrelse.
Knoklene skilles fra steinen på fargen, ribbein og fjær finnes med smale filtre i alle retninger.
Bruk: python3 tools/trace_archaeopteryx.py side.jpg core/skeletonPlates/archaeopteryx.js   (trenger numpy, scipy, scikit-image og Pillow)
"""
import sys
import numpy as np,json
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from skimage import color,measure,morphology,filters
import trace_plate as T
im=Image.open(sys.argv[1]).convert('RGB').crop((95,130,2540,2950));a=np.asarray(im).astype(np.float32).copy()
H,W=a.shape[:2]
# Brettene i arket: fyll et smalt bånd med verdiene på hver side
def fold_v(y0,y1,x0,x1,r):
    for y in range(y0,y1):
        x=int(round(x0+(x1-x0)*(y-y0)/(y1-y0)));l,h=x-r,x+r;t=np.linspace(0,1,h-l)[:,None]
        p=a[y,l-5:l].mean(0);q=a[y,h:h+5].mean(0);a[y,l:h]=p*(1-t)+q*t
fold_v(0,1540,1274,1272,7);fold_v(1540,H,1267,1254,13)
def fold_h(x0,x1,y0,y1,r):
    for x in range(x0,x1):
        y=int(round(y0+(y1-y0)*(x-x0)/(x1-x0)));l,h=y-r,y+r;t=np.linspace(0,1,h-l)[:,None]
        p=a[l-5:l,x].mean(0);q=a[h:h+5,x].mean(0);a[l:h,x]=p*(1-t)+q*t
fold_h(0,W,1536,1546,8)
lab=color.rgb2lab(a.clip(0,255).astype(np.uint8)).astype(np.float32);L,A,B=[ndi.gaussian_filter(lab[...,i],1.0) for i in range(3)]
def rel(x,s=161):
    small=ndi.gaussian_filter(x,3)[::8,::8];bg=ndi.median_filter(small,size=s//8);z=ndi.zoom(bg,(H/bg.shape[0],W/bg.shape[1]),order=1);return x-z[:H,:W]
dB,dL=rel(B),rel(L)
S=dB-0.3*dL
# området med fuglen
P=Image.new('L',(W,H),0);ImageDraw.Draw(P).polygon([(720,200),(1000,350),(1080,800),(1330,790),(1560,820),(1900,800),(2080,960),(1650,960),(1520,1240),(1560,1480),(1430,1850),(1710,2170),(1600,2190),(1370,1920),(1290,1780),(1010,1960),(1150,2280),(1060,2270),(960,1960),(690,2520),(680,2480),(850,1880),(1050,1600),(1140,1380),(1090,1130),(980,1130),(970,1260),(680,1420),(640,1380),(820,1100),(820,960),(740,920),(740,850),(960,620),(720,300)],fill=255)
bird=np.asarray(P)>0
from skimage.filters import sato
K=2  # knoklene måles i dobbel størrelse
y0,y1,x0,x1=230,2580,630,2140
sub=np.asarray(Image.fromarray(a.clip(0,255).astype(np.uint8)).crop((x0,y0,x1,y1)).resize(((x1-x0)*K,(y1-y0)*K),Image.BICUBIC))
lb=color.rgb2lab(sub).astype(np.float32)
def up(z):return np.asarray(Image.fromarray(z[y0:y1,x0:x1].astype(np.float32)).resize((sub.shape[1],sub.shape[0]),Image.BILINEAR))
bgB,bgL=up(B-dB),up(L-dL)
b_=ndi.gaussian_filter(lb[...,2],1.6)-bgB;l_=ndi.gaussian_filter(lb[...,0],1.6)-bgL
S2=b_-0.3*l_;bz=up(bird.astype(float))>.5
m=filters.apply_hysteresis_threshold(np.where(bz&(b_>1.6),S2,0),5.2,9.5)
m=morphology.remove_small_objects(m,max_size=700);m=ndi.binary_closing(m,iterations=2)
m=ndi.binary_opening(m,iterations=2);m=morphology.remove_small_objects(m,max_size=900);m=morphology.remove_small_holes(m,max_size=90)
def back(q):return np.asarray(q,float)/K+[x0,y0]
rings=[back(measure.approximate_polygon(c[:,::-1],0.9)) for c in measure.find_contours(ndi.gaussian_filter(m.astype(float),2.0),0.5) if len(c)>60]
def paths(mask,least,smooth=9,tol=0.9):
    out=[]
    for p in T.join_straight(T.skeleton_paths(mask)):
        q=np.array([(x,y) for y,x in p],float)
        if len(q)<least:continue
        if len(q)>smooth:
            h=smooth//2
            for k in(0,1): q[h:-h,k]=np.convolve(q[:,k],np.ones(smooth)/smooth,'valid')
        out.append(measure.approximate_polygon(q,tol))
    return out
# streker inne i knoklene: skiller mellom ledd, sprekker og huller
r=sato(lb[...,0],sigmas=[2,3],black_ridges=True);inn=ndi.binary_erosion(m,iterations=5)
ik=filters.apply_hysteresis_threshold(np.where(inn,r,0),0.85,1.9);ik=morphology.remove_small_objects(ik,max_size=40)
inner=[back(q) for q in paths(ik,18)]
# ribbein
from scipy.signal import fftconvolve
def bank(z,sw,sl,n=32):
    """Lange, smale filtre i alle retninger: finner svake streker som holder retningen."""
    best=np.full(z.shape,-1e9,np.float32);r=int(sl*2.6);yy,xx=np.mgrid[-r:r+1,-r:r+1].astype(np.float32);z=z-ndi.gaussian_filter(z,12)
    for i in range(n):
        t=np.pi*i/n;u=xx*np.cos(t)+yy*np.sin(t);v=-xx*np.sin(t)+yy*np.cos(t)
        k=np.exp(-u*u/(2*sl*sl))*(v*v/sw**2-1)*np.exp(-v*v/(2*sw*sw));k-=k.mean();k/=np.abs(k).sum()/2
        best=np.maximum(best,fftconvolve(z,k,mode='same'))
    return best
t=Image.fromarray((m*255).astype(np.uint8)).resize((x1-x0,y1-y0));full=np.zeros((H,W),bool);full[y0:y1,x0:x1]=np.asarray(t)>90
def poly(pts):
    P=Image.new('L',(W,H),0);ImageDraw.Draw(P).polygon(pts,fill=255);return np.asarray(P)>0
flat=np.where(full,ndi.median_filter(lab[...,0][::4,::4],41).repeat(4,0).repeat(4,1)[:H,:W],lab[...,0])
R=poly([(1080,850),(1330,830),(1410,1060),(1420,1390),(1210,1390),(1190,1150),(1090,1040)])&~ndi.binary_dilation(full,iterations=4)
rr=bank(flat-0.5*np.where(full,0,lab[...,2]-ndi.gaussian_filter(lab[...,2],12)),2.0,8)
rk=filters.apply_hysteresis_threshold(np.where(R,rr,0),1.25,2.3);rk=morphology.remove_small_objects(rk,max_size=70)
def cut(q,deg=32,least=24):
    """Deler en strek der den knekker, så streker som krysser hverandre ikke henger sammen."""
    q=np.asarray(q,float);d=np.diff(q,axis=0);an=np.arctan2(d[:,1],d[:,0]);i0=0;out=[]
    for i in range(1,len(d)+1):
        if i==len(d) or abs((an[i]-an[i-1]+np.pi)%(2*np.pi)-np.pi)>np.radians(deg):
            p=q[i0:i+1];i0=i
            if np.hypot(*np.diff(p,axis=0).T).sum()>=least:out.append(p)
    return out
ribs=[p for q in paths(rk,24,13) for p in cut(q)]
free=~ndi.binary_dilation(full,iterations=5)&~ndi.binary_dilation(R,iterations=3)
free[:, :26]=False;free[:22]=False;free[:,-16:]=False
Lr=lab[...,0]
dark=ndi.gaussian_filter(dL,2)<-9
near=ndi.binary_dilation(dark,iterations=3)
s1=sato(Lr,sigmas=[1.5],black_ridges=True);st=filters.apply_hysteresis_threshold(np.where(free&near,s1,0),2.2,4.2);st=morphology.remove_small_objects(st,max_size=40)
stone=paths(st,16,7)
FE=poly([(110,130),(560,215),(700,330),(960,650),(950,720),(800,760),(700,900),(560,870),(260,750),(200,480),(110,300)])|poly([(1530,830),(1700,790),(1960,860),(2180,1090),(2440,1380),(2380,1480),(2000,1560),(1800,1610),(1560,1430),(1300,1090),(1500,1240)])|poly([(1010,1250),(620,1560),(700,1700),(440,2060),(560,2200),(900,2620),(960,2560),(1000,2100),(900,1900),(1100,1700),(1260,1600),(1050,1480)])|poly([(1100,1690),(1330,1600),(1420,1560),(1330,1850),(1280,1830),(1060,1860)])|poly([(1430,1800),(1530,1500),(1620,1560),(1480,1880)])|poly([(980,620),(1240,600),(1240,740),(980,740)])
fb=bank(flat,2.0,13)
fe=filters.apply_hysteresis_threshold(np.where(free&~near&FE,fb,0),0.42,0.85);fe=morphology.remove_small_objects(fe,max_size=80)
crack=filters.apply_hysteresis_threshold(np.where(free&~near&~FE,bank(flat,2.0,10),0),1.1,2.2);crack=morphology.remove_small_objects(crack,max_size=90)
stone+=[q for q in paths(crack,60,9)]
def straight(q):return np.hypot(*(q[-1]-q[0]))/max(1,np.hypot(*np.diff(q,axis=0).T).sum())
feath=[p for q in paths(fe,26,15,1.0) for p in cut(q,26,30)]
mid=np.array([q.mean(0) for q in feath]);v=np.array([q[-1]-q[0] for q in feath]);ln=np.hypot(*v.T);z2=ln*np.exp(2j*np.arctan2(v[:,1],v[:,0]))
ok=np.ones(len(feath),bool)
for _ in range(3):  # fjærstrekene i nærheten av hverandre går samme vei; korte streker på tvers er korn i papiret
    n2=np.zeros(len(feath),bool)
    for i in range(len(feath)):
        w=np.exp(-((mid-mid[i])**2).sum(1)/(2*75**2))*ok*ln;w[i]*=.3;f=(w*np.exp(1j*np.angle(z2))).sum()
        n2[i]=abs(np.angle(z2[i]/f))/2<np.radians(24) and abs(f)/w.sum()>.45 if w.sum()>0 else False
    ok=n2
feath=[q for q,k in zip(feath,ok) if k]
edt,ix=ndi.distance_transform_edt(m,return_indices=True);tone=ndi.gaussian_filter(np.where(m,-l_,0),3)/np.maximum(ndi.gaussian_filter(m.astype(float),3),.2)
mf=m.astype(np.float32);loc=tone-ndi.gaussian_filter(tone*mf,34,truncate=2.5)/np.maximum(ndi.gaussian_filter(mf,34,truncate=2.5),.02)
shade=[]
for q in rings:
    p=(np.asarray(q)-[x0,y0])*K;d_=np.hypot(*np.diff(p,axis=0).T);c=np.r_[0,np.cumsum(d_)]
    for s_ in np.arange(4,c[-1],7.0):
        x=np.interp(s_,c,p[:,0]);y=np.interp(s_,c,p[:,1]);i_=min(np.searchsorted(c,s_),len(p)-1);t_=p[i_]-p[i_-1];n_=np.hypot(*t_)
        if n_==0:continue
        nrm=np.array([-t_[1],t_[0]])/n_
        X,Y=int(x+nrm[0]*4),int(y+nrm[1]*4)
        if not(0<=X<m.shape[1] and 0<=Y<m.shape[0]):continue
        if not m[Y,X]:nrm=-nrm
        # skrå strek innover så lenge plansjen er mørk
        dr=nrm*.8+t_/n_*.6;dr/=np.hypot(*dr);L_=0
        for k in range(2,60):
            X,Y=int(x+dr[0]*k),int(y+dr[1]*k)
            if not(0<=X<m.shape[1] and 0<=Y<m.shape[0]) or not m[Y,X] or loc[Y,X]<0.9:
                if k<9 and 0<=X<m.shape[1] and 0<=Y<m.shape[0] and m[Y,X]:continue
                break
            L_=k
        if L_>=9:shade.append(back(np.array([[x+dr[0]*2,y+dr[1]*2],[x+dr[0]*L_,y+dr[1]*L_]])))
Z=1956/W
SK=up(poly([(832,1105),(742,1270),(690,1345),(672,1395),(740,1395),(830,1345),(925,1290),(968,1235),(955,1200),(900,1155)]).astype(float))>.5
z=ndi.gaussian_filter(lb[...,2],1)-0.5*ndi.gaussian_filter(lb[...,0],1)
hd=ndi.gaussian_filter(np.where(SK,z-ndi.gaussian_filter(z,22),0),1.2)
for lev in(1.6,):
    for c in measure.find_contours(np.where(ndi.binary_dilation(m,iterations=3),-9,hd),lev):
        if len(c)>50:inner.append(back(measure.approximate_polygon(c[:,::-1],.8)))
li=filters.apply_hysteresis_threshold(np.where(SK&ndi.binary_erosion(m,iterations=1),sato(lb[...,0],sigmas=[1.5,2.5],black_ridges=False),0),1.6,3.2);li=morphology.remove_small_objects(li,max_size=30)
for c in measure.find_contours(ndi.gaussian_filter(li.astype(float),1),.4):
    if len(c)>22:inner.append(back(measure.approximate_polygon(c[:,::-1],.7)))
def draw(sc,box=None):
    D=Image.new('RGB',(int(W*sc),int(H*sc)),'white');d=ImageDraw.Draw(D)
    for g_,c,w in((stone,(120,120,120),1.3),(feath,(170,130,80),1.3),(ribs,(60,40,20),2),(inner,(60,60,60),1.4),(shade,(110,110,110),1.1),(rings,(0,0,0),2.4)):
        for q in g_:d.line([tuple(v*sc) for v in np.asarray(q,float)],fill=c,width=max(1,int(w*sc+.5)))
    return D
draw(.8).save('/tmp/s2/arch_t.png');draw(1.5).crop((900,1150,2500,2500)).save('/tmp/s2/arch_tz.png')

print({k:(len(v),sum(len(q) for q in v)) for k,v in dict(rings=rings,shade=shade,inner=inner,ribs=ribs,feath=feath,stone=stone).items()})

from skimage.measure import approximate_polygon
import trace_feathers as TF
feath=TF.merge(TF.feathers(np.asarray(im.convert('L')).astype(np.float32)),feath)
# Ribbein og fjærstreker møter hverandre og knoklene, ende mot ende eller ende mot strek, når gapet er lite
ones=np.full((int(H)+1,int(W)+1),99.);fl_=lambda l:[np.asarray(q,float) for q in l]
bony,_=T.meet(fl_(ribs)+fl_(rings)+fl_(inner),ones,1,snap=6,gap=16,cone=.7);ribs=bony[:len(ribs)];inner=bony[len(ribs)+len(rings):]
soft,_=T.meet(fl_(feath)+fl_(rings),ones,1,snap=6,gap=16,cone=.85);feath=soft[:len(feath)]
d=dict(rings=rings,shade=shade,inner=inner,ribs=ribs,feath=feath,stone=stone,W=W,H=H)
def flat(ls,tol=.7,least=2):
    o=[]
    for q in ls:
        q=approximate_polygon(np.asarray(q,float),tol);q=np.round(q).astype(int)
        q=q[np.r_[True,np.any(np.diff(q,axis=0)!=0,axis=1)]]
        if len(q)>=least:o.append(q.flatten().tolist())
    return o
def closed(ls):
    o=[]
    for q in ls:
        q=np.asarray(q,float);n=len(q)
        a=flat([q],.7,4)
        if a:
            if a[0][:2]!=a[0][-2:]:a[0]+=a[0][:2]
            o+=a
    return o
def size(q):return -np.hypot(*np.diff(np.asarray(q,float),axis=0).T).sum()
out={'w':d['W'],'h':d['H'],'bones':closed(sorted(d['rings'],key=size)),'ribs':flat(sorted(d['ribs'],key=size)),'inner':flat(sorted(d['inner'],key=size)),'shade':flat(d['shade'],0),'plume':flat(sorted(d['feath'],key=size)),'stone':flat(sorted(d['stone'],key=size))}
parts={'skull':[560,880,830,980,900,1130,1010,1200,970,1290,740,1420,560,1420],'tail':[1080,1460,1190,1460,1190,1600,900,2000,750,2520,600,2520,740,1980,1000,1600],'hind':[1200,1380,1560,1380,1560,1500,1450,1840,1760,2200,1600,2250,1330,1960,1150,2300,960,2300,930,1960,900,1880,1010,1800,1240,1720,1200,1640],'fore':[720,200,1020,200,1040,740,1160,780,1330,790,1420,820,1520,1000,1540,840,2100,820,2100,980,1640,960,1520,1260,1420,1240,1340,1010,1210,1010,1200,900,1150,860,1100,1000,1060,900,720,980]}
js=['// core/skeletonPlates/archaeopteryx.js','// Archaeopteryx-fossilet i Berlin, sporet fra tavle I i Wilhelm Dames: «Ueber Archaeopteryx» (1884, fri for opphavsrett).','// Laget av tools/trace_archaeopteryx.py. Mål i bildepunkter i skannet. Hver linje er [x, y, x, y, …].','','export default {']
for k in('w','h'):js.append(f'  {k}: {out[k]},')
js.append('  parts: '+json.dumps(parts,separators=(',',':'))+',')
# Skyggestrekene over er regnet ut fra tonen og ikke tegnet i originalen. De blir ikke med.
for k in('bones','ribs','inner','plume','stone'):js.append(f'  {k}: '+json.dumps(out[k],separators=(',',':'))+',')
js.append('};');open(sys.argv[2],'w').write('\n'.join(js)+'\n')
print({k:len(v) for k,v in out.items() if isinstance(v,list)})
