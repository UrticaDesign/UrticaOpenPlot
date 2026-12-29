"""Sporer et kobberstikk strek for strek. Hver gravert strek blir én hel midtlinje. Der streken i trykket er bredere enn
pennen, går pennen én gang til ved siden av, akkurat så langt sverten rekker. Ingenting legges til der det ikke er svert."""
import json,sys,time
import numpy as np
import scipy.fft as F
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage import filters,measure,morphology
import trace_plate as T
from trace_ink import prune

WAYS=16
length=lambda q:float(np.hypot(*np.diff(q,axis=0).T).sum())

def darkness(rgb,zoom):
    a=np.asarray(rgb).astype(np.float32).mean(2)
    paper=ndi.percentile_filter(a[::6,::6],85,size=41);paper=ndi.gaussian_filter(np.maximum(paper,np.percentile(a,70)),5)
    paper=np.asarray(Image.fromarray(paper).resize((a.shape[1],a.shape[0]),Image.BILINEAR))
    d=np.clip(1-a/paper,-.2,1)
    return np.asarray(Image.fromarray(d).resize((a.shape[1]*zoom,a.shape[0]*zoom),Image.BICUBIC)),d

def flow(d,Z,near=3.):
    gy,gx=np.gradient(ndi.gaussian_filter(d,.8));s=near
    a,b,e=(ndi.gaussian_filter(v,s) for v in(gx*gx-gy*gy,2*gx*gy,gx*gx+gy*gy))
    up=lambda v:np.asarray(Image.fromarray(v.astype(np.float32)).resize((d.shape[1]*Z,d.shape[0]*Z),Image.BILINEAR))
    coh=np.hypot(a,b)/(e+1e-5);return up(a),up(b),up(coh)

def ridges(D,a,b,coh,Z,wide,long):
    r=int(3*long*Z);y,x=np.mgrid[-r:r+1,-r:r+1].astype(np.float32);h,w=D.shape
    size=(F.next_fast_len(h+2*r,True),F.next_fast_len(w+2*r,True));im=F.rfft2(D,size,workers=4)
    best=np.full(D.shape,-1,np.float32);way=np.zeros(D.shape,np.uint8)
    ang=np.arctan2(b,a)/2+np.pi/2   # strekenes retning
    lim=np.where(coh>.5,.45,np.where(coh>.3,.8,9.)).astype(np.float32)
    for i in range(WAYS):
        t=np.pi*i/WAYS;u,v=x*np.cos(t)+y*np.sin(t),y*np.cos(t)-x*np.sin(t);W,LO=wide*Z,long*Z
        k=(1-v*v/W**2)*np.exp(-v*v/(2*W**2)-u*u/(2*LO**2));k=(k-k.mean())/(2*np.pi*W*LO)
        q=F.irfft2(im*F.rfft2(k.astype(np.float32),size,workers=4),size,workers=4)[r:r+h,r:r+w]
        dt=np.abs((ang-t+np.pi/2)%np.pi-np.pi/2);m=(q>best)&(dt<lim);best[m]=q[m];way[m]=i
    return best,way

def link(ls,D,Z,gap=7.,cone=.9):
    """Ender som peker mot hverandre, med svert imellom, blir én strek."""
    ls=[np.asarray(q,float) for q in ls]
    ends=[(i,s) for i in range(len(ls)) for s in(0,1)]
    def tip(q,s):
        p=q if s==0 else q[::-1];e=p[0];n=p[min(len(p)-1,3*Z)];v=e-n;return e,v/(np.hypot(*v)+1e-9)
    P=np.array([tip(ls[i],s)[0] for i,s in ends]);V=np.array([tip(ls[i],s)[1] for i,s in ends])
    cand=[]
    for i,j in cKDTree(P).query_pairs(gap*Z):
        if ends[i][0]==ends[j][0]:continue
        c=P[j]-P[i];n=np.hypot(*c)+1e-9;c/=n
        if n>1.2*Z and(c@V[i]<cone or -(c@V[j])<cone):continue
        if V[i]@V[j]>-cone+.1:continue
        t=np.linspace(0,1,9)[:,None];g=P[i]+(P[j]-P[i])*t;v=ndi.map_coordinates(D,[g[:,1],g[:,0]],order=1)
        if v.min()<.1:continue
        cand.append((n,i,j))
    mate={}
    for n,i,j in sorted(cand):
        if i in mate or j in mate:continue
        mate[i]=j;mate[j]=i
    out=[];used=set()
    for start in list(range(len(ends))):
        i0=ends[start][0]
        if i0 in used or start in mate and all((2*k+s) in mate for k,s in[(i0,0),(i0,1)]):continue
        k=start;chain=[]
        while True:
            i,s=ends[k]
            if i in used:break
            used.add(i);chain.append(ls[i] if s==0 else ls[i][::-1]);o=2*i+(1-s)
            if o not in mate:break
            k=mate[o]
        if chain:out.append(np.concatenate(chain))
    out+=[ls[i] for i in range(len(ls)) if i not in used]
    return out

