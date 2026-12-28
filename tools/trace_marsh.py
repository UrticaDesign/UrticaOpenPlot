"""Sporer kobberstikk og pennetegninger av skjeletter, alle fri for opphavsrett.

O. C. Marsh: «The Dinosaurs of North America» (1896), https://archive.org/details/dinosaursofnorth00mars,
H. F. Osborn: «Skeletal adaptations of Ornitholestes, Struthiomimus, Tyrannosaurus» (1917),
https://archive.org/details/bulletin-american-museum-natural-history-35-733-771. og
R. Owen: «On the Anatomy of Vertebrates» (1866), https://archive.org/details/onanatomyofverte01owen. Sidene i skannet står i PLATES.
Strekene deles i omriss, detaljer og skygge, og flatene mellom dem finnes, så knoklene kan få lys og fyll.
Det ytre omrisset lagres også som hele, lukkede ringer («whole») til valget med sammenhengende linjer.
Bruk: python3 tools/trace_marsh.py side.jpg triceratops core/skeletonPlates/triceratops.js   (trenger numpy, scipy, scikit-image og Pillow)
"""
import sys
import numpy as np,json
from PIL import Image,ImageDraw
from scipy import ndimage as ndi
from skimage import measure,morphology
import trace_plate as T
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
MARSH='O. C. Marsh: «The Dinosaurs of North America» (1896, fri for opphavsrett)'
OSBORN='H. F. Osborn: «Skeletal adaptations of Ornitholestes, Struthiomimus, Tyrannosaurus» (1917, fri for opphavsrett)'
OWEN='R. Owen: «On the Anatomy of Vertebrates» (1866, fri for opphavsrett)'
# side: bildenummer i skannet. rot og box: dreining og utsnitt. S: forstørring før sporingen. shaded: om stikket har skyggestreker.
# low og high: hvor mørkt blekket må være. Tegninger uten skygge tåler lave grenser, så også de svakeste strekene blir med.
# size og blur: små verdier skiller tette skyggestreker fra hverandre i de små tresnittene hos Owen.
# at: hvor polygonene under er målt fra
PLATES={
'triceratops':dict(side='0396',rot=90,box=(560,670,3230,1790),head='Triceratops prorsus, plansje LXXI i '+MARSH),
'stegosaurus':dict(side='0320',rot=90,box=(440,340,3380,2160),head='Stegosaurus ungulatus, plansje LII i '+MARSH),
'trex':dict(side='0031',rot=-90,box=(990,500,4760,2790),S=1,speck=400,head='Tyrannosaurus rex, figur 18 i '+OSBORN,
 ground=[box(90,2080,640,2260),box(2080,2100,2230,2280)],
 parts={'skull':[(0,0),(560,60),(612,200),(590,300),(560,330),(520,440),(230,560),(0,560)],
 'fore':[(360,600),(480,640),(540,700),(560,600),(620,600),(640,760),(700,880),(640,940),(620,970),(480,1000),(440,850),(560,830),(380,770)],
 'hind':[(1180,770),(1300,760),(1640,1100),(1640,1220),(1480,1200),(1520,1450),(1600,1520),(1900,1850),(1950,2270),(1550,2270),(1700,1950),(1420,1640),(1390,1600),(1230,1300),(1100,1450),(1120,2270),(600,2290),(600,2180),(880,2100),(940,1650),(880,1480),(740,1300),(740,1230),(1000,1200),(1110,1050),(1250,990),(1180,830)],
 'tail':[(1480,1210),(1640,1220),(1660,1110),(2100,1530),(2800,1960),(3770,2130),(3770,2290),(3300,2230),(2500,2170),(2000,1960),(1600,1520),(1520,1450)]}),
'iguanodon':dict(side='0451',rot=90,low=30,high=52,box=(430,290,3110,2170),at=(0,0),head='Iguanodon bernissartensis, plansje LXXXV i '+MARSH,
 ground=[[(1430,2137),(1465,2131),(1510,2122),(2020,2122),(2020,2165),(1430,2165)],box(1760,2031,2070,2060)],
 parts={'skull':[(430,290),(900,300),(900,420),(840,560),(430,560)],
 'fore':[(890,940),(1010,960),(1010,1070),(1060,1160),(1220,1200),(1220,1290),(1080,1480),(1050,1610),(840,1590),(740,1490),(740,1390),(960,1320),(1000,1230),(900,1080)],
 'hind':[(1560,1060),(1760,1080),(1880,1230),(1840,1240),(1760,1210),(1790,1400),(1840,1640),(1800,1660),(1730,1480),(1850,1830),(1860,2060),(1620,2060),(1700,1900),(1690,1650),(1590,1480),(1560,1500),(1560,2170),(1260,2170),(1400,2000),(1400,1560),(1410,1480),(1560,1220),(1430,1190),(1430,1140)],
 'tail':[(1890,1190),(2010,1180),(2200,1500),(2500,1860),(3110,2010),(3110,2090),(2600,2050),(2200,1800),(1980,1640),(1840,1480),(1850,1260)]}),
'compsognathus':dict(side='0439',rot=90,low=30,high=52,box=(700,350,2950,2020),at=(0,0),head='Compsognathus longipes, plansje LXXXII i '+MARSH,
 ground=[box(1560,1944,1690,1965),box(1545,1968,1700,1988),box(1478,1989,1760,2010),box(1822,1908,1890,1925),box(1795,1927,1950,1945),[(1760,1946),(1945,1946),(1945,1965),(1700,1965),(1700,1955)]],
 parts={'skull':[(700,350),(990,370),(985,480),(700,490)],
 'fore':[(1130,1000),(1200,990),(1310,1170),(1310,1230),(1160,1360),(1000,1330),(1000,1270),(1180,1190),(1190,1150)],
 'hind':[(1540,1190),(1640,1200),(1780,1190),(1830,1270),(1800,1290),(1840,1700),(1870,1860),(1980,1960),(1620,1960),(1750,1900),(1810,1700),(1690,1440),(1690,1260),(1640,1400),(1640,1900),(1560,2010),(1300,2010),(1560,1800),(1590,1430),(1660,1260),(1560,1350),(1530,1340)],
 'tail':[(1820,1240),(1930,1260),(2160,1560),(2500,1860),(2950,1950),(2950,1990),(2500,1960),(2200,1800),(1960,1560),(1830,1370)]}),
'scelidosaurus':dict(side='0443',rot=90,low=30,high=52,box=(470,690,3140,1660),at=(0,0),head='Scelidosaurus harrisonii, plansje LXXXIII i '+MARSH,
 ground=[[(925,1587),(1040,1580),(1040,1605),(925,1605)],[(1115,1571),(1140,1567),(1210,1560),(1210,1585),(1115,1585)],[(1625,1548),(1700,1548),(1700,1580),(1560,1580),(1560,1573),(1590,1568),(1625,1566)],[(1865,1598),(2060,1598),(2060,1650),(1790,1650),(1790,1637),(1838,1630),(1848,1612)]],
 parts={'skull':[(470,960),(690,960),(690,1090),(470,1090)],
 'fore':[(880,1060),(1000,1080),(1060,1240),(1150,1450),(1170,1600),(1030,1600),(1080,1480),(1030,1340),(960,1480),(960,1610),(810,1610),(930,1420),(960,1260),(880,1190)],
 'hind':[(1590,1030),(1820,1030),(1900,1200),(1880,1220),(1820,1130),(1850,1300),(1910,1500),(1910,1660),(1680,1660),(1820,1480),(1740,1260),(1730,1080),(1680,1200),(1660,1450),(1680,1590),(1450,1590),(1580,1480),(1590,1230),(1690,1060),(1580,1080)],
 'tail':[(1880,980),(2010,900),(2080,960),(2230,1230),(2500,1480),(3140,1560),(3140,1620),(2700,1620),(2200,1480),(1970,1260)]}),
'hypsilophodon':dict(side='0447',rot=90,low=30,high=52,box=(620,320,3110,2150),at=(0,0),head='Hypsilophodon foxii, plansje LXXXIV i '+MARSH,
 ground=[[(1535,2003),(1645,2003),(1645,2060),(1478,2060),(1478,2041),(1512,2036),(1535,2015)],[(1830,2078),(2075,2078),(2075,2150),(1770,2150),(1770,2123),(1800,2110),(1830,2098)]],
 parts={'skull':[(620,330),(910,330),(890,480),(860,510),(620,510)],
 'fore':[(980,930),(1080,940),(1080,1020),(1270,1110),(1250,1200),(1130,1410),(1000,1430),(1000,1370),(910,1310),(910,1250),(1170,1130),(1050,1080)],
 'hind':[(1530,1130),(1760,1160),(1890,1430),(1860,1450),(1780,1280),(1770,1420),(1870,1880),(1860,2080),(1980,2140),(1630,2140),(1760,2060),(1820,1900),(1700,1480),(1700,1260),(1600,1430),(1580,2060),(1330,2060),(1500,1980),(1500,1430),(1510,1330),(1680,1190)],
 'tail':[(1880,1230),(1960,1240),(2400,1850),(2650,2000),(3110,2030),(3110,2080),(2500,2070),(2100,1800),(1890,1440)]}),
'cobra':dict(side='0100',rot=0,box=(240,560,1480,3480),low=45,high=80,size=17,blur=1,thick=60,speck=500,pores=70,head='Naja tripudians (i dag Naja naja), figur 46 i '+OWEN,
 ground=[box(608,22,655,64),box(778,8,842,54),box(418,102,468,148),box(812,165,858,204),box(630,568,690,625),box(392,874,452,892),box(452,845,508,894),box(512,1218,560,1240),box(566,1200,630,1254)],
 parts={'skull':[(390,150),(560,40),(940,0),(940,300),(640,290),(480,235),(390,225)]}),
'moonfish':dict(side='0090',rot=0,box=(280,2100,2180,3080),low=45,high=80,size=17,blur=1,thick=60,speck=300,pores=30,head='Argyreiosus setipinnis (i dag Selene setapinnis), figur 38 i '+OWEN,
 ground=[box(598,160,662,208),box(638,748,700,794),box(1270,912,1314,958)],
 parts={'skull':[(1290,0),(1900,0),(1900,980),(1400,980),(1290,600)],'tail':box(0,150,485,760)}),
'draco':dict(side='0104',rot=0,box=(140,460,1320,3530),low=45,high=80,size=17,blur=1,thick=60,speck=500,pores=70,head='Draco volans, figur 50 i '+OWEN,
 parts={'skull':box(470,0,680,300)}),
}
for k,q in PLATES.items():
    q.setdefault('shaded',k in GROUND);q.setdefault('S',2);x0,y0=q['box'][:2] if 'at' in q else(0,0)
    move=lambda r:[(x-x0,y-y0) for x,y in r]
    q['ground']=[move(r) for r in q.get('ground',GROUND.get(k,[]))];q['parts']={a:move(r) for a,r in q.get('parts',PARTS.get(k)).items()}
