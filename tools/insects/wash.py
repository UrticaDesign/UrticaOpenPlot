"""Finner trykksverten i et håndkolorert stikk: fargen under strekene regnes som grunn, og bare det som er svart, eller mørkere enn fargen rett ved siden av, er strek."""
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage import morphology
from trace_ink import bars
def up(a,Z):return np.asarray(Image.fromarray(a.astype(np.float32)).resize((a.shape[1]*Z,a.shape[0]*Z),Image.BICUBIC))
def mask(im,Z=4,black=.24,R=4,rel=.5,least=.08,line=2.2,sharp=.5,speck=3,hole=1.5,wide=1.0,long=3.5,soft=.06,peak=.17,far=9,deep=.16,faint=.12):
    a=np.asarray(im.convert('RGB')).astype(np.float32)[...,0]
    paper=np.percentile(a,85);a=a/paper
    e=bars(1-a,wide,long)[0];n=bars(a-1,wide,long)[0]
    g=up(a,Z);g=ndi.gaussian_filter(g,.3*Z);f=g-sharp*(ndi.gaussian_filter(g,1.3*Z)-g)-line*(up(e,Z)-up(n,Z))
    s=int(2*R*Z)+1
    hi=ndi.gaussian_filter(ndi.maximum_filter(f,size=s),Z);lo=ndi.gaussian_filter(ndi.minimum_filter(f,size=s),Z)
    C=hi-lo
    # strek: tydelig mørkere enn fargen ved siden av. svart: helsvarte bånd, også uten lyst rundt seg
    M=(hi-f)>np.maximum(least,(1-rel)*C)
    tone=ndi.gaussian_filter(g,.8*Z)
    M&=(hi-g)>least*.6
    B=(g<black)&~((f-lo>.62*C)&(C>soft*2.5))
    M|=B
    bg=up(ndi.median_filter(a,size=21),Z);t5=ndi.gaussian_filter(g,.4*Z);ref=up(ndi.maximum_filter(ndi.gaussian_filter(a,.8),size=9),Z);M&=~((bg>.45)&(ref-t5<faint))
    M=morphology.remove_small_objects(M,max_size=int(speck*Z*Z),connectivity=1);M=morphology.remove_small_holes(M,max_size=int(hole*Z*Z))
    # Korn i papir og fargelegging er svakt overalt, en strek er tydelig et sted. Løse flekker langt fra dyret hører ikke med
    lab,m=ndi.label(M,np.ones((3,3)));i=np.arange(1,m+1);top=ndi.maximum(hi-tone,lab,i);area=ndi.sum(M,lab,i)
    small=area<400*Z*Z
    # På lyst papir og jevn vingefarge måles fleken mot grunnen rundt, ellers kommer korn og kanteffekter fra skannet med
    light=ndi.mean(bg,lab,i);dip=ndi.maximum(bg-t5,lab,i)
    M&=~np.r_[False,((top<peak)|((light>.5)&(dip<deep)))&small][lab]
    big=morphology.remove_small_objects(M,max_size=int(400*Z*Z),connectivity=2);near=ndi.distance_transform_edt(~big)<far*Z
    lab,m=ndi.label(M,np.ones((3,3)));i=np.arange(1,m+1);M&=~np.r_[False,ndi.maximum(near,lab,i)==0][lab]
    return ndi.gaussian_filter(M.astype(float),.28*Z)>.5,g

def tidy(M,Z,far=9,main=400,speck=0,whole=False):
    """Tar bort korn i papiret som ligger langt fra dyret."""
    big=morphology.remove_small_objects(M,max_size=int(main*Z*Z),connectivity=2);near=ndi.distance_transform_edt(~big)<far*Z
    if whole:
        # Inni dyret hører også løse prikker med
        body=ndi.binary_opening(ndi.binary_fill_holes(ndi.binary_dilation(M[::Z,::Z],iterations=7)),iterations=14)
        near|=body.repeat(Z,0).repeat(Z,1)[:M.shape[0],:M.shape[1]]
    lab,m=ndi.label(M,np.ones((3,3)));i=np.arange(1,m+1)
    return M&~np.r_[False,(ndi.maximum(near,lab,i)==0)|(ndi.sum(M,lab,i)<speck*Z*Z)][lab]
