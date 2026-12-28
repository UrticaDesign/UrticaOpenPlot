import sys,os,subprocess
from concurrent.futures import ThreadPoolExecutor
def g(a):
    b,n,k=a.split(':');n=int(n);f=f'/root/scans/{k}.jpg'
    if not os.path.exists(f):subprocess.run(['curl','-sfL','-m','150','--retry','2',f'https://iiif.archive.org/image/iiif/3/{b}%2F{b}_jp2.zip%2F{b}_jp2%2F{b}_{n:04d}.jp2/full/max/0/default.jpg','-o',f])
    return k,os.path.exists(f)
with ThreadPoolExecutor(4) as e:print(list(e.map(g,sys.argv[1:])))
