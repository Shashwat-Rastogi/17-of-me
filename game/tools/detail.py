# tiling surface sheets: R height, G first pattern, B second pattern / roughness. python3 tools/detail.py out.webp  (4x2 cells of 512)
import sys,math,random
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import gaussian_filter
S=512;rng=np.random.default_rng(5);random.seed(5)
def g(a,s): return gaussian_filter(a,s,mode='wrap')
def n01(a): return (a-a.min())/(a.max()-a.min())
def fbm(sx,sy=None): 
    sy=sy or sx;o=0
    for k in range(4): o=o+n01(gaussian_filter(rng.random((S,S)),(max(.4,sy/2**k),max(.4,sx/2**k)),mode='wrap'))/2**k
    return n01(o)
Y,X=np.mgrid[0:S,0:S]
class Tile:
    def __init__(s,k=2): s.k=k;s.im=Image.new('L',(S*k,S*k),0);s.d=ImageDraw.Draw(s.im)
    def wrap(s,f):
        for a in(-1,0,1):
            for b in(-1,0,1): f(lambda x,y:((x+a*S)*s.k,(y+b*S)*s.k))
    def poly(s,P,v=255): s.wrap(lambda T:s.d.polygon([T(*p) for p in P],fill=v))
    def line(s,P,w,v=255):
        def f(T):
            s.d.line([T(*p) for p in P],fill=v,width=max(1,int(w*s.k)),joint='curve')
        s.wrap(f)
    def dot(s,x,y,r,v=255): s.wrap(lambda T:s.d.ellipse((*T(x-r,y-r),*T(x+r,y+r)),fill=v))
    def out(s): return np.asarray(s.im.resize((S,S),Image.LANCZOS),'f4')/255