def stray(ls,a,b,coh,Z,short=9.):
    """Tverrstykker mellom to graverte streker: korte, på tvers av alt rundt, og med begge ender i en annen strek."""
    pts=np.concatenate(ls);own=np.repeat(np.arange(len(ls)),[len(q) for q in ls]);tree=cKDTree(pts);out=[]
    for i,q in enumerate(ls):
        if length(q)<short*Z:
            v=q[-1]-q[0];x,y=q[len(q)//2].astype(int);f=np.arctan2(b[y,x],a[y,x])/2+np.pi/2
            off=abs((np.arctan2(v[1],v[0])-f+np.pi/2)%np.pi-np.pi/2)
            if coh[y,x]>.45 and off>.5:
                hit=[any(own[j]!=i for j in tree.query_ball_point(e,2.2*Z)) for e in(q[0],q[-1])]
                if all(hit) or (any(hit) and length(q)<5*Z):continue
        out.append(q)
    return out

def smooth(q,k):
    if len(q)<k+2:return q
    h=k//2;p=np.pad(q,((h,h),(0,0)),mode='reflect',reflect_type='odd');c=np.cumsum(np.vstack([[0,0],p]),0);return (c[k:]-c[:-k])/k

def raster(shape,ls,w):
    m=Image.new('L',shape[::-1],0);p=ImageDraw.Draw(m)
    for q in ls:p.line([(x,y) for x,y in q],fill=1,width=max(1,int(round(w))),joint='curve')
    return np.asarray(m)>0

def area(d,skip=(),low=.13):
    """Der tegningen er: den største samlingen av svert, uten papirflekker, tall og navn rundt."""
    m=ndi.gaussian_filter(d,1.2)>low
    m=morphology.closing(np.pad(m,20),morphology.disk(7))[20:-20,20:-20];m=ndi.binary_fill_holes(m)
    for x0,y0,x1,y1 in skip:m[y0:y1,x0:x1]=False
    m=morphology.opening(m,morphology.disk(2))
    lab,n=ndi.label(m);s=ndi.sum(m,lab,range(1,n+1));k=np.argmax(s)+1
    return morphology.dilation(lab==k,morphology.disk(4))

def trace(im,Z=3,pen=1.8,wide=.75,long=3.,low=.012,high=.035,least=3.,skip=(),keep=None,rounds=3,paper=.13):
    D,d=darkness(im,Z);keep=area(d,skip,paper) if keep is None else keep
    K=np.asarray(Image.fromarray(keep).resize((D.shape[1],D.shape[0])))
    a,b,coh=flow(d,Z,3.);A2,B2,C2=flow(d,Z,8.)
    # Der strekene rundt er uklare, styrer den større omegnen retningen
    m=(coh<.5)&(C2>.45);a=np.where(m,A2,a);b=np.where(m,B2,b);coh=np.where(m,C2,coh);R,way=ridges(D,a,b,coh,Z,wide,long);t=way*np.pi/WAYS
    nx,ny=-np.sin(t).astype(np.float32),np.cos(t).astype(np.float32);yy,xx=np.indices(D.shape).astype(np.float32)
    side=lambda k:ndi.map_coordinates(R,[yy+k*ny,xx+k*nx],order=1,mode='nearest')
    G=ndi.gaussian_filter(D,.35*Z)
    ok=(R>=side(1))&(R>side(-1))&(G>.05)&K
    ok=ndi.binary_dilation(ok,np.ones((3,3)))
    sk=filters.apply_hysteresis_threshold(np.where(ok,R,0),low,high)&ok
    sk=prune(morphology.skeletonize(sk),int(2.5*Z))
    ls=[]
    for p in T.join_straight(T.skeleton_paths(sk)):
        q=np.array([(x,y) for y,x in p],float)
        if len(q)>1:ls.append(q)
    ls=stray(ls,A2,B2,C2,Z);ls=link(ls,G,Z);ls=link(ls,G,Z,gap=9.,cone=.96)
    ls=[smooth(q,2*Z+1) for q in ls if length(q)>=least*Z]
    # Sverten: midt mellom mørkt og lyst rundt hvert punkt
    n=int(4*Z)|1;hi=ndi.gaussian_filter(ndi.maximum_filter(G,size=n),Z);lo=ndi.gaussian_filter(ndi.minimum_filter(G,size=n),Z)
    ink=(G>np.clip((hi+lo)/2,.16,.62))&K
    soft=(ink&K).astype(np.float32)
    W=pen*Z;cov=raster(D.shape,ls,W);dark=[]
    prev=ls
    for r in range(rounds):
        new=[]
        for q in prev:
            if len(q)<4:continue
            v=np.gradient(smooth(q,4*Z+1),axis=0);v/=np.hypot(*v.T)[:,None]+1e-9;nrm=np.c_[-v[:,1],v[:,0]]
            for s in(-1,1):
                o=q+nrm*s*W*.72;x=np.clip(o[:,0].round().astype(int),0,D.shape[1]-1);y=np.clip(o[:,1].round().astype(int),0,D.shape[0]-1)
                x2=np.clip((q[:,0]+nrm[:,0]*s*W*.88).round().astype(int),0,D.shape[1]-1);y2=np.clip((q[:,1]+nrm[:,1]*s*W*.88).round().astype(int),0,D.shape[0]-1)
                on=ndi.uniform_filter1d((soft[y2,x2]*~cov[y2,x2]).astype(float),10*Z+1,mode='nearest')>.38
                lab,m=ndi.label(on)
                for i in range(1,m+1):
                    w=np.nonzero(lab==i)[0];p=o[w[0]:w[-1]+1]
                    if length(p)<7*Z:continue
                    new.append(p)
                    for a_ in[p]:pass
            if len(new)%50==0:pass
        # samme strek fra to naboer skal bare tegnes én gang
        new.sort(key=length,reverse=True);kept=[]
        for p in new:
            x=np.clip(p[:,0].round().astype(int),0,D.shape[1]-1);y=np.clip(p[:,1].round().astype(int),0,D.shape[0]-1)
            free=~cov2[y,x] if r or kept else np.ones(len(p),bool)
            if free.mean()<.5:continue
            kept.append(p)
            if len(kept)==1 and r==0:cov2=np.zeros(D.shape,bool)
            for dx in range(-int(W*.4),int(W*.4)+1):
                cov2[y,np.clip(x+dx,0,D.shape[1]-1)]=True;cov2[np.clip(y+dx,0,D.shape[0]-1),x]=True
        if not kept:break
        dark.append(kept);cov|=raster(D.shape,kept,W);prev=kept
    miss=ink&~ndi.binary_dilation(cov,iterations=max(1,int(.5*Z)));miss=morphology.remove_small_objects(miss,max_size=int(3*Z*Z))
    # Helsvarte partier der ingen enkeltstrek kan skilles ut: pennen følger kanten av sverten og går videre innover
    if miss.any():
        E=ndi.distance_transform_edt(miss);E=ndi.gaussian_filter(E,.4*Z);lev=.15*W;loops=[]
        while lev<E.max():
            for c in measure.find_contours(np.pad(E,1),lev):
                if length(c)>2.2*W:loops.append(c[:,::-1]-1)
            lev+=.72*W
        if loops:dark.append(loops);cov|=raster(D.shape,loops,W);miss&=~ndi.binary_dilation(cov,iterations=max(1,int(.5*Z)));miss=morphology.remove_small_objects(miss,max_size=int(3*Z*Z))
    cut=lambda g,t=.12:[measure.approximate_polygon(q,t*Z)/Z for q in g]
    return cut(ls),[cut(g) for g in dark],dict(miss=100*miss.sum()/max(1,ink.sum()),missmask=miss,keep=keep,size=im.size)

def draw(size,ls,w,k):
    """k = bildepunkter ut per bildepunkt i skannet"""
    s=2;m=Image.new('L',(int(size[0]*k*s),int(size[1]*k*s)),255);p=ImageDraw.Draw(m);f=k*s;r=w*f/2
    for q in ls:
        p.line([(x*f,y*f) for x,y in q],fill=20,width=max(1,int(round(w*f))),joint='curve')
        if r>1.5:
            for x,y in(q[0],q[-1]):p.ellipse((x*f-r,y*f-r,x*f+r,y*f+r),fill=20)
    return m.resize((int(size[0]*k),int(size[1]*k)),Image.LANCZOS)
if __name__=='__main__':
    f,x0,y0,x1,y1,k,out=sys.argv[1],*map(int,sys.argv[2:6]),float(sys.argv[6]),sys.argv[7]
    im=Image.open(f).convert('RGB').crop((x0,y0,x1,y1));t=time.time();a,dk,inf=trace(im,keep=np.ones((y1-y0,x1-x0),bool))
    print(len(a),[len(g) for g in dk],'mangler %.2f'%inf['miss'],'%.0fs'%(time.time()-t))
    A=im.resize((int(im.width*k),int(im.height*k)),3);S=Image.new('RGB',(A.width*3+20,A.height),'white');S.paste(A,(0,0))
    S.paste(draw(im.size,a,1.8,k),(A.width+10,0));S.paste(draw(im.size,a+sum(dk,[]),1.8,k),(A.width*2+20,0));S.save(out)
