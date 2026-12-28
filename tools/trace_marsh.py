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
from trace_ink import centre_lines
from pack import pack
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
CAT='J. Reighard og H. S. Jennings: «Anatomy of the Cat» (1901, tegnet av Louise Burridge Jennings, fri for opphavsrett)'
JAMMES='L. Jammes: «Zoologie pratique» (1904, tegnet av Jammes selv, fri for opphavsrett)'
BUCKLAND='W. Buckland: «Geology and Mineralogy» (1836, fri for opphavsrett)'
ROGET='P. M. Roget: «Animal and Vegetable Physiology», bind 1 (1834, fri for opphavsrett)'
JONES='T. R. Jones: «The Animal Creation» (1865, fri for opphavsrett)'
OWEN='R. Owen: «On the Anatomy of Vertebrates» (1866, fri for opphavsrett)'
# side: bildenummer i skannet. rot og box: dreining og utsnitt. S: forstørring før sporingen. shaded: om stikket har skyggestreker.
# low og high: hvor mørkt blekket må være. Tegninger uten skygge tåler lave grenser, så også de svakeste strekene blir med.
# size og blur: små verdier skiller tette skyggestreker fra hverandre i de små tresnittene hos Owen.
# text: bokstaver som males over med papirfarge før sporingen. mend: streken som lå under bokstaven, tegnet inn igjen.
# keep: områdene rundt dyret. Navn og hjelpestreker utenfor dem blir ikke med
# at: hvor polygonene under er målt fra
PLATES={
'triceratops':dict(side='0396',rot=90,box=(560,670,3230,1790),head='Triceratops prorsus, plansje LXXI i '+MARSH),
'stegosaurus':dict(side='0320',rot=90,box=(440,340,3380,2160),head='Stegosaurus ungulatus, plansje LII i '+MARSH),
'brontosaurus':dict(side='0280',rot=90,box=(415,820,3255,1650),S=3,speck=300,head='Brontosaurus excelsus, plansje XLII i '+MARSH,
 # Dyret uten bakken og skyggene under føttene
 ground=[],keep=[[(0,0),(2840,0),(2840,720),(2700,728),(2645,737),(2560,736),(2430,727),(2385,723),(2350,714),(2300,706),(2250,697),(2200,683),(0,683)],[(896,677),(946,677),(933,702),(927,719),(917,736),(908,755),(897,762),(889,758),(869,761),(842,769),(833,763),(842,752),(814,748),(811,738),(833,731),(812,729),(816,720),(833,708),(850,703),(872,707),(886,697)],[(1096,677),(1133,677),(1123,697),(1114,713),(1100,729),(1083,737),(1058,741),(1053,737),(1061,726),(1028,726),(1024,718),(1039,709),(1037,702),(1042,696),(1083,696),(1097,691)],[(1517,676),(1561,676),(1559,691),(1547,699),(1531,713),(1514,724),(1472,734),(1469,730),(1478,716),(1453,716),(1450,709),(1461,699),(1460,691),(1489,686),(1506,691)],[(1717,676),(1778,676),(1784,697),(1783,718),(1777,727),(1776,766),(1768,770),(1760,763),(1756,741),(1757,783),(1750,790),(1742,783),(1739,766),(1717,777),(1697,781),(1694,774),(1707,763),(1671,763),(1667,758),(1683,746),(1683,736),(1717,722),(1723,708),(1719,697)]],
 parts={'skull':[(0,250),(118,250),(140,290),(140,370),(0,370)],
 'fore':[(900,360),(960,300),(1080,170),(1100,190),(1100,215),(1000,330),(1010,480),(1090,540),(1140,660),(1130,760),(790,760),(790,690),(900,660),(960,560),(930,460),(890,420)],
 'hind':[(1470,190),(1520,165),(1620,165),(1710,240),(1690,285),(1630,290),(1720,420),(1700,450),(1650,420),(1760,660),(1800,790),(1640,790),(1650,720),(1720,690),(1640,560),(1570,420),(1570,690),(1540,740),(1440,740),(1440,690),(1500,680),(1500,440),(1450,440),(1450,410),(1520,330),(1520,250)],
 'tail':[(1720,110),(1900,100),(2840,690),(2840,740),(2200,700),(1740,380),(1700,290),(1710,240)]}),
'trex':dict(side='0031',rot=-90,box=(990,500,4760,2790),S=1,wide=2,speck=400,head='Tyrannosaurus rex, figur 18 i '+OSBORN,
 ground=[box(1330,2210,1440,2290),box(90,2080,640,2260),box(2080,2100,2230,2280)],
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
'cat':dict(side='0026',rot=-90,box=(210,240,2920,1690),speck=60,wide=1.4,lo=.05,hi=.12,head='Felis catus, figur 1 i '+CAT,
 text=[box(2485,52,2535,92),box(1852,256,1888,297),box(746,202,790,258),box(2090,144,2122,182),box(822,710,850,750),box(958,734,988,778),box(554,795,582,838),box(780,920,804,960),
  [(1760,812),(1800,812),(1800,882),(1768,882),(1761,862)],box(1630,915,1668,976),box(380,1166,418,1202),box(408,1224,455,1255),box(944,1262,980,1291),box(1055,1320,1104,1347),[(722,1264),(745,1264),(766,1285),(766,1302),(722,1302)],
  box(1564,1236,1612,1286),box(1606,1200,1617,1213),box(1810,1172,1848,1228),box(1742,1238,1776,1302),box(1804,1266,1826,1324),
  box(658,418,692,484),box(734,638,774,700),[(696,772),(714,772),(716,800),(708,828),(692,828)],[(1712,664),(1748,664),(1742,712),(1702,718)],[(1838,626),(1866,626),(1862,688),(1834,690)],
  box(1714,824,1734,882),box(1573,924,1592,992),[(1550,322),(1583,322),(1583,355),(1545,355),(1546,340)],box(284,1006,327,1044),box(700,194,729,224),box(468,244,508,286),box(1145,16,1177,49),box(2018,1232,2030,1268),box(2010,1266,2038,1306),
  [(884,838),(905,838),(905,865),(896,896),(886,896)],box(2012,436,2044,500),box(2040,486,2080,547),box(1692,58,1743,92),[(2334,250),(2350,258),(2362,290),(2362,326),(2328,326)],box(1904,1210,1932,1276)],
 mend=[[(1704,679),(1728,672),(1752,666)],[(1700,714),(1725,703),(1747,694)],[(1826,690),(1840,673),(1856,655),(1868,644)],[(550,852),(592,819)],[(1712,816),(1738,862)],[(1750,856),(1770,892)],[(2018,504),(2036,490),(2050,477)],[(2318,270),(2340,254)],[(652,452),(672,474),(690,492)],[(732,628),(739,650),(744,678),(742,702)],[(764,632),(770,655),(774,672)],[(1705,868),(1722,882),(1735,898)],[(1569,950),(1577,990),(1580,1000)],[(1574,318),(1566,340),(1562,358)],
  [(318,1002),(322,1028),(325,1048)],[(732,212),(716,226)],[(466,288),(495,285),(510,268)],[(2008,495),(2030,482),(2048,472)],[(2030,520),(2046,506),(2056,494),(2046,512),(2032,526)]],
 parts={'skull':box(2320,0,2710,420)}),
'pigeon':dict(side='0499',rot=0,box=(50,340,2050,2760),low=45,high=80,size=17,blur=1,thick=60,speck=100,pores=30,ground=[[(905,2098),(905,2112),(1010,2118),(1010,2080),(935,2080),(930,2098)]],head='Columba livia, figur 281 i '+JAMMES,
 keep=[[(224,302),(448,276),(520,242),(690,242),(762,302),(780,411),(750,460),(678,474),(605,482),(569,477),(272,450),(269,430),(399,390),(484,397),(411,363),(224,327)],[(641,448),(741,448),(744,520),(726,629),(629,756),(520,847),(514,914),(678,932),(702,968),(581,1028),(551,1053),(484,1028),(417,871),(417,835),(484,750),(581,678),(635,581)],[(898,363),(1041,399),(1095,329),(1113,351),(1065,385),(1295,369),(1658,490),(1634,514),(1367,508),(1270,474),(1004,474),(1028,532),(1119,847),(1119,980),(1041,1004),(1041,895),(893,484)],[(1065,557),(1107,496),(1313,532),(1500,635),(1500,678),(1634,738),(1785,859),(1761,881),(1428,756),(1410,708),(1283,672),(1171,617),(1164,895),(1119,1113),(1028,1089),(1041,992),(1107,968),(1119,847),(1065,678)],[(544,980),(678,944),(847,926),(1065,901),(1089,1113),(1162,1150),(1379,1367),(1561,1385),(1561,1512),(1434,1525),(1355,1404),(1325,1488),(1277,1482),(1273,1585),(1319,1646),(1297,1655),(1192,1512),(1137,1349),(944,1452),(1089,1682),(1028,1688),(774,1621),(514,1416),(520,1089)],[(805,1494),(920,1482),(1162,1803),(1270,1869),(1264,1996),(1210,2045),(1156,2196),(1343,2236),(1331,2263),(1137,2226),(883,2402),(865,2378),(944,2317),(774,2366),(756,2341),(835,2232),(835,2208),(1089,2172),(1174,1996),(1162,1924)],[(865,1634),(956,1658),(968,1791),(1028,1815),(1028,1876),(920,2057),(1083,2148),(1071,2172),(895,2130),(641,2275),(623,2257),(726,2178),(520,2248),(502,2229),(599,2124),(593,2093),(841,2063),(932,1888),(932,1803)],[(415,870),(420,960),(455,960),(480,1030),(500,1030),(470,900)],[(885,445),(900,445),(1060,900),(1030,905),(1010,850),(980,770),(950,680),(920,590),(885,490)],[(715,925),(800,925),(800,950),(715,960)],[(672,990),(706,950),(722,925),(760,925),(730,1000)],[(1005,365),(1095,325),(1105,345),(1040,400),(1005,400)],[(972,375),(1010,375),(1010,450),(972,450)],[(515,1385),(515,1420),(560,1480),(640,1560),(720,1605),(800,1650),(880,1672),(960,1672),(960,1600),(600,1395)],[(940,1445),(1010,1445),(1065,1395),(1065,1365),(1000,1365)],[(1350,1400),(1365,1440),(1385,1465),(1405,1505),(1435,1530),(1440,1400)],[(1160,1930),(1180,1930),(1180,2000),(1120,2180),(1085,2170),(1110,2130),(1150,2030),(1162,1980)]],
 pointers=[(668,200,665,283),(524,200,532,253),(425,230,452,276),(286,381,440,345),(306,575,458,440),(476,690,615,688),(387,1147,646,1110),(1066,748,1271,738),(1028,816,1230,852),(1420,427,1560,300),(1550,467,1572,310),(1370,495,1413,543),(1160,437,1238,318),(980,960,1020,1035),(1083,1085,1157,1072),(1091,1145,1447,1056),(1085,1201,1298,1144),(1447,1056,1367,1350),(1392,1368,1600,1290),(450,1261,700,1171),(700,1171,690,1110),(749,1204,956,1307),(450,1520,645,1420),(568,1713,740,1549),(1030,1431,1060,1477),(910,1437,1100,1575),(1249,1503,1459,1575),(1298,1639,1407,1681),(1059,1723,1131,1672),(1168,1826,1321,1799),(1195,2024,1300,2024),(660,2270,835,2222),(200,235,261,304)],
 text=[box(728,530,745,562),box(706,605,728,640),box(652,690,672,715),box(592,745,612,775),box(548,800,570,820),box(510,848,530,885),box(572,900,605,925),box(625,905,655,926),box(684,1105,700,1128),box(724,1198,750,1228),box(808,1196,840,1222),box(880,1244,908,1270),box(944,1293,968,1318),box(1006,1293,1034,1318),box(1054,1290,1092,1314),box(1054,1258,1104,1284)],
 parts={'skull':box(200,200,790,480)}),
'barbel':dict(side='0419',rot=-90,box=(400,60,3160,1340),low=45,high=80,size=17,blur=1,thick=60,speck=100,pores=30,head='Barbus barbus, figur 230 i '+JAMMES,
 keep=[[(96,829),(122,806),(151,802),(149,783),(188,764),(191,725),(246,687),(290,676),(355,660),(420,626),(493,603),(566,587),(652,557),(768,532),(1000,525),(1160,531),(1262,512),(1317,496),(1341,450),(1392,362),(1464,276),(1566,210),(1682,174),(1682,188),(1612,276),(1612,362),(1653,435),(1715,467),(1717,484),(1653,519),(1636,560),(1740,580),(1870,609),(1958,629),(2175,652),(2320,664),(2494,664),(2624,644),(2755,603),(2755,922),(2654,877),(2494,867),(2349,876),(2192,902),(2204,916),(2356,937),(2392,986),(2414,1088),(2487,1225),(2472,1232),(2306,1182),(2190,1109),(2088,1022),(2016,969),(1950,935),(1870,902),(1740,911),(1689,918),(1566,945),(1537,960),(1624,963),(1726,995),(1882,1032),(1885,1047),(1762,1047),(1885,1109),(1882,1127),(1784,1146),(1653,1124),(1537,1080),(1450,1051),(1414,1074),(1370,1070),(1232,1119),(1172,1114),(1177,1076),(1211,1047),(1196,1038),(1201,1024),(1276,1024),(1044,1019),(1146,1053),(1153,1064),(1109,1061),(1164,1153),(1156,1164),(1000,1153),(899,1125),(776,1114),(725,1051),(684,1005),(580,1006),(571,992),(609,980),(602,963),(478,963),(399,945),(394,992),(370,992),(325,974),(342,945),(278,993),(287,1032),(273,1045),(244,1032),(232,1000),(235,964),(196,960),(160,942),(123,877)]],
 pointers=[(1235,130,732,652),(1312,128,1812,710),(793,309,866,609),(806,312,1027,602),(2194,297,1900,710),(2248,297,2494,682),(458,529,432,710),(468,1204,570,754),(476,1204,539,902),(486,1204,594,826),(377,1058,377,986),(667,1283,972,856),(674,1283,1116,848),(2400,921,2016,880),(2704,986,2704,754),(290,493,384,798),(1243,452,1317,554)],
 parts={'skull':[(80,560),(560,560),(640,640),(700,800),(700,960),(400,1060),(80,1060)],'tail':[(2560,560),(2760,560),(2760,950),(2560,920)]}),
'ichthyosaur':dict(side='0143',rot=-90,box=(230,220,2330,720),S=3,low=45,high=80,size=23,blur=1,thick=60,speck=300,pores=40,head='Ichthyosaurus communis, plansje 8 i '+BUCKLAND,
 ground=[box(1390,0,1880,24),box(780,425,1420,500)],
 parts={'skull':box(0,100,420,360)}),
'frog':dict(side='0485',rot=0,box=(200,650,1650,1720),low=45,high=80,size=17,blur=1,thick=60,speck=100,pores=30,paper=.24,head='Rana temporaria, figur 200 i '+ROGET,
 text=[box(200,130,330,215),box(150,680,215,725)],
 parts={'skull':[(640,60),(800,60),(845,150),(872,240),(872,325),(790,340),(590,330),(590,230),(615,110)]}),
'adder':dict(side='0491',rot=0,box=(130,900,1650,1700),low=45,high=80,size=17,blur=1,thick=60,speck=100,pores=30,paper=.24,head='Vipera berus, figur 201 i '+ROGET,
 text=[box(130,150,260,235)],
 parts={'skull':box(280,70,510,260)}),
'haddock':dict(side='0337',rot=0,box=(100,2545,2050,3450),low=45,high=80,size=17,blur=1,thick=60,speck=100,pores=30,paper=.12,head='Melanogrammus aeglefinus, figur 244 i '+JONES,
 parts={'skull':[(0,285),(400,285),(470,515),(470,695),(0,695)]}),
}
for k,q in PLATES.items():
    q.setdefault('S',3);x0,y0=q['box'][:2] if 'at' in q else(0,0)
    move=lambda r:[(x-x0,y-y0) for x,y in r]
    q['ground']=[move(r) for r in q.get('ground',GROUND.get(k,[]))];q['parts']={a:move(r) for a,r in q.get('parts',PARTS.get(k)).items()}
def area(P,size,S,drawn=None):
    """Der dyret er: uten navn, bakke og det som ligger for seg selv (`drawn` er strekene som ble tegnet)."""
    w,h=size;no=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(no)
    for q in P['ground']+P.get('text',[]):d.polygon([(x*S,y*S) for x,y in q],fill=1)
    no=np.array(no)>0
    if P.get('keep'):
        yes=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(yes)
        for q in P['keep']:d.polygon([(x*S,y*S) for x,y in q],fill=1)
        no|=np.array(yes)==0
    if drawn is not None:no|=ndi.distance_transform_edt(~drawn)>12*S
    return ~no
def knots(q,short):
    """Et kryss er ofte en klynge av bittesmå biter. De trekkes sammen til ett punkt, så strekene møtes der."""
    key=lambda v:(int(round(v[0])),int(round(v[1])));up={}
    def top(a):
        while up.setdefault(a,a)!=a:up[a]=up[up[a]];a=up[a]
        return a
    tiny=[L(a)<short for a in q]
    for a,t_ in zip(q,tiny):
        if t_:up[top(key(a[0]))]=top(key(a[-1]))
    sets={}
    for k in list(up):sets.setdefault(top(k),[]).append(k)
    at={k:np.mean(sets[top(k)],axis=0) for k in up}
    out=[]
    for a,t_ in zip(q,tiny):
        if t_:continue
        a=np.array(a,float)
        for e in(0,-1):
            if key(a[e]) in at:a[e]=at[key(a[e])]
        out.append(a)
    return out
def pointed(q,lines):
    """En strek i en pekelinje fra et navn: den ligger på linjen og går samme vei. Målene er i bildepunkter i skannet."""
    for x0,y0,x1,y1 in lines:
        # Pilspissen
        if L(q)<20 and any(np.hypot(*(q-e).T).max()<11 for e in((x0,y0),(x1,y1))):return True
        v=np.array([x1-x0,y1-y0],float);n=np.hypot(*v);v/=n;u=q-(x0,y0);c=q[-1]-q[0];l=np.hypot(*c)
        if l and np.abs(u[:,0]*v[1]-u[:,1]*v[0]).max()<7 and (u@v).max()<n+8 and (l<3 or abs(c@v)/l>.95):return True
    return False
def tidy(q):
    """Setter sammen linjer som møtes ende mot ende og går rett videre, så en kant er én linje."""
    ends={}
    key=lambda v:(int(round(v[0])),int(round(v[1])))
    q=[np.round(a) for a in q];alive=[True]*len(q)
    for i,a in enumerate(q):
        for e in(0,-1):ends.setdefault(key(a[e]),[]).append((i,e))
    way=lambda a,e:(lambda v:v/max(1e-9,np.hypot(*v)))(a[e]-(a[min(len(a)-1,2)] if e==0 else a[-min(len(a),3)]))
    mate={}
    for at in ends.values():
        pairs=sorted((float(way(q[i],e)@way(q[j],f)),(i,e),(j,f)) for n,(i,e) in enumerate(at) for j,f in at[n+1:] if i!=j)
        for c,a,b in pairs:
            if(c<-.5 or(len(at)==2 and c<.5)) and a not in mate and b not in mate:mate[a]=b;mate[b]=a
    out=[];done=set()
    for i in range(len(q)):
        if i in done:continue
        cur,e,seen=i,0,{i}
        while (cur,e) in mate:
            cur,f=mate[(cur,e)]
            if cur in seen:break
            seen.add(cur);e=-1 if f==0 else 0
        line=None;e=-1 if e==0 else 0
        while cur not in done:
            done.add(cur);a=q[cur] if e==-1 else q[cur][::-1];line=a if line is None else np.vstack([line,a[1:]])
            if (cur,e) not in mate:break
            cur,f=mate[(cur,e)];e=-1 if f==0 else 0
        out.append(line)
    return out
def L(q):return np.hypot(*np.diff(q,axis=0).T).sum()
def run(k):
    P=PLATES[k];low,high,size=P.get('low',62),P.get('high',95),int(P.get('size',61)*P['S']/2);rot,bx,S=P['rot'],P['box'],P['S'];im=Image.open(sys.argv[1]).convert('RGB').rotate(rot,expand=True).crop(bx);w,h=im.size
    if P.get('text'):
        d=ImageDraw.Draw(im);paper=tuple(int(v) for v in np.percentile(np.array(im),65,axis=(0,1)))
        for q in P['text']:d.polygon(q,fill=paper)
        for q in P.get('mend',[]):d.line(q,fill=(30,28,24),width=4)
    big=im.resize((w*S,h*S),Image.LANCZOS)
    ink,blob=T.ink_mask(big,False,low,high,size,None,speck=60,thick=P.get('thick',25),blur=P.get('blur',.8))
    # Bittesmå hvite prikker der to streker går i ett, blir blekk. Ellers blir de til perler på strekene
    if P.get('pores'):
        full=ink|blob;ink|=morphology.remove_small_holes(full,P['pores'])&~full
    no=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(no)
    for q in P['ground']:d.polygon([(x*S,y*S) for x,y in q],fill=1)
    no=np.array(no)>0
    if P.get('keep'):
        yes=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(yes)
        for q in P['keep']:d.polygon([(x*S,y*S) for x,y in q],fill=1)
        no|=np.array(yes)==0
    ink&=~no;blob&=~no
    # Flekker i papiret: blekk som ligger alene og langt fra resten
    lab,n=ndi.label(ndi.binary_dilation(ink|blob,iterations=22));sz=ndi.sum(ink,lab,range(1,n+1));keep=np.isin(lab,1+np.where(sz>P.get('speck',2500)*S*S/4)[0]);ink&=keep;blob&=keep
    wid=ndi.gaussian_filter(ndi.distance_transform_edt(ink|blob),0)*2
    main,edges,inner,shade=[],[],[],[]
    I=Image.new('L',(w*S,h*S),0);d=ImageDraw.Draw(I)
    for q in CLOSE.get(k,[]):d.line([(x*S,y*S) for x,y in q],fill=1,width=6)
    wall=ink|blob|(np.array(I)>0)
    # Det ytre papiret. Små åpninger i omrisset lukkes først, så papiret ikke renner inn i knoklene.
    def outer(r):
        free=np.pad(ndi.distance_transform_edt(~wall)>r,1,constant_values=True);l,_=ndi.label(free);o=(l==l[0,0])[1:-1,1:-1]
        return ndi.distance_transform_edt(~o)
    od=outer(5.5*S)
    # Hver strek i originalen. Z er forstørringen fra skannet, og alle lengder under er i bildepunkter i skannet
    Z=S;good=~no if P.get('keep') else ((ndi.distance_transform_edt(~keep)<8*S)|(od>0))&~no
    sk,r=centre_lines(im,Z,wide=P.get('wide',.8),low=P.get('lo',.025),high=P.get('hi',.06),keep=good)
    segs=[]
    for q in tidy(knots([np.array([(x,y) for y,x in p],float) for p in T.skeleton_paths(sk) if len(p)>1],1.7*Z)):
        if P.get('pointers') and pointed(q/Z,P['pointers']):continue
        if len(q)>9:
            for i in(0,1):q[3:-3,i]=np.convolve(q[:,i],np.ones(7)/7,'valid')
        segs.append((q,np.mean(od[q[:,1].astype(int).clip(0,h*S-1),q[:,0].astype(int).clip(0,w*S-1)]<11*Z)))
    from scipy.spatial import cKDTree
    bold=max(1,P.get('wide',.8)/.8) # Under en tykk strek kan en ende ligge lenger unna midtlinjen og likevel røre den
    met,_=T.meet([measure.approximate_polygon(q,.27*Z).astype(float) for q,_ in segs],r*1000,P.get('lo',.025)*1000,snap=2*Z*bold,gap=5*Z*bold,cone=.8,proof=.85)
    # Hvor mange løse ender hver strek har
    dense=lambda q:np.vstack([np.linspace(u,v,max(2,int(np.hypot(*(v-u))/2))) for u,v in zip(q,q[1:])])
    pts=[dense(q) for q in met];own=np.concatenate([np.full(len(q),i) for i,q in enumerate(pts)]);tree=cKDTree(np.vstack(pts))
    loose=np.zeros(len(met),int)
    for i,q in enumerate(met):
        for e in(q[0],q[-1]):
            at={own[j] for j in tree.query_ball_point(e,3)}-{i};loose[i]+=not at
    main,edges,twig,shade=[],[],[],[]
    mid=np.array([q[len(q)//2] for q,_ in segs]);di=np.array([(q[-1]-q[0])/max(1,np.hypot(*(q[-1]-q[0]))) for q,_ in segs]);le=np.array([L(q) for q in met])/Z;ch=np.array([np.hypot(*(q[-1]-q[0])) for q in met])/Z
    # Skyggestreker: korte, nokså rette streker med naboer som går samme vei på begge sider
    def hatch(i):
        if not 2<=le[i]<P.get('hatch',55) or ch[i]<.85*le[i]:return False
        n=np.array([-di[i][1],di[i][0]]);hit=[0,0]
        for s in(0,1):
            for d_ in np.arange(2,9.1,1):
                near={own[j] for j in tree.query_ball_point(mid[i]+n*(d_*Z if s else -d_*Z),1.2*Z)}-{i}
                if any(abs(di[j]@di[i])>.9 and le[j]<P.get('hatch',55) for j in near):hit[s]=1;break
        return sum(hit)==2 or (sum(hit) and loose[i])
    # Komprimeringen i skannet lager svake spor langs kraftige streker. En løs, kort strek som er mye svakere enn naboen, er et slikt spor
    from trace_ink import darkness
    d=ndi.gaussian_filter(darkness(im,Z),.4*Z);dd=np.maximum(d,0);top=ndi.maximum_filter(dd,size=12*Z+1)
    # Tekst på baksiden som skinner gjennom papiret, gir små grupper av svake streker som ikke henger sammen med noe
    faint=set()
    if P.get('paper'):
        group=list(range(len(met)))
        def root(i):
            while group[i]!=i:i=group[i]
            return i
        for i,q in enumerate(met):
            for e in(q[0],q[-1]):
                for j in tree.query_ball_point(e,3):group[root(i)]=root(own[j])
        by={}
        for i in range(len(met)):by.setdefault(root(i),[]).append(i)
        for g in by.values():
            p=np.vstack([pts[i] for i in g]).astype(int)
            if sum(le[i] for i in g)<90 and d[p[:,1].clip(0,h*Z-1),p[:,0].clip(0,w*Z-1)].mean()<P['paper']:faint.update(g)
    def ghost(i):
        if i in faint:return True
        if loose[i]<2 or le[i]>18:return False
        p=dense(met[i]).astype(int);y,x=p[:,1].clip(0,h*Z-1),p[:,0].clip(0,w*Z-1);return dd[y,x].mean()<P.get('ghost',.16) and dd[y,x].mean()<.3*top[y,x].mean()
    for i,(q,edge) in enumerate(segs):
        if ghost(i):continue
        if hatch(i):shade.append(met[i])
        elif loose[i] and le[i]<18:
            if le[i]>=.7:twig.append(met[i])
        elif edge>.6:edges.append(met[i])
        else:main.append(met[i])
    inner=[];edgy=[measure.approximate_polygon(q,.2*Z) for q in tidy(main+edges)];main,edges=[],[]
    for q in edgy:
        p=dense(q);out=np.mean(od[p[:,1].astype(int).clip(0,h*S-1),p[:,0].astype(int).clip(0,w*S-1)]<11*Z);(edges if out>.6 else main).append(q)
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
    js=[f'// core/skeletonPlates/{k}.js','// '+P['head']+'.',f'// Laget av tools/trace_marsh.py. Mål i { {1:"hele",2:"halve",3:"tredels"}[S] } bildepunkter i skannet. Linjene er pakket med tools/pack.py.','','export default {',f'  w: {w*S},',f'  h: {h*S},','  parts: '+json.dumps({a:fl(np.array(b)*S) for a,b in P['parts'].items()},separators=(',',':'))+',']
    for key,v in D.items():
        v.sort(key=lambda q:-L(q));v[:]=[q for q in v if L(np.round(q))>0];js.append(f"  {key}: '{pack(v)}',")
    open(sys.argv[3],'w').write('\n'.join(js)+'\n};\n')
    print(k,{a:len(b) for a,b in D.items()})
if __name__=='__main__':run(sys.argv[2])
