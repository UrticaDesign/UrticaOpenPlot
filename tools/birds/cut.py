"""Finner fuglens kant i et smalt bånd rundt håndomrisset, ut fra tone og strekretning."""
from ink import *
import cv2
from plates_birds import P
B=json.load(open('box.json'))
def cutout(k,band=11,out=None,show=None):
    im=Image.open(f'/root/scans/{k}.jpg').convert('RGB').crop(B[k]);s=min(990/im.width,985/im.height);d=darkness(im,1).astype(np.float32);u=1/s
    G=lambda a,x:cv2.GaussianBlur(a.astype(np.float32),(0,0),x)
    gx,gy=cv2.Sobel(G(d,.8),cv2.CV_32F,1,0),cv2.Sobel(G(d,.8),cv2.CV_32F,0,1);n=G(gx*gx+gy*gy,3.2)+1e-3;a,b=G(gx*gx-gy*gy,3.2)/n,G(2*gx*gy,3.2)/n
    F=np.dstack([np.clip(G(d,2.2)*270,0,255),np.clip(127+a*70,0,255),np.clip(127+b*70,0,255)]).astype(np.uint8)
    pm=Image.new('L',im.size,0);dr=ImageDraw.Draw(pm)
    for q in P[k]['poly']:dr.polygon([(x/s,y/s) for x,y in q],fill=1)
    pm=np.asarray(pm)>0;i,o=ndi.distance_transform_edt(pm),ndi.distance_transform_edt(~pm);core=i>band*u
    m=np.where(pm,cv2.GC_PR_FGD,cv2.GC_PR_BGD).astype(np.uint8);m[o>4*u]=cv2.GC_BGD;m[core]=cv2.GC_FGD
    # Tynne bein og tær har ingen kjerne og holdes som tegnet for hånd
    leg=pm&~ndi.binary_dilation(ndi.binary_opening(pm[::3,::3],morphology.disk(max(2,int(band*u/3)))),iterations=2).repeat(3,0).repeat(3,1)[:pm.shape[0],:pm.shape[1]];m[leg]=cv2.GC_FGD
    # Lokalt: ett snitt i hver rute, så fuglens og omgivelsenes tone sammenlignes der de møtes
    r=np.zeros(pm.shape,np.float32);c=np.zeros(pm.shape,np.float32);T_=int(190*u);H,W=pm.shape
    for y in range(0,H,T_//2):
        for x in range(0,W,T_//2):
            q=np.s_[y:y+T_,x:x+T_];mm=m[q].copy();t=mm.copy()
            if min(mm.shape)<20 or not((mm==2)|(mm==3)).any() or (mm==1).sum()<200 or (mm==0).sum()<200:v=pm[q].astype(np.float32)
            else:
                far=mm.copy();cv2.grabCut(F[q].copy(),far,None,np.zeros((1,65)),np.zeros((1,65)),3,cv2.GC_INIT_WITH_MASK);v=((far==1)|(far==3)).astype(np.float32)
            h=np.outer(np.hanning(v.shape[0]+2)[1:-1],np.hanning(v.shape[1]+2)[1:-1])+1e-3;r[q]+=v*h;c[q]+=h
    e=G(r/c,1.5*u)>.5;e|=leg;e&=o<4*u
    lab,z=ndi.label(e);sz=np.bincount(lab.ravel());sz[0]=0;e=np.isin(lab,np.nonzero(sz>400)[0]);e=ndi.binary_fill_holes(e)&(o<4*u)&(pm|e)
    return im,pm,e
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1:]
    with ProcessPoolExecutor(4) as x:R=list(x.map(cutout,ks))
    S=Image.new('RGB',(2100,1400),'white')
    for j,(im,pm,e) in enumerate(R):
        a=np.asarray(im).copy();a[~e]=(a[~e]*.35+np.array([255,120,120])*.65).astype(np.uint8);t=Image.fromarray(a);t.thumbnail((690,690));S.paste(t,(j%3*700,j//3*700))
    S.save('/root/scans/cut.png')
