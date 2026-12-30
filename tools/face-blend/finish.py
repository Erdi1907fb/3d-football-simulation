import json,numpy as np
from PIL import Image,ImageFilter
S='/path/to/work/';D=S+'draft/assets/faces/blend/'
g=json.load(open(S+'ort/g.json'));W=Image.new('RGB',(256*8,200*4),(90,120,90));Y,X=np.mgrid[0:336,0:256].astype(float);w=np.array([.299,.587,.114])
def bl(a,r): return np.asarray(Image.fromarray(a.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)
def sm(x,a,b): t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
for i,m in enumerate(g):
  a=np.asarray(Image.open(S+f'ort/g{i:02d}.png')).astype(float);c=a[...,:3];al=a[...,3];sk=np.array(m['skin'],float);l=c@w
  if i in(10,28):
    med=np.asarray(Image.fromarray(c.clip(0,255).astype('uint8')).filter(ImageFilter.MedianFilter(9))).astype(float);keep=np.clip(sm(Y,146,152)*(1-sm(Y,190,196))+sm(Y,236,242)*(1-sm(Y,264,270))*(np.abs(X-128)<36),0,1);c=c*keep[...,None]+med*(1-keep)[...,None];l=c@w
  # broad shadow on the forehead and round the eyes comes from blending different brows and hair lines
  low=bl(l,11);want=sk@w;zone=(1-sm(Y,200,222));c=c*(1+zone*.62*(np.clip(want/np.maximum(10,low),1,1.9)-1))[...,None]
  for s in(-1,1):
    ex=128+s*42.8;ey=178.
    # find the dark centre of the averaged iris
    l=bl(c@w,2);box=l[172:185,int(ex)-8:int(ex)+9];q=np.exp(-(box-box.min())/6);yy,xx=np.mgrid[172:185,int(ex)-8:int(ex)+9];ex=.35*ex+.65*(q*xx).sum()/q.sum();ey=.35*ey+.65*(q*yy).sum()/q.sum()
    dx,dy=X-ex,Y-ey;R=np.hypot(dx,dy);open_=1-sm(np.abs(dy)/(5.4*np.sqrt(np.clip(1-(dx/15.5)**2,0,1))+.01),.72,1.12);open_[np.abs(dx)>15]=0
    white=open_*sm(R,6.6,8.4)*(1-sm(np.abs(dx),10.5,14.5));tone=min(196,want*1.12+38);c=c*(1-.62*white[...,None])+np.array([tone,tone*.955,tone*.92])*.62*white[...,None]
    iris=open_*(1-sm(R,6.0,7.8));col=np.array([[58,38,26],[60,40,27],[72,50,34],[84,66,48]][i//8],float)*(1+.35*sm(dy,-2,5))[...,None];c=c*(1-.88*iris[...,None])+col*.88*iris[...,None]
    pup=open_*(1-sm(R,2.4,3.6));c=c*(1-.85*pup[...,None])+10*.85*pup[...,None]
    lid=np.exp(-((dy+5.6*np.sqrt(np.clip(1-(dx/16)**2,0,1))+.2)/1.25)**2)*(np.abs(dx)<15.5);c=c*(1-.55*lid[...,None])
    gl=np.exp(-(((dx+2.2)**2+(dy+2.4)**2)/1.5));c=c+ (225-c)*(.8*gl)[...,None]
  o=Image.fromarray(np.dstack([c,al]).clip(0,255).astype('uint8'),'RGBA');o.save(D+f'{i:02d}.webp',quality=90,alpha_quality=80,method=6);W.paste(o.crop((0,110,256,310)),((i%8)*256,(i//8)*200),o.crop((0,110,256,310)))
W.crop((0,0,2048,800)).resize((1536,600)).save(S+'ort/net.png')
