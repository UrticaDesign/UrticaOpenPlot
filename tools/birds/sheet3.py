import sys
from PIL import Image
ks=sys.argv[1:];S=Image.new('RGB',(2000,1350),'white')
for i,k in enumerate(ks):
    m=Image.open(f'/root/scans/{k}_t3.png');w=(m.width-20)//3;q=m.crop((m.width-w,0,m.width,1300));q.thumbnail((660,660));S.paste(q,(i%3*667,i//3*670))
S.save('/root/scans/s3.png')
