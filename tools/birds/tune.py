from ink import *
from concurrent.futures import ProcessPoolExecutor
im=Image.open('/root/scans/tufted.jpg').convert('RGB').crop(json.load(open('box.json'))['tufted']);s=.57827
im=im.crop([int(v/s) for v in (415,75,630,400)]);D=darkness(im,1)
dark=ndi.gaussian_filter(D,6)>.6
def go(a):
    c0,mid,sh,cut,w,ln=a;M,_=mask(im,4,c0=c0,mid=mid,sharp=sh,line=ln,cut=cut);x,o=paths(M,4,w=w)
    R=1-np.asarray(draw(im.size,x+o,w)).astype(float)/255;R/=.9;T_=np.clip(D/.88,0,1)
    b=lambda q:ndi.gaussian_filter(q,5);e=b(R)-b(T_)
    return a,'mørkt %+.3f lyst %+.3f korr mørkt %.3f lyst %.3f'%(e[dark].mean(),e[~dark].mean(),np.corrcoef(R[dark],T_[dark])[0,1],np.corrcoef(R[~dark],T_[~dark])[0,1]),len(x)+len(o)
if __name__=='__main__':
    G=[(.9,.43,.4,.115,1.9,2.),(.9,.43,0.,.115,1.9,2.),(.9,.43,0.,.115,1.9,4.),(.9,.5,0.,.115,1.9,4.),(.9,.46,.2,.14,1.9,3.),(1.5,.46,0.,.115,1.9,3.)]
    with ProcessPoolExecutor(4) as e:
        for r in e.map(go,G):print(*r)
