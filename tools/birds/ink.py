"""Sporer selve trykksverten: tynne streker på midten, brede så tykke som de er, og de hvite rissene står igjen."""
import sys,json,time
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from skimage import measure,morphology
import trace_plate as T
from trace_ink import darkness,prune,bars
L=lambda q:np.hypot(*np.diff(q,axis=0).T).sum()
def mask(im,Z,c0=.9,R=2.6,mid=.42,sharp=.4,line=2.,deepk=0.,deep=.34,speck=3,hole=2,cut=.115,floor=.12):
    d=darkness(im,Z);g=ndi.gaussian_filter(d,.35*Z);f=g+sharp*(g-ndi.gaussian_filter(g,1.3*Z))
    # Avlange filtre i 16 retninger skiller streker og riss fra korn: sammenhengende streker blir tydeligere, korn ikke
    e=darkness(im,2);up=lambda a:np.asarray(Image.fromarray(a.astype(np.float32)).resize((d.shape[1],d.shape[0]),Image.BICUBIC))
    f=f+line*(up(bars(e,1.7,5.)[0])-up(bars(-e,1.5,5.)[0]))
    n=int(2*R*Z)+1;hi=ndi.gaussian_filter(ndi.maximum_filter(f,size=n),Z);lo=ndi.gaussian_filter(ndi.minimum_filter(f,size=n),Z);C=np.maximum(hi-lo,0)
    # I mørke partier skal et riss være tydelig for å bli hvitt, ellers er det korn i papiret. I lyse teller også svake streker
    k=c0*np.clip((lo-.05)/.3,0,1)+deepk*np.clip((ndi.gaussian_filter(lo,1.5*Z)-.22)/.25,0,1);thr=((hi+lo)/2*C+mid*k)/(C+k+1e-6);tone=ndi.gaussian_filter(d,3.5*Z);M=f>np.maximum(thr-deep*np.clip((tone-.54)/.16,0,1),floor)
    M=morphology.remove_small_objects(M,max_size=int(speck*Z*Z),connectivity=1)
    lab,m=ndi.label(~M)
    if m:
        i=np.arange(1,m+1);area=ndi.sum(~M,lab,i);dybde=ndi.maximum(ndi.maximum_filter(g,size=n)-g,lab,i)
        bad=np.r_[False,(area<hole*Z*Z)|(dybde<cut*2)|((area<4*Z*Z)&(dybde<cut*3.2))];M|=bad[lab]
    return ndi.gaussian_filter(M.astype(float),.28*Z)>.5,d
def paths(M,Z,w=2.6,step=.68,least=2.,tol=.16,rounds=False):
    """w = pennens bredde i bildepunkter i skannet."""
    E=ndi.distance_transform_edt(M);W=w*Z;out=[]
    def loops(lev):
        r=[]
        for c in measure.find_contours(np.pad(ndi.gaussian_filter(E,.35*Z),1),lev):
            q=measure.approximate_polygon(c[:,::-1]-1,tol*Z)
            if len(q)>1 and L(q)>1.2*W:r.append(q)
        return r
    # Bare der sverten er merkbart bredere enn pennen, går pennen langs begge kanter og videre innover
    fat=morphology.reconstruction(np.where(E>.72*W,E,0),np.where(E>.45*W,E,0))>0 if (E>.72*W).any() else np.zeros_like(M)
    E0=E;E=np.where(fat,E0,0);lev=W*.5;top=E.max()
    rs=[]
    while lev<top:rs.append(loops(lev));out+=rs[-1];lev+=step*W
    E=E0;done=cov(M.shape,out,W)
    sk=morphology.skeletonize(M);sk=prune(sk,int(1.6*Z));sk&=~ndi.binary_erosion(done,iterations=max(1,int(.3*W)))
    thin=[]
    for p in T.join_straight(T.skeleton_paths(sk)):
        q=np.array([(x,y) for y,x in p],float)
        if len(q)<2:continue
        k=2*Z+1
        if len(q)>k+2:
            for i in(0,1):q[Z:-Z,i]=np.convolve(q[:,i],np.ones(k)/k,'valid')
        q=measure.approximate_polygon(q,tol*Z)
        if L(q)>=least*Z:thin.append(q)
    if rounds:return thin,rs
    return [np.asarray(q)/Z for q in thin],[np.asarray(q)/Z for q in out]
def cov(shape,ls,W):
    m=Image.new('L',shape[::-1],0);p=ImageDraw.Draw(m)
    for q in ls:p.line([(x,y) for x,y in q],fill=1,width=max(1,int(round(W))),joint='curve')
    return np.asarray(m)>0
def draw(size,ls,w,Z=4,k=1):
    m=Image.new('L',(int(size[0]*Z),int(size[1]*Z)),255);p=ImageDraw.Draw(m);r=w*Z/2
    for q in ls:
        p.line([(x*Z,y*Z) for x,y in q],fill=25,width=int(round(w*Z)),joint='curve')
        for x,y in(q[0],q[-1]):p.ellipse((x*Z-r,y*Z-r,x*Z+r,y*Z+r),fill=25)
    return m.resize((int(size[0]*k),int(size[1]*k)),Image.LANCZOS)
if __name__=='__main__':
    im=Image.open('/root/scans/tufted.jpg').convert('RGB').crop(json.load(open('box.json'))['tufted']);s=.57827
    b=[int(v/s) for v in (415,75,630,400)];im=im.crop(b);Z=4;t=time.time();M,d=mask(im,Z)
    k=2.6;S=Image.new('RGB',(int(im.width*k)*3+20,int(im.height*k)),'white')
    S.paste(im.resize((int(im.width*k),int(im.height*k)),3),(0,0));S.paste(Image.fromarray(np.where(M,25,255).astype(np.uint8)).resize((int(im.width*k),int(im.height*k))),(int(im.width*k)+10,0))
    a,o=paths(M,Z,w=float(sys.argv[1]));print(len(a),len(o),sum(map(L,a)),sum(map(L,o)),time.time()-t)
    S.paste(draw(im.size,a+o,float(sys.argv[1]),4,k),(2*int(im.width*k)+20,0));S.save('/root/scans/ink.png');print(S.size)
