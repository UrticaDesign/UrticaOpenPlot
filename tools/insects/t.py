import sys,json,time,numpy as np
from PIL import Image
import ink
def load(c):
    im=Image.open(f"scan/{c['src']}.jpg").convert('RGB').crop(c['box'])
    if c.get('red'):r=im.getchannel('R');im=Image.merge('RGB',(r,r,r))
    return im
if __name__=='__main__':
    C=json.load(open('cfg.json'));k=float(sys.argv[2]);w=float(sys.argv[3]);n=sys.argv[1]
    c=C[n];o=Image.open(f"scan/{c['src']}.jpg").convert('RGB').crop(c['box']);im=load(c);t=time.time();M,d=ink.mask(im,4);a,b=ink.paths(M,4,w=w)
    print(n,im.size,len(a),len(b),sum(map(ink.L,a)),sum(map(ink.L,b)),round(time.time()-t))
    s=(int(im.width*k),int(im.height*k));S=Image.new('RGB',(s[0]*2+10,s[1]),'white');S.paste(o.resize(s,3),(0,0));S.paste(ink.draw(im.size,a+b,w,4,k),(s[0]+10,0));S.save(f'prev/t_{n}.png')
