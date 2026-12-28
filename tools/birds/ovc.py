import sys
from ov import *
C=[('bluetit',440,570,680,790),('greattit',230,520,480,720),('robin',360,660,570,810),('robin',120,560,260,680),('wren',330,480,640,680),('stockdove',470,590,720,790),('woodpigeon',330,540,600,770),('raven',310,620,550,800),('lapwing',400,590,630,750),('tufted',180,480,430,600),('eagleowl',230,660,460,760),('eagleowl',560,640,680,870)]
S=Image.new('RGB',(2000,1500),'white')
for i,(k,a,b,c,d) in enumerate(C):
    im=Image.open(f'/root/scans/{k}.jpg').convert('RGB').crop(B[k]);s=min(990/im.width,985/im.height)
    q=im.crop((int(a/s),int(b/s),int(c/s),int(d/s)));f=min(490/(c-a),490/(d-b));q=q.resize((int((c-a)*f),int((d-b)*f)));D=ImageDraw.Draw(q)
    for p in P[k]['poly']:D.line([((x-a)*f,(y-b)*f) for x,y in p+p[:1]],fill=(255,0,0),width=2)
    for x in range(a//20*20+20,c,20):
        D.line([((x-a)*f,0),((x-a)*f,6 if x%100 else 16)],fill=(0,0,255),width=2)
        if x%100==0:D.text(((x-a)*f,16),str(x),fill=(0,0,255))
    for y in range(b//20*20+20,d,20):
        D.line([(0,(y-b)*f),(6 if y%100 else 16,(y-b)*f)],fill=(0,0,255),width=2)
        if y%100==0:D.text((18,(y-b)*f-5),str(y),fill=(0,0,255))
    S.paste(q,(i%4*500,i//4*500))
S.save('/root/scans/ovc.png')
