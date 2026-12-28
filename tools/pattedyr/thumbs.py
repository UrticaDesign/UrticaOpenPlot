import sys,os,subprocess
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
b,a,z,step,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),sys.argv[5]
d=f'/root/scans/t/{b}';os.makedirs(d,exist_ok=True)
def g(n):
    f=f'{d}/{n:04d}.jpg'
    if not os.path.exists(f) or os.path.getsize(f)<500: subprocess.run(['curl','-sfL','-m','60','--retry','2',f'https://iiif.archive.org/image/iiif/3/{b}%2F{b}_jp2.zip%2F{b}_jp2%2F{b}_{n:04d}.jp2/full/260,/0/default.jpg','-o',f])
    return f
N=list(range(a,z,step))
with ThreadPoolExecutor(6) as e:F=list(e.map(g,N))
# bare sider med bilde: mye mørkt samlet
import numpy as np
from scipy import ndimage as ndi
pick=[]
for n,f in zip(N,F):
    try:im=Image.open(f).convert('L')
    except Exception:continue
    x=np.asarray(im).astype(float);p=np.percentile(x,85);k=ndi.uniform_filter(p-x,31);
    if k[25:-25,25:-25].max()>float(sys.argv[6]) if len(sys.argv)>6 else True:pick.append((n,im))
print(len(pick),[n for n,_ in pick])
W=8;h=430
for s in range(0,len(pick),40):
    q=pick[s:s+40];S=Image.new('L',(W*250,(len(q)+W-1)//W*h),255);dr=ImageDraw.Draw(S)
    for i,(n,im) in enumerate(q):
        im=im.resize((245,int(im.height*245/im.width)));S.paste(im.crop((0,0,245,h-5)),(i%W*250,i//W*h));dr.rectangle((i%W*250,i//W*h,i%W*250+40,i//W*h+13),fill=255);dr.text((i%W*250+3,i//W*h+1),str(n),fill=0)
    S.save(f'{out}_{s//40}.jpg')
