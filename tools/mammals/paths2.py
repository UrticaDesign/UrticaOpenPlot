"""Som ink.paths, men lengre streker: bare flater som er minst to pennebredder brede, får flere runder."""
from ink import *
def paths2(M,Z,w=2.,step=.7,least=2.5,hi=1.0,lo=.62,d=None):
    """Som ink.paths, men bare flater som er minst to pennebredder brede, får flere runder. Ellers én strek på midten."""
    E=ndi.distance_transform_edt(M);W=w*Z;rounds=[]
    fat=morphology.reconstruction(np.where(E>hi*W,E,0),np.where(E>lo*W,E,0))>0 if (E>hi*W).any() else np.zeros_like(M)
    # Flaten føres helt ut til kanten av sverten
    fat=ndi.binary_dilation(fat,iterations=int(lo*W+1))&M
    F=np.where(fat,E,0);G=ndi.gaussian_filter(np.pad(F,1),.35*Z);lev=W*.5;top=F.max();n=0
    while lev<top:
        r=[]
        for c in measure.find_contours(G,lev):
            q=measure.approximate_polygon(c[:,::-1]-1,.16*Z)
            if len(q)>1 and L(q)>1.5*W:r.append(q/Z)
        rounds.append(r);lev+=step*W
    done=cov(M.shape,[q*Z for r in rounds for q in r],W)
    sk=morphology.skeletonize(M);sk=prune(sk,int(1.6*Z));sk&=~ndi.binary_erosion(done,iterations=max(1,int(.3*W)))
    thin=[]
    for p in T.join_straight(bridges(T.skeleton_paths(sk),d,Z) if d is not None else T.skeleton_paths(sk)):
        q=np.array([(x,y) for y,x in p],float)
        if len(q)<2:continue
        k=2*Z+1
        if len(q)>k+2:
            for i in(0,1):q[Z:-Z,i]=np.convolve(q[:,i],np.ones(k)/k,'valid')
        q=measure.approximate_polygon(q,.16*Z)
        if L(q)>=least*Z:thin.append(q/Z)
    return thin,rounds

def bridges(ps,d,Z,far=5.5):
    """Tar bort korte tverrstykker mellom to skyggestreker når skannet er lysere der enn i strekene de går mellom."""
    from collections import Counter
    g=ndi.gaussian_filter(d,.35*Z);top=ndi.maximum_filter(g,size=int(6*Z)|1);n=Counter()
    ps=[[tuple(int(v) for v in q) for q in p] for p in ps]
    near=np.zeros(d.shape,np.uint8)
    for p in ps:
        for q in(p[0],p[-1]):n[q]+=1
    ends=lambda q:sum(n.get((q[0]+i,q[1]+j),0) for i in(-1,0,1) for j in(-1,0,1))
    keep=[]
    for p in ps:
        a=np.array(p);m=len(a)
        if 1<m<far*Z and ends(p[0])>2 and ends(p[-1])>2:
            v=g[a[:,0],a[:,1]];
            if v.min()<.8*top[a[m//2][0],a[m//2][1]]:continue
        keep.append(p)
    return keep
