"""Sporer kobberstikkene i O. C. Marsh: «The Dinosaurs of North America» (1896, fri for opphavsrett).

Skannet: https://archive.org/details/dinosaursofnorth00mars. Side 0396 er Triceratops, 0320 er Stegosaurus.
Strekene deles i omriss, detaljer og skygge, og flatene mellom dem finnes, så knoklene kan få lys og fyll.
Bruk: python3 tools/trace_marsh.py side.jpg triceratops core/skeletonPlates/triceratops.js   (trenger numpy, scipy, scikit-image og Pillow)
"""
import sys
import numpy as np,json
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from skimage import measure
import trace_plate as T
# Side i skannet (bildenummer), dreining og utsnitt
P={'triceratops':('0396',90,(560,670,3230,1790)),'stegosaurus':('0320',90,(440,340,3380,2160))}
S=2
t=lambda q:[(x*1.335,y*1.335) for x,y in q]; g=lambda q:[(x*1.5,y*1.5) for x,y in q]
box=lambda a,b,c,d:[(a,b),(c,b),(c,d),(a,d)]
GROUND={'triceratops':[t(q) for q in([(645,812),(665,790),(765,780),(765,815)],[(806,775),(830,742),(940,735),(940,775)],[(1248,755),(1282,732),(1360,732),(1360,755)],[(1465,808),(1492,785),(1640,780),(1640,812)])],
'stegosaurus':[g(q) for q in([(352,1152),(362,1126),(400,1126),(400,1152)],[(520,1175),(512,1160),(560,1140),(680,1140),(680,1175)],[(925,1213),(935,1185),(965,1140),(1090,1150),(1090,1213)],[(1118,1155),(1144,1120),(1290,1120),(1290,1160)])]}
PARTS={'triceratops':{'skull':t([(0,120),(540,140),(578,200),(574,330),(545,345),(480,445),(380,470),(360,500),(200,540),(0,540)]),
'fore':t([(800,165),(815,215),(770,270),(715,385),(860,540),(880,800),(540,830),(590,520),(590,400),(620,340),(730,190)]),
'hind':t([(1200,85),(1420,95),(1625,290),(1610,320),(1480,275),(1470,460),(1420,480),(1530,650),(1640,830),(1360,830),(1160,760),(1200,420),(1320,240),(1170,290),(1170,200),(1325,190),(1300,115),(1210,112)]),
'tail':t([(1505,308),(1650,318),(1700,600),(1990,740),(1990,790),(1700,780),(1500,380)])},
'stegosaurus':{'skull':g([(0,970),(235,950),(235,915),(195,850),(100,870),(0,930)]),
'fore':g([(386,667),(441,667),(432,830),(570,960),(570,1190),(470,1190),(290,1160),(290,1100),(370,1000),(338,890),(340,790),(386,778)]),
'hind':g([(750,480),(960,440),(1160,520),(1160,590),(1085,580),(1145,740),(1060,740),(1110,900),(1160,1180),(840,1213),(890,870),(980,630),(840,610),(840,555),(980,550),(750,550)]),
'tail':g([(1085,450),(1110,365),(1190,385),(1230,420),(1330,480),(1394,560),(1396,690),(1430,780),(1490,890),(1565,992),(1760,910),(1945,1080),(1870,1165),(1700,1160),(1400,940),(1250,740),(1120,680),(1110,570),(1160,520)])}}
# Der omrisset til en plate er brutt i originalen, lukkes flaten her. Strekene brukes bare til å finne flaten.
CLOSE={'triceratops':[],'stegosaurus':[g(q) for q in([(262,375),(285,345),(300,325),(325,318),(345,330),(365,360),(378,390)],[(1565,578),(1610,630),(1625,660),(1650,685),(1678,722),(1640,755),(1620,772)])]}
def L(q):return np.hypot(*np.diff(q,axis=0).T).sum()
def run(k,low=62,high=95,size=61):
    f,rot,bx=P[k];im=Image.open(sys.argv[1]).convert('RGB').rotate(rot,expand=True).crop(bx);w,h=im.size
    big=im.resize((w*S,h*S),Image.LANCZOS)
    ink,blob=T.ink_mask(big,False,low,high,size,None,speck=60,thick=25)
    no=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(no)
    for q in GROUND[k]:d.polygon([(x*S,y*S) for x,y in q],fill=1)
    no=np.array(no)>0;ink&=~no;blob&=~no
    # Flekker i papiret: blekk som ligger alene og langt fra resten
    lab,n=ndi.label(ndi.binary_dilation(ink|blob,iterations=22));sz=ndi.sum(ink,lab,range(1,n+1));keep=np.isin(lab,1+np.where(sz>2500)[0]);ink&=keep;blob&=keep
    wid=ndi.gaussian_filter(ndi.distance_transform_edt(ink|blob),0)*2
    main,inner,shade=[],[],[]
    I=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(I)
    for q in CLOSE[k]:d.line([(x*S,y*S) for x,y in q],fill=1,width=6)
    wall=ink|blob|(np.array(I)>0)
    # Det ytre papiret. Små åpninger i omrisset lukkes først, så papiret ikke renner inn i knoklene.
    def outer(r):
        free=np.pad(ndi.distance_transform_edt(~wall)>r,1,constant_values=True);l,_=ndi.label(free);o=(l==l[0,0])[1:-1,1:-1]
        return ndi.distance_transform_edt(~o)
    od=outer(11)
    segs=[]
    for p in T.join_straight(T.skeleton_paths(ink)):
        q=np.array([(x,y) for y,x in p],float)
        if len(q)<2 or L(q)<3:continue
        iw=np.median(wid[q[:,1].astype(int).clip(0,h*S-1),q[:,0].astype(int).clip(0,w*S-1)])
        if len(q)>9:
            for i in(0,1):q[3:-3,i]=np.convolve(q[:,i],np.ones(7)/7,'valid')
        segs.append((q,iw,np.mean(od[q[:,1].astype(int).clip(0,h*S-1),q[:,0].astype(int).clip(0,w*S-1)]<22)))
    from scipy.spatial import cKDTree
    # Fylte flekker tegnes som omriss, og strekene som går inn i dem, møter omrisset
    rim=[measure.approximate_polygon(c[:,::-1],1) for c in measure.find_contours(ndi.gaussian_filter(blob.astype(float),1.5),.5) if len(c)>40]
    n0=len(segs);met,_=T.meet([measure.approximate_polygon(q,1).astype(float) for q,*_ in segs]+rim,T.ink_hat(big,False,size),low,snap=6,gap=32,cone=.5,proof=.5)
    # Hvor mange løse ender hver strek har
    dense=lambda q:np.vstack([np.linspace(u,v,max(2,int(np.hypot(*(v-u))/2))) for u,v in zip(q,q[1:])])
    pts=[dense(q) for q in met];own=np.concatenate([np.full(len(q),i) for i,q in enumerate(pts)]);tree=cKDTree(np.vstack(pts))
    loose=np.zeros(len(met),int)
    for i,q in enumerate(met):
        for e in(q[0],q[-1]):
            at={own[j] for j in tree.query_ball_point(e,3)}-{i};loose[i]+=not at
    twig=[]
    mid=np.array([q[len(q)//2] for q,*_ in segs]);di=np.array([(q[-1]-q[0])/max(1,np.hypot(*(q[-1]-q[0]))) for q,*_ in segs]);le=np.array([L(q) for q,*_ in segs]);ch=np.array([np.hypot(*(q[-1]-q[0])) for q,*_ in segs])
    tr=cKDTree(mid)
    for i,(q,iw,edge) in enumerate(segs):
        near=[j for j in tr.query_ball_point(mid[i],42) if j!=i and abs(di[i]@di[j])>.93 and abs((mid[j]-mid[i])@np.array([-di[i][1],di[i][0]]))>5 and 12<=le[j]<200]
        r=met[i]
        if le[i]<12 and loose[i]:continue
        if edge>.6:main.append(r)
        elif 12<=le[i]<170 and ch[i]>.9*le[i] and len(near)>=2 and iw<11:shade.append(r)
        elif iw>=7.5 or le[i]>260:main.append(r)
        elif le[i]<90 and loose[i]:twig.append(r)
        else:inner.append(r)
    inner+=met[n0:]
    # Flatene mellom strekene: hver knokkel, eller del av en knokkel, som strekene lukker inne
    free=(ndi.distance_transform_edt(~wall)>3)&(od>16);lab,n=ndi.label(free);out=0
    cells=[]
    for i,sl in enumerate(ndi.find_objects(lab),1):
        if i==out:continue
        m=np.pad(lab[sl]==i,8)
        if m.sum()<1500:continue
        m=ndi.binary_dilation(m,iterations=5)
        c=max(measure.find_contours(m.astype(float),.5),key=len);c=measure.approximate_polygon(c[:,::-1]+[sl[1].start-8,sl[0].start-8],2)
        if len(c)>3:cells.append(c)
    D=dict(main=main,inner=inner,twigs=twig,shade=shade,cells=cells)
    fl=lambda q:np.round(q).astype(int).flatten().tolist()
    js=[f'// core/skeletonPlates/{k}.js',{'triceratops':'// Triceratops prorsus, plansje LXXI','stegosaurus':'// Stegosaurus ungulatus, plansje LII'}[k]+' i O. C. Marsh: «The Dinosaurs of North America» (1896, fri for opphavsrett).','// Laget av tools/trace_marsh.py. Mål i halve bildepunkter i skannet. Hver linje er [x, y, x, y, …].','','export default {',f'  w: {w*S},',f'  h: {h*S},','  parts: '+json.dumps({a:fl(np.array(b)*S) for a,b in PARTS[k].items()},separators=(',',':'))+',']
    for key,v in D.items():
        v.sort(key=lambda q:-L(q));v[:]=[q for q in v if L(np.round(q))>0];js.append(f'  {key}: '+json.dumps([fl(q) for q in v],separators=(',',':'))+',')
    open(sys.argv[3],'w').write('\n'.join(js)+'\n};\n')
    print(k,{a:len(b) for a,b in D.items()})
run(sys.argv[2])
