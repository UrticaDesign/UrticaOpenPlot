import json,sys,pickle
from PIL import Image,ImageDraw
import importlib,plates_birds
P=plates_birds.P;B=json.load(open('box.json'))
from bird import cover,show
import numpy as np
def one(k,h=1400):
    im=Image.open(f'/root/scans/{k}.jpg').convert('RGB').crop(B[k]);s=min(990/im.width,985/im.height)
    f=1.45;c=im.resize((int(im.width*s*f),int(im.height*s*f)));d=ImageDraw.Draw(c)
    for q in P[k]['poly']:
        d.line([(x*f,y*f) for x,y in q+q[:1]],fill=(255,0,0),width=2)
        for i,(x,y) in enumerate(q):
            if i%3==0:d.text((x*f+2,y*f-5),f'{x},{y}',fill=(0,0,255))
    return c
if __name__=="__main__":
  for k in sys.argv[1:]:one(k).save(f'/root/scans/{k}_o.png')
