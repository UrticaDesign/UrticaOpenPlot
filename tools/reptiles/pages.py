from prev import *
import sys
i='historyofbritish1839bell'
ns=[27,36,37,43,47,54,58,65,73,84,93,96,110,119,130,131,142,145,150,155,158,161,165,167]
with ThreadPoolExecutor(6) as e:print(list(e.map(lambda n:get(i,n,'max',f'/home/user/scans/b{n}.jpg'),ns)))
W=640;S=Image.new('RGB',(W*6,4*560),'white');d=ImageDraw.Draw(S)
for j,n in enumerate(ns):
    im=Image.open(f'/home/user/scans/b{n}.jpg').convert('RGB');w,h=im.size;s=W/w
    im=im.resize((W,int(h*s)));top=300 if n in(36,54,130,150,167) else 100 
    if n==161:top=500
    S.paste(im.crop((0,top,W,top+560)),(j%6*W,j//6*560));d.text((j%6*W+5,j//6*560+5),f'{n} {w}x{h}',fill='red')
S.save('sel.jpg')
