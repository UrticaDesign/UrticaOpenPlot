import sys,time,pickle,os
from ink import *
from edge import refine
from polys import P
def rings(M,Z,w,step=.68,least=2.):
    """Som ink.paths, men de brede flatene gis lag for lag innover (dark[0] er kanten)."""
    E=ndi.distance_transform_edt(M);W=w*Z;dark=[]
    fat=morphology.reconstruction(np.where(E>.72*W,E,0),np.where(E>.45*W,E,0))>0 if (E>.72*W).any() else np.zeros_like(M)
    F=ndi.gaussian_filter(np.where(fat,E,0),.35*Z);lev=W*.5;top=E.max() if fat.any() else 0
    while lev<top:
        r=[]
        for c in measure.find_contours(np.pad(F,1),lev):
            q=measure.approximate_polygon(c[:,::-1]-1,.16*Z)
            if len(q)>1 and L(q)>1.2*W:r.append(q/Z)
        dark.append(r);lev+=step*W
    done=cov(M.shape,[q*Z for r in dark for q in r],W)
    sk=prune(morphology.skeletonize(M),int(1.6*Z));sk&=~ndi.binary_erosion(done,iterations=max(1,int(.3*W)))
    thin=[]
    for p in T.join_straight(T.skeleton_paths(sk)):
        q=np.array([(x,y) for y,x in p],float)
        if len(q)<2:continue
        k=2*Z+1
        if len(q)>k+2:
            for i in(0,1):q[Z:-Z,i]=np.convolve(q[:,i],np.ones(k)/k,'valid')
        q=measure.approximate_polygon(q,.16*Z)
        if L(q)>=least*Z:thin.append(q/Z)
    thin.sort(key=lambda q:-L(q));return thin,dark
def build(n,Z=4):
    p=P[n];w=p.get('w',1.9);t=time.time();full=Image.open(f"/home/user/scans/b{p['page']}.jpg").convert('RGB')
    E=refine(n);a=np.vstack(E);lo=a.min(0);hi=a.max(0);g=p.get('ground')
    x0,y0,x1,y1=[int(v) for v in(g or (*(lo-6),*(hi+6)))]
    im=full.crop((x0,y0,x1,y1));M,d=mask(im,Z,**{**dict(deep=.06),**p.get('mask',{})})
    pm=Image.new('L',(im.width*Z,im.height*Z),0);dr=ImageDraw.Draw(pm)
    for q in E:dr.polygon([((x-x0+.5)*Z,(y-y0+.5)*Z) for x,y in q],fill=1)
    pm=np.asarray(pm)>0;pm=ndi.binary_dilation(pm,iterations=2)
    for q in p.get('cut',[]):  # hull i motivet, for eksempel mellom buktene på en slange
        m=Image.new('L',(im.width*Z,im.height*Z),0);ImageDraw.Draw(m).polygon([((x-x0+.5)*Z,(y-y0+.5)*Z) for x,y in q],fill=1);pm&=np.asarray(m)==0
    own=M&pm;own=morphology.remove_small_objects(own,max_size=int(2*Z*Z));lines,dark=rings(own,Z,w)
    # Der dyret er lyst helt ut til kanten, er det bare omgivelsene som viser omrisset. Da følger en strek kanten i skannet
    near=ndi.distance_transform_edt(~own);outline=[]
    for q in E:
        c=(np.vstack([q,q[:1]])-(x0,y0)+.5);v=near[(c[:,1]*Z).astype(int).clip(0,own.shape[0]-1),(c[:,0]*Z).astype(int).clip(0,own.shape[1]-1)]>p.get('gap',2.2)*Z
        v=ndi.binary_closing(np.pad(v,12),iterations=5)[12:-12];v=ndi.binary_opening(v,iterations=3);lab,m=ndi.label(v)
        for i in range(1,m+1):
            r=np.nonzero(lab==i)[0];r=c[max(0,r[0]-2):r[-1]+3]
            if len(r)>9:outline.append(measure.approximate_polygon(r,.3))
    R=dict(size=im.size,box=(x0,y0,x1,y1),lines=lines,dark=dark,outline=outline,pen=w)
    if g:
        gl,gd=rings(M&~pm,Z,w);R['ground']=dict(lines=gl,dark=gd)
    al=lines+[q for r in dark for q in r]
    ink=(ndi.gaussian_filter(d,.35*Z)>.35)&pm;c=np.asarray(draw(im.size,al,w+2,Z,1).resize(own.shape[::-1]))<128
    R['miss']=100*(ink&~c).sum()/ink.sum();pickle.dump(R,open(f'm_{n}.pkl','wb'))
    print(n,im.size,'lines',len(lines),'dark',[len(r) for r in dark],'outline',len(outline),'px',int(sum(map(L,al))),'uten strek %.2f%%'%R['miss'],'%.0fs'%(time.time()-t),flush=True)
    pic(n,im,R)
def pic(n,im,R):
    al=R['lines']+[q for r in R['dark'] for q in r]+R['outline'];A=draw(im.size,al,R['pen'],4,1)
    if 'ground' in R:
        G=draw(im.size,al+R['ground']['lines']+[q for r in R['ground']['dark'] for q in r],R['pen'],4,1);ims=[im,G,A]
    else:ims=[im,A]
    S=Image.new('RGB',(sum(i.width+20 for i in ims)-20,im.height),'white');x=0
    for i in ims:S.paste(i,(x,0));x+=i.width+20
    S.save(f'p_{n}.png')
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as e:list(e.map(build,sys.argv[1:]))
