"""Sporer skjeletter fra litografier med toner: gaupe (Blainville 1839) og storfugl (Eyton 1867), begge fri for opphavsrett.

Omrisset er kanten mellom knokkel og papir, linjene inni er der tonen skifter brått, og skyggen er skrå streker som står
tettere jo mørkere plansjen er. Skannene: https://archive.org/details/osteographieoude02blai_0 (side 0160) og
https://archive.org/details/OsteologiaaviumIIEyto (side 0091).
Bruk: python3 tools/trace_litho.py side.jpg lynx core/skeletonPlates/lynx.js   (trenger numpy, scipy, scikit-image og Pillow)
"""
import sys,json
import numpy as np;from PIL import Image,ImageDraw;import trace_plate as T
from scipy import ndimage as ndi
from skimage import measure,morphology,filters,feature,color
def bones(im,lo=3.2,hi=8,bg=121,close=4,hole=60,edge=1.7,canny=(9,22),skip=(),only=None,size=900):
    g=np.asarray(im.convert('L')).astype(np.float32);h,w=g.shape
    # Papiret: lyseste nivå i et stort nabolag, uten knoklene
    s=ndi.zoom(g,1/8,order=1);p=ndi.gaussian_filter(ndi.percentile_filter(s,85,size=bg//2),12);p=ndi.zoom(p,(h/p.shape[0],w/p.shape[1]),order=1)[:h,:w]
    p=np.pad(p,((0,h-p.shape[0]),(0,w-p.shape[1])),mode='edge');d=p-g;f=ndi.gaussian_filter(d,2.2)
    I=Image.new('L',(w,h),0);D_=ImageDraw.Draw(I)
    for q in skip:D_.polygon([tuple(v) for v in q],fill=1)
    if only: # Under en høyde, der bakken er skyggelagt, gjelder bare det som ligger innenfor føttene
        F=Image.new('L',(w,h),0);D_=ImageDraw.Draw(F)
        for q in only[1]:D_.polygon([tuple(v) for v in q],fill=1)
        f=np.where((np.arange(h)[:,None]>only[0])&(np.array(F)==0),-9,f)
    f=np.where(np.array(I)>0,-9,f);m=filters.apply_hysteresis_threshold(f,lo,hi)
    m=ndi.binary_closing(np.pad(m,20),morphology.disk(close))[20:-20,20:-20]
    m=morphology.remove_small_objects(m,size);m=morphology.remove_small_holes(m,1500);m=ndi.binary_opening(m,morphology.disk(2));m=morphology.remove_small_objects(m,size)
    rings=[measure.approximate_polygon(c[:,::-1],.8) for c in measure.find_contours(np.pad(ndi.gaussian_filter(m.astype(float),1.8),1),.5) if len(c)>60];rings=[r-1 for r in rings]
    # Kanter inne i knoklene: der tonen skifter brått
    inn=ndi.binary_erosion(m,iterations=6)
    e=feature.canny(ndi.gaussian_filter(d,1.2),sigma=4.2,low_threshold=canny[0],high_threshold=canny[1])&inn
    e=morphology.remove_small_objects(ndi.binary_dilation(e),150)
    lines=[]
    for q in T.join_straight(T.skeleton_paths(morphology.skeletonize(e))):
        q=np.array([(x,y) for y,x in q],float)
        if len(q)<22:continue
        for i in(0,1):q[4:-4,i]=np.convolve(q[:,i],np.ones(9)/9,'valid')
        lines.append(measure.approximate_polygon(q,.9))
    met,_=T.meet(lines+[r.astype(float) for r in rings],np.full(g.shape,99.),1,snap=5,gap=16,cone=.6)
    return m,d,rings,met[:len(lines)]
def hatch(d,m,levels=((34,45,13),(62,45,13),(92,-45,13))):
    """Skrå streker der plansjen er mørk: tettere jo mørkere."""
    f=ndi.gaussian_filter(d,3.5);h,w=d.shape;out=[]
    for k,(lev,deg,gap) in enumerate(levels):
        ok=(f>lev)&ndi.binary_erosion(m,iterations=3);a=np.radians(deg);u=np.array([np.cos(a),-np.sin(a)]);n=np.array([np.sin(a),np.cos(a)])
        R=int(np.hypot(w,h));off=gap/2 if k==1 else 0
        for c in np.arange(-R+off,R,gap):
            t=np.arange(-R,R,1.5);p=n*c+u*t[:,None];g=(p[:,0]>=0)&(p[:,1]>=0)&(p[:,0]<w)&(p[:,1]<h);p=p[g]
            if len(p)<5:continue
            v=np.r_[False,ok[p[:,1].astype(int),p[:,0].astype(int)],False];i=np.flatnonzero(np.diff(v.astype(int)))
            for x,y in zip(i[::2],i[1::2]):
                if (y-x)*1.5>=9:out.append(p[[x,y-1]])
    return out

L=lambda k,q:[(x*k,y*k) for x,y in q]
FEET=[[(x+700,y+2500) for x,y in q] for q in(
 [(300,180),(345,180),(400,250),(455,325),(530,294),(568,293),(565,308),(500,345),(640,354),(760,360),(880,362),(918,400),(910,410),(850,392),(640,392),(520,375),(560,392),(665,425),(700,445),(712,480),(650,462),(540,420),(470,392),(390,385),(370,368),(290,378),(235,376),(235,355),(370,338),(382,300)],
 [(70,200),(180,200),(250,370),(325,520),(420,562),(480,545),(560,512),(620,512),(635,538),(575,540),(500,570),(430,578),(560,582),(690,598),(800,605),(860,608),(890,646),(800,645),(700,630),(570,628),(420,610),(440,635),(560,680),(610,684),(645,735),(575,715),(480,692),(410,660),(350,612),(330,628),(305,610),(300,560),(290,582),(250,585),(180,612),(130,620),(85,632),(82,610),(130,580),(180,580),(255,545),(262,515),(280,508),(180,380)])]
PLATES={
'lynx':dict(head='Gaupe (Felis lynx, i dag Lynx lynx), plansje III i slekten Felis i H. M. Ducrotay de Blainville: «Ostéographie» (1839, fri for opphavsrett).',turn=-90,box=(700,350,5200,3300),
 opts=dict(skip=[L(4.5,q) for q in([(570,0),(740,0),(740,129),(650,129),(650,95),(570,60)],[(415,335),(445,335),(445,372),(415,372)])]),
 parts={a:L(4.5,q) for a,q in dict(skull=[(832,100),(965,100),(965,245),(880,245),(842,165),(832,150)],
  fore=[(605,150),(640,130),(700,140),(712,200),(712,280),(660,380),(725,540),(840,565),(840,612),(760,610),(690,560),(620,390),(620,370),(665,280),(600,350),(585,520),(650,585),(645,640),(590,635),(535,530),(555,312),(590,320),(675,265),(685,235),(640,190)],
  hind=[(105,140),(200,142),(250,110),(262,150),(200,180),(310,280),(345,285),(340,325),(322,350),(300,520),(470,600),(470,640),(380,622),(245,545),(245,515),(283,515),(285,350),(270,385),(240,385),(90,490),(110,575),(180,580),(180,618),(90,610),(40,450),(75,440),(230,340),(165,200),(105,190)],
  tail=[(20,130),(196,122),(196,141),(110,150),(40,208),(20,208)]).items()}),
'capercaillie':dict(head='Storfugl (Tetrao urogallus), tegnet av J. Erxleben, i T. C. Eyton: «Osteologia avium» (1867, fri for opphavsrett).',turn=0,box=(60,450,2800,3730),
 opts=dict(lo=11,hi=30,close=3,size=4000,canny=(12,28),only=(2750,FEET),skip=[L(2.74,q) for q in([(592,1062),(1000,1062),(1000,1197),(495,1197),(500,1160),(590,1152)],[(0,1147),(375,1147),(410,1167),(465,1192),(465,1197),(0,1197)])]),
 parts={a:L(2.74,q) for a,q in dict(skull=[(663,15),(960,15),(960,165),(700,160),(663,112)]).items()})}
def run(f,k,out):
    P=PLATES[k];im=Image.open(f).convert('RGB').rotate(P['turn'],expand=True).crop(P['box']);w,h=im.size
    m,d,rings,inner=bones(im,**P['opts']);shade=hatch(d,m);size=lambda q:-np.hypot(*np.diff(np.asarray(q,float),axis=0).T).sum()
    def ring(q):
        q=np.round(np.asarray(q,float)).astype(int);q=q[np.r_[True,np.any(np.diff(q,axis=0)!=0,axis=1)]].tolist()
        return q if q[0]==q[-1] else q+[q[0]]
    def contours(z):return [ring(measure.approximate_polygon(c[:,::-1]-1,1)) for c in measure.find_contours(np.pad(ndi.gaussian_filter(z.astype(float),1.8),1),.5) if len(c)>90]
    used=np.zeros(m.shape,bool);cut={}
    for a,q in P['parts'].items():
        I=Image.new('L',(w,h),0);ImageDraw.Draw(I).polygon([tuple(v) for v in q],fill=1);z=np.array(I)>0;used|=z;cut[a]=contours(m&z)
    if len(P['parts'])>1:cut['chest']=contours(morphology.remove_small_objects(m&~used,9000))
    fl=lambda q:[int(v) for p in np.round(q) for v in p]
    lists=lambda v:json.dumps([fl(q) for q in sorted(v,key=size)],separators=(',',':'))
    js=[f'// core/skeletonPlates/{k}.js','// '+P['head'],'// Laget av tools/trace_litho.py. Mål i bildepunkter i skannet. Hver linje er [x, y, x, y, …].','','export default {',f'  w: {w},',f'  h: {h},',
        '  parts: '+json.dumps({a:fl(q) for a,q in P['parts'].items()},separators=(',',':'))+',','  cut: {'+','.join(f'{a}:{lists(v)}' for a,v in cut.items())+'},',
        '  bones: '+lists([ring(q) for q in rings])+',','  inner: '+lists(inner)+',','  shade: '+lists(shade)+',','};']
    open(out,'w').write('\n'.join(js)+'\n');print(k,len(rings),len(inner),len(shade))
if __name__=='__main__':run(*sys.argv[1:4])
