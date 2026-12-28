import sys,urllib.request,urllib.parse,time,io,os
def url(id,n,size='full'):
    return f'https://iiif.archive.org/image/iiif/3/{id}%2F{id}_jp2.zip%2F{id}_jp2%2F{id}_{n:04d}.jp2/full/{size}/0/default.jpg'
def get(id,n,size='full',tries=3):
    size={'full':'max'}.get(size,size)
    f=f'/root/scans/prev/{id}_{n}_{size.replace(",","")}.jpg'
    if not os.path.exists(f):
        for t in range(tries):
            try:
                b=urllib.request.urlopen(url(id,n,size),timeout=120).read();open(f,'wb').write(b);break
            except Exception as e:
                if t==tries-1:print(n,e);return None
                time.sleep(2)
    return f
