import sys;sys.path.insert(0,'/root/t')
from run import *
from multiprocessing import Pool
V=[dict(deep=0),dict(deep=0,mid=.36,line=3.),dict(deep=0,sharp=.8,line=3.,mid=.36,R=2.2),dict(deep=0,sharp=.8,line=4.,mid=.32,c0=.6,cut=.08)]
def f(v):
    im,M,a,o=go('hymenomycetesbri00stevrich',14,(370,2020,770,2420),**v);return im,a+o
if __name__=='__main__':
    R=Pool(4).map(f,V);k=2.4;s=int(400*k)
    S=Image.new('RGB',(s*2,s*2),'white')
    for i,(im,l) in enumerate(R):S.paste(draw(im.size,l,1.9,4,k),((i%2)*s,i//2*s))
    S.save('/root/scans/t.png')
