import sys,subprocess,os
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
def url(i,n,size):return f'https://iiif.archive.org/image/iiif/3/{i}%2F{i}_jp2.zip%2F{i}_jp2%2F{i}_{n:04d}.jp2/full/{size}/0/default.jpg'
def get(i,n,size,f):
    for _ in range(4):
        if os.path.exists(f) and open(f,'rb').read(2)==b'\xff\xd8':return True
        subprocess.run(['curl','-sL','-m','90',url(i,n,size),'-o',f])
    return False
if __name__=='__main__':
    i,a,b,st,out,w,cols=sys.argv[1],*map(int,sys.argv[2:5]),sys.argv[5],int(sys.argv[6]),int(sys.argv[7])
    ns=list(range(a,b,st));os.makedirs('pv',exist_ok=True)
    with ThreadPoolExecutor(6) as e:ok=list(e.map(lambda n:get(i,n,f'{w},',f'pv/{i}_{n}_{w}.jpg'),ns))
    h=int(w*1.6);S=Image.new('RGB',(cols*w,-(-len(ns)//cols)*h),'grey');d=ImageDraw.Draw(S)
    for j,n in enumerate(ns):
        if ok[j]:
            im=Image.open(f'pv/{i}_{n}_{w}.jpg');S.paste(im.convert('RGB'),(j%cols*w,j//cols*h))
        d.text((j%cols*w+4,j//cols*h+4),str(n),fill='red')
    S.save(out)
    print(S.size,sum(ok),len(ok))
