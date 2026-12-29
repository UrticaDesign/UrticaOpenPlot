import sys,time
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from skimage import measure,morphology
from numba import njit
import trace_plate as T
from trace_ink import centre_lines,darkness
L=lambda q:np.hypot(*np.diff(q,axis=0).T).sum()
def flow(d,near,far):
    """Retningen til strekene i stikket, som enhetsvektorer. Inne i svarte flater styrer strekene rundt."""
    gy,gx=np.gradient(ndi.gaussian_filter(d,1.5)); a,b=gx*gx-gy*gy,2*gx*gy
    A=B=0
    for s,w in((near,1.),(far,.15)):
        A=A+w*ndi.gaussian_filter(a,s);B=B+w*ndi.gaussian_filter(b,s)
    t=np.arctan2(B,A)/2+np.pi/2
    return np.cos(t).astype(np.float32),np.sin(t).astype(np.float32)
@njit(cache=True)
def streams(ux,uy,ok,seedy,seedx,gap,least,jump,step=1.0):
    h,w=ok.shape;who=np.zeros((h,w),np.int32);R=int(np.ceil(gap));out=[];n=0
    def_free=lambda:0
    for k in range(len(seedy)):
        n+=1;sy,sx=float(seedy[k]),float(seedx[k]);half=[]
        for sign in(1.,-1.):
            pts=[];y,x=sy,sx;px,py=0.,0.
            off=0
            while True:
                i,j=int(round(y)),int(round(x))
                if i<0 or j<0 or i>=h or j>=w:break
                if ok[i,j]:off=0
                else:
                    off+=1
                    if off>jump or not len(pts):break
                clash=False
                for a in range(max(0,i-R),min(h,i+R+1)):
                    for b in range(max(0,j-R),min(w,j+R+1)):
                        q=who[a,b]
                        if q and q!=n:
                            r=(a-y)**2+(b-x)**2
                            if r<(gap*gap if not len(pts) else (gap*.62)**2):clash=True;break
                    if clash:break
                if clash:break
                pts.append((x,y))
                vx,vy=ux[i,j],uy[i,j]
                if not(px or py):vx*=sign;vy*=sign
                elif vx*px+vy*py<0:vx=-vx;vy=-vy
                px,py=.6*px+.4*vx,.6*py+.4*vy;m=(px*px+py*py)**.5+1e-9;x+=px/m*step;y+=py/m*step
                if len(pts)>900:break
            if off:pts=pts[:-off] if off<=len(pts) else pts[:0]
            half.append(pts)
        if len(half[0])+len(half[1])<least:continue
        line=half[1][::-1]+half[0][1:]
        for x,y in line:who[int(round(y)),int(round(x))]=n
        out.append(line)
    return out
