import json,sys
from PIL import Image,ImageDraw,ImageFont
B=json.load(open('box.json'));F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',15)
for k in sys.argv[1:]:
    im=Image.open(f'/root/scans/{k}.jpg').convert('RGB').crop(B[k]);s=min(990/im.width,985/im.height);f=1.6
    c=im.resize((int(im.width*s*f),int(im.height*s*f)),1);o=c.copy();d=ImageDraw.Draw(o)
    for v in range(0,1000,25):
        for a in((v*f,0,v*f,c.height),(0,v*f,c.width,v*f)):d.line(a,fill=(255,0,0) if v%100==0 else (0,110,255),width=1)
    c=Image.blend(c,o,.45);d=ImageDraw.Draw(c)
    for v in range(0,1000,100):
        for w in range(0,1000,100):d.text((v*f+2,w*f+1),f'{v},{w}',fill=(210,0,0),font=F,stroke_width=2,stroke_fill='white')
    c.save(f'/root/scans/g_{k}.png')
