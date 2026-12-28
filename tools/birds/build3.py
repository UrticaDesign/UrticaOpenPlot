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
        D=np.interp(np.arange(len(p)),np.nonzero(o)[0],D[o]);D=ndi.gaussian_filter1d(ndi.percentile_filter(D,35,size=25),7);out.append(measure.approximate_polygon(p+nn*D[:,None],.3*Z)/Z)
    return out
FLOOR=dict(sparrow=.2,chaffinch=.2,bullfinch=.2,starling=.17,swallow=.2,woodpecker=.2,crow=.2,magpie=.2,raven=.24,woodpigeon=.16,stockdove=.16,lapwing=.15)
def part(m,g,Z,w,near_=True):
    a,rs=paths(morphology.remove_small_objects(m,max_size=int(3*Z*Z)),Z,w=w,tol=.24,rounds=True)
    a=[np.asarray(q,float) for q in a]
    if not a:return dict(lines=[],groups=[],joins=[],near=[],dark=rs)
    a.sort(key=L,reverse=True);a,gr,j,n=T.meet(a,g*100,24,snap=1.2*Z,gap=4*Z,cone=.8,proof=.85,far=5*Z)
    # Løse korn i papiret er ikke streker
    tot=np.bincount(gr,[L(q) for q in a],minlength=len(a)+1);dk=[q for r in rs for q in r];near=cov(m.shape,dk,w*Z*2)
    ok=[tot[gr[i]]>=3.2*Z or near[int(q[0][1]),int(q[0][0])] for i,q in enumerate(a)];new=np.cumsum(ok)-1;ids={}
    return dict(lines=[q for q,o in zip(a,ok) if o],groups=[ids.setdefault(x,len(ids)) for x,o in zip(gr,ok) if o],
        joins=[(*[int(round(v)) for v in t[:4]],int(new[t[4]]),int(new[t[5]])) for t in j if ok[t[4]] and ok[t[5]]],
        near=[(*[int(round(v)) for v in t[:4]],int(new[t[4]]),int(new[t[5]]),int(round(t[6]))) for t in (n if near_ else []) if ok[t[4]] and ok[t[5]]],dark=rs)
def build(k,Z=3):
    from cut import cutout
    t0=time.time();im,_,e=cutout(k);s=min(990/im.width,985/im.height);w=penpx(*im.size)
    M,d=mask(im,Z,floor=FLOOR.get(k,.12));g=ndi.gaussian_filter(d,.35*Z);pm=np.asarray(Image.fromarray((e*255).astype(np.uint8)).resize(M.shape[::-1],Image.BICUBIC))>127
    # Omgivelsenes streker som bare streifer kanten, hører ikke til fuglen
    bm=M&pm;lab,n=ndi.label(bm);inner=ndi.binary_erosion(pm,iterations=int(3*Z));keep=np.bincount(lab[inner],minlength=n+1)>0;size=np.bincount(lab.ravel(),minlength=n+1)
    slim=np.bincount(lab[~pm|(ndi.binary_dilation(M&~pm,iterations=2)&bm)],minlength=n+1)>0;bad=slim&~keep&(size<60*Z*Z);bad[0]=False;bm&=~bad[lab]
    D=dict(w=im.width*Z,h=im.height*Z,penPx=round(w*Z,2),outline=edges(k,s,M&~bm,Z),bird=part(bm,g,Z,w),ground=part(M&~bm,g,Z,w,False))
    D['outline']=[q*Z for q in D['outline']];pickle.dump((im.size,Z,D),open(f'/root/scans/{k}.pk3','wb'))
    fl=lambda p:[np.asarray(q)/Z for q in p['lines']+[q for r in p['dark'] for q in r]];al=fl(D['bird'])+[q/Z for q in D['outline']];full=al+fl(D['ground'])
    js=sum(len(pack(x)) for p in(D['bird'],D['ground']) for x in[p['lines']]+p['dark']);jn=sum(len(D[p][x]) for p in('bird','ground') for x in('joins','near'))
    ink=darkness(im,1)>.4;c=cover(im.size,full,w+1.5,1)
    print(k,'penn %.2f'%w,[len(D[p]['lines']) for p in('bird','ground')],[len(r) for r in D['bird']['dark']],'ender',jn,'kB',js//1000,'uten strek %.1f %%'%(100*(ink&~c).sum()/ink.sum()),'%.0f s'%(time.time()-t0),flush=True)
    h=1300;f=h/im.height;A=[im.resize((int(im.width*f),h),Image.LANCZOS),draw(im.size,full,w,3,f),draw(im.size,al,w,3,f)];S=Image.new('RGB',(sum(a.width for a in A)+20,h));x=0
    for a in A:S.paste(a,(x,0));x+=a.width+10
    S.save(f'/root/scans/{k}_t3.png')
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as e:list(e.map(build,sys.argv[1:] or list(P)))
