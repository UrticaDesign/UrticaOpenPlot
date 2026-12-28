import sys,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from skimage.graph import route_through_array
from polys import P
from grid import grid
def refine(name,band=9):
    p=P[name];x0,y0=p['o'];k=p['k'];im=np.asarray(Image.open(f"/home/user/scans/b{p['page']}.jpg").convert('L')).astype(np.float32)/255
    g=ndi.gaussian_gradient_magnitude(im,2.2);g/=ndi.maximum_filter(ndi.gaussian_filter(g,2),41)+.02
    out=[]
    for q in p['poly']:
        a=np.array([(x0+x/k,y0+y/k) for x,y in q]);B=p.get('band',band)
        # Hvert punkt flyttes til tydeligste kant like ved
        s=[]
        for x,y in a:
            r=5;i,j=int(round(y)),int(round(x));i=min(max(i,r),im.shape[0]-r-1);j=min(max(j,r),im.shape[1]-r-1);w=g[i-r:i+r+1,j-r:j+r+1];yy,xx=np.mgrid[-r:r+1,-r:r+1];w=w*np.exp(-(yy**2+xx**2)/40);u=np.unravel_index(w.argmax(),w.shape);s.append((i+u[0]-r,j+u[1]-r))
        line=[]
        for u,v in zip(s,s[1:]+s[:1]):
            l0=np.maximum(np.minimum(u,v)-B-2,0);l1=np.maximum(u,v)+B+3;sub=g[l0[0]:l1[0],l0[1]:l1[1]]
            m=Image.new('L',sub.shape[::-1],0);ImageDraw.Draw(m).line([(u[1]-l0[1],u[0]-l0[0]),(v[1]-l0[1],v[0]-l0[0])],fill=1);d=ndi.distance_transform_edt(np.asarray(m)==0)
            c=1/(.06+sub)+.12*d;c[d>B]=1e4
            z,_=route_through_array(c,np.subtract(u,l0),np.subtract(v,l0),fully_connected=True,geometric=True)
            line+=[(b+l0[1],a_+l0[0]) for a_,b in z[:-1]]
        line=np.array(line,float);n=len(line);e=np.vstack([line[-6:],line,line[:6]]);line=np.c_[ndi.gaussian_filter1d(e[:,0],1.5),ndi.gaussian_filter1d(e[:,1],1.5)][6:-6]
        out.append(line)
    return out
if __name__=='__main__':
    for n in sys.argv[1:]:
        q=refine(n);a=np.vstack(q);lo=a.min(0)-40;hi=a.max(0)+40;grid(P[n]['page'],(int(lo[0]),int(lo[1]),int(hi[0]),int(hi[1])),f'e_{n}.png',[np.vstack([x,x[:1]]) for x in q])
