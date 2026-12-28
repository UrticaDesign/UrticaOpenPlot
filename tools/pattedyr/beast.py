"""Sporer hele pattedyr. python3 beast.py id x0,y0,x1,y1 pennebredde [Z]"""
import sys,time,pickle
from paths2 import *
def missed(d,ls,w,Z):
    g=ndi.gaussian_filter(d,.35*Z);c=cov(g.shape,[q*Z for q in ls],(w+1.6)*Z);s=g>.45
    return (s&~c).sum()/s.sum()
def run(k,crop,w=2.,Z=3,name=None,**kw):
    t=time.time();im=Image.open(f'/root/scans/{k}.jpg').convert('RGB').crop(crop);n=name or k
    M,d=mask(im,Z,**kw);a,r=paths2(M,Z,w,d=d);o=[q for x in r for q in x]
    pickle.dump((im.size,a,r),open(f'/root/scans/{n}.pkl','wb'))
    print(n,im.size,'midtlinjer',len(a),'flater',len(o),'lengde px',int(sum(map(L,a))),int(sum(map(L,o))),'uten strek %.2f %%'%(100*missed(d,a+o,w,Z)),'%.0fs'%(time.time()-t),flush=True)
    draw(im.size,a+o,w,3,1).save(f'/root/scans/{n}_d.png');im.save(f'/root/scans/{n}_o.png')
if __name__=='__main__':run(sys.argv[1],tuple(map(int,sys.argv[2].split(','))),float(sys.argv[3]),int(sys.argv[4]) if len(sys.argv)>4 else 3)
