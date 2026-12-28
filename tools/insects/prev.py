"""prev.py id from to step out.jpg [width] [cols] : kontaktark fra Internet Archive, parallelt"""
import sys,subprocess,io
from concurrent.futures import ThreadPoolExecutor as P
from PIL import Image,ImageDraw
i,a,b,s,o=sys.argv[1],*map(int,sys.argv[2:5]),sys.argv[5];w=int(sys.argv[6]) if len(sys.argv)>6 else 300;c=int(sys.argv[7]) if len(sys.argv)>7 else 8
def g(n):
    f=f"{i}_{n:04d}.jp2";u=f"https://iiif.archive.org/image/iiif/3/{i}%2F{i}_jp2.zip%2F{i}_jp2%2F{f}/full/{w},/0/default.jpg"
    for k in range(2):
        r=subprocess.run(['curl','-s','-m','40',u],capture_output=True).stdout
        try:return n,Image.open(io.BytesIO(r)).convert('RGB')
        except Exception:e=r[:100]
    return n,None
with P(8) as p:R=[r for r in p.map(g,range(a,b,s))]
R=[(n,m) for n,m in R if m]
if not R:sys.exit('ingen '+i)
h=max(m.height for _,m in R);S=Image.new('RGB',(c*w,(h+12)*-(-len(R)//c)),'white');d=ImageDraw.Draw(S)
for k,(n,m) in enumerate(R):x,y=k%c*w,k//c*(h+12);S.paste(m,(x,y+12));d.text((x+2,y),str(n),fill='red')
S.save(o,quality=80);print(o,S.size,len(R))
