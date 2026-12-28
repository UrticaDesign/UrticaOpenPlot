import sys,pickle,resource
from ink import *
from plates_birds import P
from bird import cover
from pack import pack
B=json.load(open('box.json'))
def penpx(W,H):return float(np.clip(.3/max(min(270/W,190/H),min(190/W,270/H)),1.6,2.6))
def edges(k,s,g,Z):
    """Der bare omgivelsene viser hvor fuglen slutter (hvit buk), leses kanten av der blekket i omgivelsene begynner."""
    out=[]
    for e in P[k].get('edge',[]):
        q=np.array(e,float)/s*Z;l=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];t=np.arange(0,l[-1],2*Z);p=np.c_[np.interp(t,l,q[:,0]),np.interp(t,l,q[:,1])]
        v=ndi.gaussian_filter1d(np.gradient(p,axis=0),6,axis=0);v/=np.hypot(*v.T)[:,None];nn=np.c_[-v[:,1],v[:,0]];reach=np.arange(0,45*Z);D=np.full(len(p),np.nan)
        for i in range(len(p)):
            c=(p[i]+nn[i]*reach[:,None]).astype(int);h=np.nonzero(g[c[:,1].clip(0,g.shape[0]-1),c[:,0].clip(0,g.shape[1]-1)])[0]
            if len(h):D[i]=h[0]
        o=~np.isnan(D)
        if o.sum()<9:continue
        D=np.interp(np.arange(len(p)),np.nonzero(o)[0],D[o]);D=ndi.gaussian_filter1d(ndi.percentile_filter(D,35,size=9),2.5);out.append(measure.approximate_polygon(p+nn*D[:,None],.3*Z)/Z)
    return out
def build(k,Z=3):
    t0=time.time();im=Image.open(f'/root/scans/{k}.jpg').convert('RGB').crop(B[k]);s=min(990/im.width,985/im.height);w=penpx(*im.size)
    M,d=mask(im,Z);pm=Image.new('L',M.shape[::-1],0);dr=ImageDraw.Draw(pm)
    for q in P[k]['poly']:dr.polygon([(x/s*Z,y/s*Z) for x,y in q],fill=1)
    pm=np.asarray(pm)>0;D={}
    for n,m in(('bird',pm),('ground',~pm)):
        a,o=paths(morphology.remove_small_objects(M&m,max_size=int(3*Z*Z)),Z,w=w);D[n]=a;D[n+'Dark']=o
    D['outline']=edges(k,s,M,Z)
    pickle.dump((im.size,w,D),open(f'/root/scans/{k}.pk2','wb'))
    al=D['bird']+D['birdDark']+D['outline'];full=al+D['ground']+D['groundDark'];js=len(json.dumps(pack([q*4 for q in full])))
    ink=ndi.zoom(darkness(im,1),1)>.4;c=cover(im.size,full,w+1.5,1)
    print(k,im.size,'penn %.2f'%w,{a:len(v) for a,v in D.items()},'kB',js//1000,'uten strek %.1f %%'%(100*(ink&~c).sum()/ink.sum()),'%.0f s %.1f GB'%(time.time()-t0,resource.getrusage(resource.RUSAGE_SELF).ru_maxrss/1e6),flush=True)
    h=1300;f=h/im.height;A=[im.resize((int(im.width*f),h),Image.LANCZOS),draw(im.size,full,w,3,f),draw(im.size,al,w,3,f)];S=Image.new('RGB',(sum(a.width for a in A)+20,h));x=0
    for a in A:S.paste(a,(x,0));x+=a.width+10
    S.save(f'/root/scans/{k}_t2.png')
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as e:list(e.map(build,sys.argv[1:] or list(P)))
