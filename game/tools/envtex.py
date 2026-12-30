# world surfaces: R height, G tone, B mask. python3 tools/envtex.py out.webp (4x2 cells of 512, three grey sheets stacked)
import sys,math,random
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,distance_transform_edt
S=512;rng=np.random.default_rng(9);random.seed(9);T=math.tau
def n01(a): return (a-a.min())/(a.max()-a.min()+1e-9)
def bl(a,sx,sy=None): return gaussian_filter(a,(sy or sx,sx),mode='wrap')
def fbm(sx,sy=None,o=5):
    r=0
    for k in range(o): r=r+n01(bl(rng.random((S,S)),max(.35,sx/2**k),max(.35,(sy or sx)/2**k)))/2**k
    return n01(r)
Y,X=np.mgrid[0:S,0:S].astype('f4')
def warp(a,dx,dy):
    i=((Y+dy)%S).astype(int);j=((X+dx)%S).astype(int);return a[i,j]
def cracks(n,seed,k=2,wd=1):
    random.seed(seed);im=Image.new('L',(S*k,S*k),0);d=ImageDraw.Draw(im)
    for _ in range(n):
        x,y=random.random()*S,random.random()*S;a=random.random()*T
        for s in range(random.randint(8,34)):
            a+=random.gauss(0,.45);x2,y2=x+math.cos(a)*7,y+math.sin(a)*7
            for ox in(-S,0,S):
                for oy in(-S,0,S): d.line([((x+ox)*k,(y+oy)*k),((x2+ox)*k,(y2+oy)*k)],fill=255,width=max(1,int(wd*k*random.uniform(.5,1.2))))
            x,y=x2,y2
    return np.asarray(im.resize((S,S),Image.LANCZOS),'f4')/255
L=[]
# 0 rough granite
g=fbm(30);p=np.clip((fbm(3)-.62)*5,0,1);c=cracks(7,1);L.append((np.clip(.35+.5*g+.25*fbm(2.2)-.35*p-.6*c,0,1),n01(fbm(44)*.6+fbm(1.2)*.4),np.clip((fbm(26)-.55)*4,0,1)))
# 1 flagstones: irregular, bevelled, worn
pts=[]
C=5
for j in range(C):
    for i in range(C): pts.append(((i+.5+random.uniform(-.34,.34))*S/C,(j+.5+random.uniform(-.34,.34))*S/C))
wx,wy=(fbm(26)-.5)*22,(fbm(26)-.5)*22;D=[];X2,Y2=X+wx,Y+wy
for(x,y)in pts: dx=(X2-x+S*1.5)%S-S/2;dy=(Y2-y+S*1.5)%S-S/2;D.append(dx*dx+dy*dy)
D=np.array(D);o=np.argsort(D,0)[:2];d0=np.take_along_axis(D,o[:1],0)[0];d1=np.take_along_axis(D,o[1:2],0)[0];P=np.array(pts);q0=P[o[0]];q1=P[o[1]];dd=(q1-q0+S*1.5)%S-S/2;ed=(d1-d0)/(2*np.maximum(np.linalg.norm(dd,axis=-1),1));ed+=(fbm(3)-.5)*3.2
ids=np.array([random.random() for _ in pts])[o[0]];bev=np.clip((ed-3.2)/9,0,1);bev=bev*bev*(3-2*bev);tl=np.array([(random.uniform(-1,1),random.uniform(-1,1)) for _ in pts])[o[0]];rel=((X2-q0[...,0]+S*1.5)%S-S/2)/90*tl[...,0]+((Y2-q0[...,1]+S*1.5)%S-S/2)/90*tl[...,1]
ck=cracks(11,2);h=bev*(.60+.16*ids+.10*rel)+.16*fbm(20)*bev+.07*fbm(1.6)-.30*ck*bev;L.append((np.clip(h,0,1),np.clip(.25+.55*ids+.35*(fbm(9)-.5),0,1),1-np.clip((ed-1.6)/3.4,0,1)))
# 2 earth, moss and small stones
m=fbm(18);peb=np.zeros((S,S))
for _ in range(190):
    x,y=random.random()*S,random.random()*S;r=random.uniform(3,11);dx=(X-x+S*1.5)%S-S/2;dy=(Y-y+S*1.5)%S-S/2;peb=np.maximum(peb,np.clip(1-(dx*dx+dy*dy*1.4)/r**2,0,1)**.5*(r/11))
tuft=n01(bl(rng.random((S,S)),.8,3.2));L.append((np.clip(.30*m+.25*tuft+.6*peb,0,1),np.clip(fbm(7)*.7+.3*tuft,0,1),np.clip(peb*3,0,1)))
# 3 boards
bw=S/4;b=(X//bw).astype(int);u=(X%bw)/bw;off=np.array([.1,.62,.35,.85])[b]*S;yy=(Y+off)%S;sh=np.array([.3,.7,.45,.9])[b];gr=n01(warp(n01(bl(rng.random((S,S)),1.0,46)),(fbm(40,80)-.5)*50,0));gr2=n01(bl(rng.random((S,S)),.6,20));kn=np.zeros((S,S))
seam=np.clip(np.minimum(u,1-u)*bw/3.2,0,1)*np.clip(np.minimum(yy,S-yy)/3.0,0,1);L.append((np.clip(seam*(.55+.25*gr+.16*gr2),0,1),np.clip(.25*sh+.5*gr+.25*gr2,0,1),1-seam))
# 4 plaster
c=cracks(16,3);st=np.clip((fbm(40,16)-.5)*2.4,0,1);L.append((np.clip(.6+.22*fbm(12)+.1*fbm(1.5)-.6*c,0,1),np.clip(1-.5*st-.4*c,0,1),c))
# 5 thatch
t=n01(bl(rng.random((S,S)),1.1,30));ly=(Y%(S/6))/(S/6);L.append((np.clip(.55*t+.45*ly,0,1),np.clip(.6*n01(bl(rng.random((S,S)),1.6,22))+.4*ly,0,1),1-np.clip(ly*7,0,1)))
# 6 pan tiles
kx,ky=S/8,S/6;row=(Y//ky).astype(int);ux=((X%kx)/kx);uy=(Y%ky)/ky;wv=.5+.5*np.sin(ux*T);rr=rng.random((6,8))[row%6,(X//kx).astype(int)%8];L.append((np.clip(.55*wv*(.75+.25*uy)+.30*uy+.08*fbm(3),0,1),np.clip(.3+.5*rr+.3*(fbm(12)-.5),0,1),1-np.clip(uy*9,0,1)))
# 7 painted wood, chipped
gr=n01(bl(rng.random((S,S)),.8,34));ch=np.clip((fbm(8,34)*.75+.25*gr-.60)*9,0,1);L.append((np.clip(.65+.12*gr+.05*fbm(2)-.35*ch*(.6+.4*gr),0,1),np.clip(.55+.45*fbm(14,30),0,1),ch))
o=np.zeros((S*2,S*4,3),'u1')
for i,l in enumerate(L):
    for k in range(3): o[i//4*S:i//4*S+S,i%4*S:i%4*S+S,k]=np.clip(l[k]*255,0,255)
Image.fromarray(np.concatenate([o[:,:,k] for k in range(3)],0)).convert('RGB').save(sys.argv[1],quality=70);Image.fromarray(np.concatenate([o[:,:,0],o[:,:,1]],1)).resize((1800,450)).save('/tmp/work/env.jpg')
