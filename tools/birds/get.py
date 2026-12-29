from src import *;import subprocess,os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
def g(k):
    i,n=SRC[k];f=f'/root/scans/{k}.jpg'
    if not os.path.exists(f):subprocess.run(['curl','-sL','-m','90',f'https://iiif.archive.org/image/iiif/3/{i}%2F{i}_jp2.zip%2F{i}_jp2%2F{i}_{n:04d}.jp2/full/max/0/default.jpg','-o',f])
with ThreadPoolExecutor(4) as e:list(e.map(g,SRC))
S=Image.new('RGB',(2000,2000),'white');d=ImageDraw.Draw(S)
for j,k in enumerate(SRC):
    im=Image.open(f'/root/scans/{k}.jpg').convert('RGB');w,h=im.size;c=im.crop((0,0,w,int(h*.6)));s=400/w;c=c.resize((400,int(c.height*s)))
    x,y=j%5*400,j//5*400;S.paste(c.crop((0,0,400,400)),(x,y));d.text((x+4,y+4),f'{k} {w}',fill='red')
    for t in range(0,w,200):d.line([(x+t*s,y),(x+t*s,y+6)],fill='blue')
S.save('/root/scans/all.jpg')
