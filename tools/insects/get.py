import sys,subprocess
from concurrent.futures import ThreadPoolExecutor as P
def g(a):
    i,n=a.split(':');n=int(n);f=f"{i}_{n:04d}.jp2"
    subprocess.run(['curl','-s','-m','100','-o',f'scan/{i}_{n}.jpg',f"https://iiif.archive.org/image/iiif/3/{i}%2F{i}_jp2.zip%2F{i}_jp2%2F{f}/full/max/0/default.jpg"])
with P(6) as p:list(p.map(g,sys.argv[1:]))