def L(q):return np.hypot(*np.diff(q,axis=0).T).sum()
def run(k):
    P=PLATES[k];low,high,size=P.get('low',62),P.get('high',95),P.get('size',61);rot,bx,S,shaded=P['rot'],P['box'],P['S'],P['shaded'];im=Image.open(sys.argv[1]).convert('RGB').rotate(rot,expand=True).crop(bx);w,h=im.size
    big=im.resize((w*S,h*S),Image.LANCZOS)
    ink,blob=T.ink_mask(big,False,low,high,size,None,speck=60,thick=P.get('thick',25),blur=P.get('blur',.8))
    # Bittesmå hvite prikker der to streker går i ett, blir blekk. Ellers blir de til perler på strekene
    if P.get('pores'):
        full=ink|blob;ink|=morphology.remove_small_holes(full,P['pores'])&~full
    no=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(no)
    for q in P['ground']:d.polygon([(x*S,y*S) for x,y in q],fill=1)
    no=np.array(no)>0;ink&=~no;blob&=~no
    # Flekker i papiret: blekk som ligger alene og langt fra resten
    lab,n=ndi.label(ndi.binary_dilation(ink|blob,iterations=22));sz=ndi.sum(ink,lab,range(1,n+1));keep=np.isin(lab,1+np.where(sz>P.get('speck',2500))[0]);ink&=keep;blob&=keep
    wid=ndi.gaussian_filter(ndi.distance_transform_edt(ink|blob),0)*2
    main,edges,inner,shade=[],[],[],[]
    I=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(I)
    for q in CLOSE.get(k,[]):d.line([(x*S,y*S) for x,y in q],fill=1,width=6)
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
        if edge>.6:edges.append(r)
        elif shaded and 12<=le[i]<170 and ch[i]>.9*le[i] and len(near)>=2 and iw<11:shade.append(r)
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
    # Det ytre omrisset som hele ringer midt i streken, også der originalen har små brudd
    half=11+np.median(wid[ink])/4
    whole=[measure.approximate_polygon(c[:,::-1]-1,1) for c in measure.find_contours(np.pad(ndi.gaussian_filter(np.minimum(od,60),1),1),half) if len(c)>120]
    D=dict(main=main,edge=edges,whole=whole,inner=inner,twigs=twig,shade=shade,cells=cells)
    fl=lambda q:np.round(q).astype(int).flatten().tolist()
    js=[f'// core/skeletonPlates/{k}.js','// '+P['head']+'.',f'// Laget av tools/trace_marsh.py. Mål i {"hele" if S==1 else "halve"} bildepunkter i skannet. Hver linje er [x, y, x, y, …].','','export default {',f'  w: {w*S},',f'  h: {h*S},','  parts: '+json.dumps({a:fl(np.array(b)*S) for a,b in P['parts'].items()},separators=(',',':'))+',']
    for key,v in D.items():
        v.sort(key=lambda q:-L(q));v[:]=[q for q in v if L(np.round(q))>0];js.append(f'  {key}: '+json.dumps([fl(q) for q in v],separators=(',',':'))+',')
    open(sys.argv[3],'w').write('\n'.join(js)+'\n};\n')
    print(k,{a:len(b) for a,b in D.items()})
if __name__=='__main__':run(sys.argv[2])
