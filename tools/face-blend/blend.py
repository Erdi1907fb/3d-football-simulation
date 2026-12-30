import json,numpy as np
from PIL import Image,ImageFilter
S='/path/to/work/ort/'
import glob
M=[m for f in sorted(glob.glob(S+'m[0-9].json')+glob.glob(S+'n*.json')) for m in json.load(open(f))]
def rgb(h): return [int(h[i:i+2],16) for i in(1,3,5)]
def lum(c): return .299*c[0]+.587*c[1]+.114*c[2]
def yy(v): return int((.53+v*.075/.293)*336)
def xx(u): return int((.5+u*.075/.2245)*256)
K=[]
for m in M:
  a=np.asarray(Image.open(S+'laid/'+m['id']+'.png').convert('RGBA')).astype(np.float32);sk=lum(rgb(m['skin']))
  mo=a[yy(.86):yy(1.0),xx(-.22):xx(.22)];ml=mo[...,:3]@[.299,.587,.114]
  if np.percentile(ml,97)>sk*1.12+(22 if sk>122 else 40): continue                       # teeth
  c=a[yy(.2):yy(1.25),xx(-.55):xx(.55)];
  if (c[...,3]<200).mean()>.02: continue
  l=c[...,:3]@np.array([.299,.587,.114]);
  half=l.shape[1]//2;ab=np.abs(l[:,:half]-l[:,::-1][:,:half]).mean()/(sk*.75+35)   # front view, even light
  g=np.abs(np.diff(l,axis=1)).mean()/sk
  if ab>(.115 if sk>122 else .17): continue
  K.append((m,a,sk,g,((m['beard'] or {}).get('power',0))))
print(len(K))
bands=[(0,100),(100,120),(120,139),(139,256)];rng=np.random.default_rng(453);meta=[];pick=[]
W=Image.new('RGB',(256*8,336*4),(90,120,90))
for bi,(lo,hi) in enumerate(bands):
  for be in (0,1):
    G=[k for k in K if lo<=k[2]<hi and ((k[4]>.3)==bool(be))]
    G.sort(key=lambda k:-k[3]);G=G[:max(24,int(len(G)*.7))];rng.shuffle(G)
    nv=5 if be==0 else 3
    size=9;print(bi,be,len(G))
    if len(G)<size: continue
    for v in range(nv):
      sel=[G[(v*size+j)%len(G)] for j in range(size)] if len(G)>=nv*size else [G[j] for j in rng.choice(len(G),size,replace=False)]
      base=np.mean([rgb(k[0]['skin']) for k in sel],0);A=np.zeros((336,256,4));al=[]
      # one complexion first, then the mean: features stay, tones do not blur into each other
      for k in sel:
        a=k[1];gain=np.clip(lum(base)/max(8,lum(rgb(k[0]['skin']))),.75,1.35);w=a[...,3:]/255;A[...,:3]+=np.clip(a[...,:3]*gain,0,255)*w;A[...,3:]+=w;al.append(a[...,3])
      out=A[...,:3]/np.maximum(A[...,3:],1e-3);alpha=np.median(al,0)
      bg=out.copy();bg[A[...,3]<.5]=base
      im=Image.fromarray(bg.clip(0,255).astype('uint8'));b=np.asarray(im).astype(float)
      for r,s in((1.2,.9),(3.0,.75)): d=(b-np.asarray(Image.fromarray(b.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float))@np.array([.299,.587,.114]);b=b*(1+s*(d/np.maximum(20,b@np.array([.299,.587,.114])))[...,None])
      n=rng.normal(0,1,(336,256));n=np.asarray(Image.fromarray((n*40+128).clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(.8))).astype(float)-128
      b*=(1+n[...,None]*.0009)
      al=np.asarray(Image.fromarray(alpha.astype('uint8')).filter(ImageFilter.GaussianBlur(2))).astype(float)
      o=Image.fromarray(np.dstack([b,al]).clip(0,255).astype('uint8'),'RGBA');i=len(meta);o.save(S+f'g{i:02d}.png')
      cheek=b[yy(.35):yy(.75),xx(-.6):xx(.6)].reshape(-1,3);skin=np.median(cheek,0)
      br=[(k[0]['beard'] or {}) for k in sel];pw=float(np.mean([q.get('power',0) for q in br]));ra=np.mean([q['ratio'] for q in br if q.get('ratio')],0) if any(q.get('ratio') for q in br) else [1,1,1]
      meta.append(dict(skin=[int(x) for x in skin],beard=be,power=round(pw,2),ratio=[round(float(x),2) for x in ra],people=size));W.paste(o,((v+(5 if be else 0))*256,bi*336),o)
json.dump(meta,open(S+'g.json','w'));W.resize((1536,1008)).save(S+'g.png');print(len(meta))