L=[]
# 0 plain cloth: a real over-under weave
u,v=X*2*np.pi/8,Y*2*np.pi/8;w=np.where(((X//4)+(Y//4))%2==0,np.abs(np.sin(u/2*1))*.9+.1,np.abs(np.sin(v/2*1))*.75);w=g(w,.7)*(.8+.4*fbm(26,3))*(.8+.4*fbm(3,26));L.append((n01(w),fbm(40),fbm(18)))
# 1 kimono: lilies, plum blossom, small gold dots
A,B=Tile(),Tile()
def flower(cx,cy,r,rot):
    for k in range(6):
        a=rot+k*math.tau/6;P=[]
        for i in range(13):
            t=i/12;q=r*t;wd=r*.20*math.sin(math.pi*min(1,t*1.02))**.8;b=a+.55*t*t;P.append((cx+math.cos(b)*q,cy+math.sin(b)*q,wd,b))
        A.poly([(x-math.sin(b)*w,y+math.cos(b)*w) for x,y,w,b in P]+[(x+math.sin(b)*w,y-math.cos(b)*w) for x,y,w,b in P[::-1]]);B.line([(x,y) for x,y,_,_ in P[2:10]],1.4)
    for k in range(7): a=rot+.3+k*math.tau/7;x,y=cx+math.cos(a)*r*.62,cy+math.sin(a)*r*.62;B.line([(cx,cy),(x,y)],1.2);B.dot(x,y,3.2)
def plum(cx,cy,r,rot):
    for k in range(5): a=rot+k*math.tau/5;B.dot(cx+math.cos(a)*r*.62,cy+math.sin(a)*r*.62,r*.46)
    A.dot(cx,cy,r*.24)
for x,y,r in((110,120,78),(370,70,58),(290,300,84),(70,390,60),(460,420,66)): flower(x,y,r,random.random()*6)
for x,y,r in((230,150,24),(440,215,28),(170,270,22),(180,470,28),(350,440,22),(20,250,20),(500,320,18),(270,20,18)): plum(x,y,r,random.random()*6)
for _ in range(26): B.dot(random.random()*S,random.random()*S,random.uniform(2,4.5))
dye=.82+.18*fbm(12);L.append((L[0][0],A.out()*dye,B.out()*dye))
# 2 hair strands (run up and down)
h=n01(.6*n01(gaussian_filter(rng.random((S,S)),(60,.7),mode='wrap'))+.4*n01(gaussian_filter(rng.random((S,S)),(90,2.2),mode='wrap')));L.append((h,h,fbm(30)))
# 3 skin
p=n01(g(rng.random((S,S)),1.3));L.append((n01(p*.7+.5*fbm(8)),fbm(34),fbm(50)))
# 4 porcelain painting in cobalt: waves, cloud line, peony, vine
C=Tile(3)
for r in range(0,9):
    for k in range(0,8):
        cx=k*64+(r%2)*32;cy=r*21+330
        if not(300<cy<500): continue
        C.poly([(cx+math.cos(a/20*math.pi)*32,cy-math.sin(a/20*math.pi)*32) for a in range(21)],0)
        for q,wd in((31,2.6),(23,1.8),(15,1.6),(7,1.4)): C.line([(cx+math.cos(a/20*math.pi)*q,cy-math.sin(a/20*math.pi)*q) for a in range(21)],wd,235)
C.poly([(0,498),(S,498),(S,S+1),(0,S+1)],0)
for yy in(504,): C.line([(x,yy+2*math.sin(x/S*math.tau*4)) for x in range(-4,S+5,4)],3.5,255)
C.line([(x,294+4*math.sin(x/S*math.tau*3)) for x in range(-4,S+5,4)],3.5,255)
def peony(cx,cy,r):
    for ring,n,k in((1.,9,.42),(.68,7,.36),(.38,5,.26)):
        for i in range(n):
            a=i*math.tau/n+ring*2;x,y=cx+math.cos(a)*r*ring*.7,cy+math.sin(a)*r*ring*.7;P=[(x+math.cos(b/16*math.tau)*r*k*(1+.12*math.sin(b*2.4)),y+math.sin(b/16*math.tau)*r*k*(1+.12*math.cos(b*2.1))) for b in range(17)];C.poly(P,int(70+70*ring));C.line(P,2.0,245)
    C.dot(cx,cy,r*.13,250)
def vine(P0):
    C.line(P0,2.4,230)
    for i in range(3,len(P0)-2,5):
        x,y=P0[i];a=math.atan2(P0[i+1][1]-y,P0[i+1][0]-x)+(1.0 if i%2 else -1.0);Q=[];R=[]
        for t in range(11): t/=10;w=9*math.sin(math.pi*t);bx,by=x+math.cos(a)*34*t,y+math.sin(a)*34*t;Q.append((bx-math.sin(a)*w,by+math.cos(a)*w));R.append((bx+math.sin(a)*w,by-math.cos(a)*w))
        C.poly(Q+R[::-1],170);C.line([(x,y),(x+math.cos(a)*32,y+math.sin(a)*32)],1.4,250)
vine([(x,150+46*math.sin(x/S*math.tau*2)) for x in range(0,S+1,12)])
peony(128,92,62);peony(384,205,58);
for x,y in((250,60),(300,110),(40,230),(230,250),(470,80)): C.dot(x,y,5,200);C.line([(x+9*math.cos(a/12*math.tau),y+9*math.sin(a/12*math.tau)) for a in range(13)],1.4,200)
c=C.out();c=np.clip(c*(.78+.45*fbm(9))+.10*g(c,5),0,1);L.append((fbm(60),c,fbm(24)))
# 5 lacquer: fine scratches, worn patches
D=Tile()
for _ in range(210): x,y=random.random()*S,random.random()*S;a=random.gauss(.5,.5);l=random.uniform(8,60);D.line([(x,y),(x+math.cos(a)*l,y+math.sin(a)*l)],random.choice((.6,.6,1.1)),random.randint(60,220))
sc=D.out();L.append((n01(fbm(16)*.5-sc*.7),np.clip((fbm(22)-.55)*4,0,1),np.clip(sc+.5*fbm(10),0,1)))
# 6 straw, rope, bark-like fibres
t=n01(gaussian_filter(rng.random((S,S)),(26,1.4),mode='wrap'));k=np.sin((X+6*np.sin(Y*math.tau/S*4))*math.tau/S*20)*.5+.5;L.append((n01(t*.75+k*.35),t,fbm(20)))
# 7 village cloth: small woven crosses and stripes
E=Tile()
for a in range(8):
    for b in range(8):
        x,y=a*64+(b%2)*32+16,b*64+32;E.line([(x-9,y),(x+9,y)],4,200);E.line([(x,y-9),(x,y+9)],4,200)
st=((X//10)%6==0)*1.;L.append((L[0][0],E.out()*(.7+.3*fbm(3)),st*(.6+.4*fbm(4))))
o=np.zeros((S*2,S*4,3),'u1')
for i,l in enumerate(L):
    for ch in range(3): o[i//4*S:i//4*S+S,i%4*S:i%4*S+S,ch]=np.clip(l[ch]*255,0,255)
# three grey sheets stacked, so the channels do not bleed into each other
Image.fromarray(np.concatenate([o[:,:,k] for k in range(3)],0)).convert('RGB').save(sys.argv[1],quality=74)