def trace(im,Z=2,sn=9,sf=25,wide=.9,long=2.2,lo=.02,hi=.045,rel=.3,least=4,gap=2.7,thick=2.4,black=.5,keep=None,eyes=()):
    """Strekene i stikket. Tynne streker spores på midten. Der trykket er helsvart og enkeltstrekene har flytt sammen, legges
    strek ved strek langs stikkets egen retning, og de hvite rissene i det svarte står igjen."""
    kz=None if keep is None else np.asarray(Image.fromarray(keep).resize((im.width*Z,im.height*Z)))
    d=darkness(im,Z);f=ndi.gaussian_filter(d,.35*Z)
    ink=f>black
    solid=morphology.opening(ink,morphology.disk(int(round(thick*Z))))
    solid=morphology.remove_small_objects(solid,max_size=int(40*Z*Z))
    if kz is not None:solid&=kz
    sk,r=centre_lines(im,Z,wide=wide,long=long,low=lo,high=hi,rel=rel,keep=kz)
    sk&=~ndi.binary_dilation(solid,iterations=1)
    segs,eye=[],[]
    for p in T.join_straight(T.skeleton_paths(sk)):
        q=np.array([(x,y) for y,x in p],float)
        if len(q)<2:continue
        if len(q)>9:
            for i in(0,1):q[3:-3,i]=np.convolve(q[:,i],np.ones(7)/7,'valid')
        segs.append(measure.approximate_polygon(q,.27*Z).astype(float))
    ux,uy=flow(d,sn*Z,sf*Z)
    ok=solid&(ndi.distance_transform_edt(ink)>.9*Z)
    dist=ndi.distance_transform_edt(ok);sy,sx=np.nonzero(ok);o=np.argsort((dist[sy,sx]*4).astype(int)*0+np.random.default_rng(1).random(len(sy)))
    # Første strek langs kanten av hver flate, så resten legger seg inntil hverandre
    edge=dist[sy,sx]<1.5;o=np.concatenate([o[edge[o]],o[~edge[o]]])
    st=[measure.approximate_polygon(np.array(q),.3*Z) for q in streams(ux,uy,ok,sy[o],sx[o],gap*Z,5*Z,int(1.6*Z))]
    for ex,ey,er in eyes:
        # Øyet: ringene følger pupillens og irisens egen form
        yy,xx=np.indices(d.shape);here=(xx/Z-ex)**2+(yy/Z-ey)**2<er*er
        far=lambda q:np.hypot(*(np.asarray(q).mean(0)/Z-(ex,ey)))>er
        segs=[q for q in segs if far(q)];st=[q for q in st if far(q)]
        lab,m=ndi.label(ink&here);dd=ndi.distance_transform_edt(np.pad(ink&here,1))[1:-1,1:-1]
        k=.9*Z
        while k<dd.max()+.01:
            for c in measure.find_contours(ndi.gaussian_filter(dd,.8),k):
                if len(c)>5*Z:
                    q=measure.approximate_polygon(c[:,::-1],.2*Z)
                    if len(q)>2:eye.append(q)
            k+=2*Z
    met,g,j,near=T.meet(segs+st,r*1000,lo*1000,snap=2*Z,gap=5*Z,cone=.8,proof=.85)
    from collections import Counter;c=Counter(g)
    out=[q/Z for q,a in zip(met,g) if L(q)/Z>=least or (c[a]>1 and L(q)/Z>=1.5)]
    return out+[np.asarray(q)/Z for q in eye],d,solid
def cover(size,ls,w,Z):
    m=Image.new('L',(size[0]*Z,size[1]*Z),0);p=ImageDraw.Draw(m)
    for q in ls:p.line([(x*Z+Z/2,y*Z+Z/2) for x,y in q],fill=1,width=max(1,round(w*Z)),joint='curve')
    return np.asarray(m)>0
def show(size,ls,w=2.6,Z=2):
    return Image.fromarray(np.where(cover(size,ls,w,Z),25,255).astype(np.uint8)).resize(size,Image.LANCZOS)
def report(im,ls,d,Z=2,w=2.6):
    """Blekk uten strek, i prosent (en strek dekker en pennebredde og ett bildepunkt til hver side)."""
    ink=ndi.gaussian_filter(d,.35*Z)>.35;c=cover(im.size,ls,w+2,Z);return 100*(ink&~c).sum()/ink.sum()
if __name__=='__main__':
    im=Image.open('/root/scans/tuft.jpg').convert('RGB').crop((390,560,2100,1700))
    t=time.time();ls,d,s=trace(im,eyes=[(891,224,12),(1156,554,11)]);print(len(ls),round(sum(map(L,ls))),'uncovered %.1f'%report(im,ls,d),time.time()-t)
    a=show(im.size,ls);a.save('/root/scans/full.png')
    import pickle;pickle.dump(ls,open('/root/scans/tuft.pkl','wb'))
    q=(700,130,1300,650);S=Image.new('RGB',(2010,866));S.paste(im.crop(q).resize((1000,866)),(0,0));S.paste(a.crop(q).resize((1000,866)),(1010,0));S.save('/root/scans/c.png')
