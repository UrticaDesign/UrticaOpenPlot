import sys,time;sys.path.insert(0,'/root/t')
from get import get
from PIL import Image,ImageDraw
import numpy as np
from ink import mask,paths,draw,L
def go(id,leaf,box,skip=(),w=1.9,Z=4,**k):
    im=Image.open(get(id,leaf)).convert('RGB').crop(box)
    M,d=mask(im,Z,**k)
    for x0,y0,x1,y1 in skip:M[int(y0*Z):int(y1*Z),int(x0*Z):int(x1*Z)]=False
    a,o=paths(M,Z,w=w);return im,M,a,o
if __name__=='__main__':
    t=time.time();im,M,a,o=go('hymenomycetesbri00stevrich',14,(370,2020,1070,2900),skip=[(195,790,275,870)])
    print(len(a),len(o),sum(map(L,a)),sum(map(L,o)),time.time()-t)
    k=2;S=Image.new('RGB',(im.width*k*2,im.height*k),'white');S.paste(im.resize((im.width*k,im.height*k),3),(0,0));S.paste(draw(im.size,a+o,1.9,4,k),(im.width*k,0));S.save('/root/scans/r.png')
    S.crop((0,0,1300,800)).save('/root/scans/r1.png');S.crop((1400,0,2700,800)).save('/root/scans/r2.png')
