import sys
from PIL import Image,ImageDraw
def grid(n,b,out,poly=None,k=None):
    im=Image.open(f'/home/user/scans/b{n}.jpg').convert('RGB').crop(b);k=k or 1900/max(im.size)
    im=im.resize((int(im.width*k),int(im.height*k)),3);d=ImageDraw.Draw(im)
    for x in range(b[0]//100*100+100,b[2],100):
        X=(x-b[0])*k;d.line([(X,0),(X,im.height)],fill=(255,0,0) if x%500==0 else (90,160,255),width=1);d.text((X+2,2),str(x),fill=(255,0,0))
    for y in range(b[1]//100*100+100,b[3],100):
        Y=(y-b[1])*k;d.line([(0,Y),(im.width,Y)],fill=(255,0,0) if y%500==0 else (90,160,255),width=1);d.text((2,Y+2),str(y),fill=(255,0,0))
    for q in poly or []:d.line([((x-b[0])*k,(y-b[1])*k) for x,y in q],fill=(255,0,200),width=3)
    im.save(out);print(im.size)
if __name__=='__main__':grid(int(sys.argv[1]),tuple(map(int,sys.argv[2:6])),sys.argv[6])
