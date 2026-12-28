import pickle,sys
from paths2 import *
def tidy(size,a,r,far=9,least=70):
    """Støv og papirkorn: små øyer av streker langt fra alt annet tas bort."""
    al=a+[q for x in r for q in x];c=cov((size[1],size[0]),al,2*far);lab,n=ndi.label(c)
    tot=np.zeros(n+1);at=lambda q:lab[int(np.clip(q[0][1],0,size[1]-1)),int(np.clip(q[0][0],0,size[0]-1))]
    for q in al:tot[at(q)]+=L(q)
    ok=lambda q:tot[at(q)]>=least
    return [q for q in a if ok(q)],[[q for q in x if ok(q)] for x in r]
