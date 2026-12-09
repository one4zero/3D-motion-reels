import sys
from PIL import Image
out=sys.argv[1]; fs=sys.argv[2:]
ims=[Image.open(f).convert('RGB') for f in fs]; w,h=ims[0].size
k=min(1, 1350/(w*len(ims)))
tw,th=int(w*k),int(h*k)
s=Image.new('RGB',(tw*len(ims),th))
for i,im in enumerate(ims): s.paste(im.resize((tw,th)),(i*tw,0))
s.save(out)
