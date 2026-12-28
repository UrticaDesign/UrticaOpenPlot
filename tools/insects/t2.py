import sys,json,numpy as np
from PIL import Image
import ink,wash,t
C=json.load(open('cfg.json'));n=sys.argv[1];k=float(sys.argv[2]);w=float(sys.argv[3]);kw=json.loads(sys.argv[4]) if len(sys.argv)>4 else {}
c=C[n];o=Image.open(f"scan/{c['src']}.jpg").convert('RGB').crop(c['box']);M,g=wash.mask(o,4,**kw);a,b=ink.paths(M,4,w=w)
print(n,len(a),len(b),int(sum(map(ink.L,a))),int(sum(map(ink.L,b))))
s=(int(o.width*k),int(o.height*k));S=Image.new('RGB',(s[0]*2+10,s[1]),'white');S.paste(o.resize(s,3),(0,0));S.paste(ink.draw(o.size,a+b,w,4,k),(s[0]+10,0));S.save(f'prev/{sys.argv[5] if len(sys.argv)>5 else "u_"+n}.png')
