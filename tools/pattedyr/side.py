import sys,pickle
from post import *
from PIL import ImageFont
def side(k,w,caps,out,zoom=None,k_=1.0):
    size,a,r=pickle.load(open(f'/root/scans/{k}.pkl','rb'));a,r=tidy(size,a,r);o=Image.open(f'/root/scans/{k}_o.png');d=draw(size,a+[q for x in r for q in x],w,4,1).convert('RGB')
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',30);rows=[(o,d)]
    W,H=size;P=[(o,d,1)]
    if zoom:s=W/(zoom[2]-zoom[0]);P.append((o.crop(zoom),d.crop(zoom),s))
    hh=sum(int(p[0].height*p[2])+60 for p in P);S=Image.new('RGB',(2*W+30,hh),'white');dr=ImageDraw.Draw(S);y=0
    if zoom:d4=draw(size,a+[q for x in r for q in x],w,4,1);
    for i,(x1,x2,s) in enumerate(P):
        for j,x in enumerate((x1,x2)):
            dr.text((j*(W+30)+8,y+10),caps[j]+(' (utsnitt)' if i else ''),fill='black',font=f)
            if i and j:
                q=[(p-np.array(zoom[:2]))*s for p in a+[q for t in r for q in t]];x=draw((W,int(x1.height*s)),q,w*s,1,1).convert('RGB')
            else:x=x.resize((W,int(x1.height*s)),Image.LANCZOS)
            S.paste(x,(j*(W+30),y+55))
        y+=int(x1.height*s)+60
    S.save(out)
if __name__=='__main__':side('fox',2.2,('Originalen (Thomas Bell, 1874)','Sporet, penn 0,35 mm på liggende A4'),'/mnt/project-files/renders/pattedyr/rev-original-og-sporet.png',(40,500,740,960))
