# Second generation characters: every garment, head and hand is a smooth solid (signed distance field -> mesh),
# skinned with smooth weights to the CC0 Quaternius skeleton. Armour plates reuse tools/build_chars.py helpers.
# python3 tools/chars2.py $Q /tmp/work name...
import sys,os
_src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'build_chars.py')).read().split("for n in (sys.argv[3:]")[0]
exec(_src)
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
from scipy.sparse import coo_matrix,diags
B={b.name:tuple(arm.matrix_world@b.head_local) for b in arm.data.bones}
CLOTH,PATT,SKIN,FACE,HAIR,PORC,LACQ,STRAW,LEATH,GOLD,METAL=[k/10 for k in range(11)]
# ------------------------------------------------------------ solids
class Sdf:
    def __init__(s,lo,hi,h):
        s.lo=np.array(lo,'f4');s.h=h;n=[int(np.ceil((b-a)/h))+1 for a,b in zip(lo,hi)];s.n=n
        s.X=(lo[0]+np.arange(n[0])*h).astype('f4')[:,None,None];s.Y=(lo[1]+np.arange(n[1])*h).astype('f4')[None,:,None];s.Z=(lo[2]+np.arange(n[2])*h).astype('f4')[None,None,:]
        s.d=np.full(n,1.,'f4')
    @staticmethod
    def smin(a,b,k):
        if k<=0: return np.minimum(a,b)
        q=np.clip(k-np.abs(a-b),0,None)/k; return np.minimum(a,b)-q*q*k*.25
    def put(s,e,k=0.,op='+'):
        if op=='+': s.d=s.smin(s.d,e,k)
        elif op=='-': s.d=-s.smin(-s.d,e,k)
        else: s.d=-s.smin(-s.d,-e,k)
        return s
    def ell(s,c,r,k=0.,op='+',rx=0.,ry=0.,rz=0.):
        x,y,z=s.X-c[0],s.Y-c[1],s.Z-c[2]
        if rx: x,y,z=x,y*math.cos(rx)+z*math.sin(rx),-y*math.sin(rx)+z*math.cos(rx)
        if ry: x,z=x*math.cos(ry)-z*math.sin(ry),x*math.sin(ry)+z*math.cos(ry)
        if rz: x,y=x*math.cos(rz)+y*math.sin(rz),-x*math.sin(rz)+y*math.cos(rz)
        a=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2); b=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)
        return s.put(a*(a-1)/np.maximum(b,1e-6),k,op)
    def capd(s,a,b,ra,rb,sy=1.,sz=1.):
        a=np.array(a,'f4');b=np.array(b,'f4');q=np.array([1,1/sy,1/sz],'f4');A=a*q;D=(b-a)*q;L=float(D@D) or 1e-9
        x,y,z=s.X-A[0],s.Y/sy-A[1],s.Z/sz-A[2];t=np.clip((x*D[0]+y*D[1]+z*D[2])/L,0,1)
        return (np.sqrt((x-D[0]*t)**2+(y-D[1]*t)**2+(z-D[2]*t)**2)-(ra+(rb-ra)*t))*min(1,sy,sz)
    def cap(s,a,b,ra,rb=None,k=0.,op='+',sy=1.,sz=1.): return s.put(s.capd(a,b,ra,ra if rb is None else rb,sy,sz),k,op)
    def plane(s,ax,v,sg,k=0.):  # keep the side where sg*(coord-v)<0
        return s.put(np.broadcast_to(sg*((s.X,s.Y,s.Z)[ax]-v),s.n),k,'&')
    def at(s,p): 
        p=(np.asarray(p,'f4')-s.lo)/s.h; return map_coordinates(s.d,p.T,order=1,mode='nearest')
    def grad(s,p,e=None):
        e=e or s.h; p=np.asarray(p,'f4');g=np.stack([s.at(p+np.eye(3,dtype='f4')[i]*e)-s.at(p-np.eye(3,dtype='f4')[i]*e) for i in range(3)],1); return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
    def mesh(s,ratio):
        s.d[0]=s.d[-1]=np.maximum(s.d[0],.5);s.d[:,0]=s.d[:,-1]=.5;s.d[:,:,0]=s.d[:,:,-1]=.5
        v,f,_,_=marching_cubes(s.d,0.,step_size=1); v=v*s.h+s.lo
        m=bpy.data.meshes.new('t');m.from_pydata(v.tolist(),[],f[:,::-1].tolist());o=bpy.data.objects.new('t',m);bpy.context.scene.collection.objects.link(o)
        md=o.modifiers.new('d','DECIMATE');md.ratio=min(1.,ratio/len(f)) if ratio>1 else ratio;ev=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        V=np.array([x.co[:] for x in ev.vertices],'f4');F=[tuple(p.vertices) for p in ev.polygons];bpy.data.objects.remove(o)
        # settle back on the surface, take exact normals
        for _ in range(2): V=V-s.grad(V)*np.clip(s.at(V),-s.h,s.h)[:,None]
        N=s.grad(V); a,b,c=[np.array([t[i] for t in F]) for i in range(3)]
        if np.mean(np.einsum('ij,ij->i',np.cross(V[b]-V[a],V[c]-V[a]),N[a]))<0: F=[t[::-1] for t in F]
        return V,F,N
SEG={k:(B[k],B[e]) for k,e in [('pelvis','spine_01'),('spine_01','spine_02'),('spine_02','spine_03'),('spine_03','neck_01'),('neck_01','Head')]}
SEG['Head']=(B['Head'],(0,0,1.80))
for q in 'lr':
    for a,b in [('clavicle_','upperarm_'),('upperarm_','lowerarm_'),('lowerarm_','hand_'),('thigh_','calf_'),('calf_','foot_'),('foot_','ball_')]: SEG[a+q]=(B[a+q],B[b+q])
    SEG['hand_'+q]=(B['hand_'+q],tuple((np.array(B['index_01_'+q])+np.array(B['pinky_01_'+q]))/2)); SEG['ball_'+q]=(B['ball_'+q],B['ball_leaf_'+q])
    for f in('index','middle','ring','pinky','thumb'):
        for i in(1,2,3): SEG[f'{f}_0{i}_{q}']=(B[f'{f}_0{i}_{q}'],B[f'{f}_0{i+1}_{q}' if i<3 else f'{f}_04_leaf_{q}'])
def weights(V,F,bones,soft,it=6):
    V=np.asarray(V);D=[]
    for b in bones:
        a,e=[np.array(q,'f4') for q in SEG[b]];d=e-a;t=np.clip((V-a)@d/(d@d),0,1);D.append(np.linalg.norm(V-a-t[:,None]*d,axis=1))
    D=np.stack(D,1);W=np.exp(-(D-D.min(1,keepdims=True))/soft);W/=W.sum(1,keepdims=True)
    if it:
        n=len(V);I=np.array([(f[i],f[(i+1)%len(f)]) for f in F for i in range(len(f))]);A=coo_matrix((np.ones(len(I)),(I[:,0],I[:,1])),shape=(n,n)).tocsr();A=((A+A.T)>0).astype('f4');dg=np.asarray(A.sum(1)).ravel();A=diags(1/np.maximum(dg,1))@A
        for _ in range(it): W=.5*W+.5*(A@W)
    return [{b:float(x) for b,x in zip(bones,w) if x>.004} for w in W]
class Ch(Char):
    def __init__(s): super().__init__();s.nn={}
    def solid(s,sdf,ratio,col,mat,rough,w,noao=False):
        V,F,N=sdf.mesh(ratio);b=len(s.v);W=w(V,F) if callable(w) else w
        s.add([tuple(v) for v in V],F,col,(mat,rough),'root',noao)
        for i in range(len(V)): s.nn[b+i]=N[i]; s.w[b+i]=W[i] if isinstance(W,list) else {W:1.}
        return V
def noise(p,s=1.): # cheap smooth 3D noise
    x,y,z=p[0]*s,p[1]*s,p[2]*s
    return (np.sin(x+1.7*np.sin(y*.8+z*.6))*np.sin(y*1.1+1.3*np.sin(z*.9+x*.5)+2)+np.sin(z*1.2+1.5*np.sin(x*.7+y*1.1)+4)*np.sin(x*.6+y*.9+1))*.5
def fin2(ch,name,flat=1.):
    # normals: exact for solids, area weighted for plates
    N=[Vector((0,0,0)) for _ in ch.v]
    for f in ch.f:
        a,b,c=ch.v[f[0]],ch.v[f[1]],ch.v[f[2]];n=(b-a).cross(c-a)
        if len(f)==4: n+=(c-a).cross(ch.v[f[3]]-a)
        for i in f: N[i]+=n
    for i,n in ch.nn.items(): N[i]=Vector(n.tolist())
    ch.N2=N; finish2(ch,name)
def finish2(ch,name):
    V=ch.v;bv=BVHTree.FromPolygons([tuple(v) for v in V],ch.f);random.seed(3);dirs=[]
    while len(dirs)<22:
        d=Vector([random.uniform(-1,1) for _ in range(3)])
        if .1<d.length<1: dirs.append(d.normalized())
    ao=[];N=[]
    for i,(p,n) in enumerate(zip(V,ch.N2)):
        n=n.normalized() if n.length>1e-12 else Vector((0,0,1));N.append(n)
        if i in ch.noao: ao.append(1.);continue
        h=t=0
        for d in dirs:
            k=d.dot(n)
            if k<0: d=-d;k=-k
            t+=k;r=bv.ray_cast(p+n*.004+d*.002,d,.16)
            if r[0] is not None: h+=k*(1-r[3]/.16)**.7
        ao.append(1-.62*h/t)
    names=json.load(open(OUT+'/joints.json'));J=[];W=[]
    for w in ch.w:
        it=sorted(((v,k) for k,v in w.items() if v>1e-4),reverse=True)[:4];s=sum(v for v,_ in it) or 1;it+=[(0,'root')]*(4-len(it));J+=[names.index(k) for _,k in it];W+=[v/s for v,_ in it]
    T=[]
    for f in ch.f:
        for k in range(1,len(f)-1): T+=[f[0],f[k],f[k+1]]
    g=lambda L:[x for v in L for x in(v[0],v[2],-v[1])]
    data=dict(pos=np.array(g(V),'f4'),nor=np.array(g(N),'f4'),col=np.array([x*a for c,a in zip(ch.c,ao) for x in c],'f4'),uv=np.array(ch.m,'f4').ravel(),j=np.array(J,'u2'),w=np.array(W,'f4'),idx=np.array(T,'u4'))
    if ch.__dict__.get('mo'):
        D=np.zeros((len(V),len(MORPHS),3),'f4')
        for i,d in ch.mo.items(): D[i]=d
        for k in range(len(MORPHS)): data['m%d'%k]=np.stack([D[:,k,0],D[:,k,2],-D[:,k,1]],1).ravel()
    man={};blob=b''
    for k,a in data.items(): man[k]=[len(blob),a.size,a.dtype.str];blob+=a.tobytes();blob+=b'\0'*(-len(blob)%4)
    open(f'{OUT}/{name}.bin','wb').write(blob);json.dump(man,open(f'{OUT}/{name}.json','w'));print(name,'verts',len(V),'tris',len(T)//3,flush=True)
from mathutils.kdtree import KDTree
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'heads.py')).read())
# ------------------------------------------------------------ parts
def head(c,skin,young=0,old=0,fat=0.,tris=7000,neck=1.):
    s=Sdf((-.115,-.135,1.40),(.115,.15,1.83),.003)
    s.ell((0,.018,1.712),(.077,.097,.087)); s.ell((0,-.018,1.648),(.060+.009*young+.008*fat,.070+.004*young,.088-.012*young),.035)
    s.ell((0,-.056,1.572+.012*young),(.021+.004*fat-.004*young,.022,.017),.032)              # chin
    for q in(-1,1):
        s.cap((q*.052,.0,1.625),(q*(.020+.008*young),-.050,1.572+.013*young),.017+.006*fat+.006*young,.013+.007*young,.03)      # jaw
        s.ell((q*(.038),-.050,1.628+.004*young),(.022+.009*young,.024+.003*young,.021+.007*young),.022+.014*young)             # cheek
        s.cap((q*.014,-.083,1.678),(q*.046,-.068,1.680),.0075-.003*young,.006,.012)            # brow
        s.ell((q*.030,-.098,1.655),(.019,.013-.0045*young,.013),.014,'-')                                 # socket
        s.ell((q*.077,.012,1.655),(.0085,.020,.029),.006,rz=q*.35); s.ell((q*.087,.007,1.657),(.007,.012,.018),.004,'-') # ear
        s.ell((q*.0075,-.098,1.6265+.004*young),(.0060,.0075,.0055),.005)                     # nostril
    L=1-young*.45
    s.cap((0,-.080,1.668-.012*young),(0,-.092-.010*L+.002*young,1.632+.004*young),.0050,.0070-.0015*young,.012)      # nose
    Q_=.0045*young
    s.cap((-.015,-.0820+Q_,1.601),(.015,-.0820+Q_,1.601),.0042,.0042,.007+Q_,sy=1.3); s.cap((-.012,-.0815+Q_,1.592),(.012,-.0815+Q_,1.592),.0046,.0046,.007+Q_) # lips
    s.cap((-.024,-.086,1.5965),(.024,-.086,1.5965),.0016,.0016,.004,'-')
    if old:
        for q in(-1,1): s.cap((q*.019,-.092,1.628),(q*.030,-.080,1.596),.002,.002,.006,'-'); s.cap((q*.02,-.095,1.640),(q*.040,-.080,1.636),.0018,.0018,.006,'-')
    s.cap((0,.022,1.40),(0,.012,1.60),.047*neck,.043*neck,.022)
    def w(V,F): return weights(V,F,['Head','neck_01','spine_03'],.012,10)
    def col(i,p):
        k=math.exp(-((abs(p.x)-.040)/.016)**2-((p.z-1.622)/.014)**2)*(.35+.3*young)*(p.y<-.03); e=.18 if p.z<1.575 and p.y>-.05 else 0
        return tuple(x*(1-e)*(1+k*y) for x,y in zip(skin,(.10,-.38,-.40)))
    c.solid(s,tris,col,FACE,.52,w); return s
FN=[('index',.0093,.0070),('middle',.0096,.0072),('ring',.0090,.0068),('pinky',.0078,.0060)]
def hands(c,skin,x0=.56,mat=SKIN,rough=.55,fat=1.,tris=1900,arm=1.):
    for q,sg in(('l',1),('r',-1)):
        lo,hi=(x0-.02,-.045 if x0>.4 else -.06,1.34),(1.0,.145 if x0>.4 else .17,1.485 if x0>.4 else 1.55)
        s=Sdf(lo if sg>0 else(-hi[0],lo[1],lo[2]),hi if sg>0 else(-lo[0],hi[1],hi[2]),.0026)
        wr=B['hand_'+q]; 
        if x0<.40: s.cap((sg*x0,.060,1.440),(sg*.36,.062,1.440),.050*arm,.054*arm); s.cap((sg*.36,.062,1.440),(sg*.47,.068,1.441),.054*arm,.037*arm,.02); s.cap((sg*.46,.068,1.441),(sg*.56,.066,1.441),.036*arm,.043*arm,.02); s.cap((sg*.56,.066,1.441),wr,.043*arm,.0235*fat,.02,sz=.92)
        else: s.cap((sg*x0,.067,1.441),wr,.034*fat*arm,.0235*fat,sz=.92)
        for f,r0,r1 in FN:
            P=[B[f'{f}_01_{q}'],B[f'{f}_02_{q}'],B[f'{f}_03_{q}'],B[f'{f}_04_leaf_{q}']]
            s.cap(tuple(np.array(wr)*.75+np.array(P[0])*.25),P[0],.0150*fat,r0*1.18*fat,.014)
            s.put(s.smin(s.smin(s.capd(P[0],P[1],r0*fat,r0*.94*fat),s.capd(P[1],P[2],r0*.94*fat,(r0+r1)/2*fat),.003),s.capd(P[2],P[3],(r0+r1)/2*fat,r1*.9*fat),.003),.005)
        P=[B[f'thumb_0{i}_{q}'] for i in(1,2,3)]+[B['thumb_04_leaf_'+q]]
        s.cap(wr,P[0],.018*fat,.0145*fat,.016); s.cap(P[0],P[1],.0145*fat,.0110*fat,.010); s.cap(P[1],P[2],.0108*fat,.0098*fat,.004); s.cap(P[2],P[3],.0098*fat,.0072*fat,.003)
        bn=(['upperarm_'+q] if x0<.40 else [])+['lowerarm_'+q,'hand_'+q]+[f'{f}_0{i}_{q}' for f in('index','middle','ring','pinky','thumb') for i in(1,2,3)]
        c.solid(s,tris,skin,mat,rough,lambda V,F:weights(V,F,bn,.0035 if x0>.4 else .010,2 if x0>.4 else 5))
UP=['pelvis','spine_01','spine_02','spine_03','neck_01']
ARM=['clavicle_l','upperarm_l','lowerarm_l','clavicle_r','upperarm_r','lowerarm_r']
def robe(c,col,mat=CLOTH,rough=.9,sl=.60,r1=.092,fat=1.,tris=9000,drop=.03,fold=1.,bot=.93,chest=1.,fn=None):
    s=Sdf((-sl-.03,-.24*fat,bot-.02),(sl+.03,.26*fat,1.56),.0062)
    s.cap((0,.030,.94),(0,.016,1.17),.142*fat,.128*fat,sy=.80); s.cap((0,.016,1.17),(0,.014,1.36),.128*fat,.147*chest,.05,sy=.76)
    s.cap((-.130*chest,.036,1.418),(.130*chest,.036,1.418),.062*chest,.062*chest,.05,sy=1.05)
    for q in(-1,1): s.cap((q*.040,.022,1.500),(q*.150,.040,1.442),.040,.040,.05)
    for q in(-1,1):
        s.cap((q*.15,.050,1.426),(q*.40,.066,1.436),.064*chest,.070,.05); s.cap((q*.38,.066,1.434),(q*(sl+.06),.066,1.441-drop),.074,r1*1.02,.03,sz=1.05)
    X,Y,Z=np.broadcast_arrays(s.X,s.Y,s.Z); ax=np.abs(X); sv=np.clip((ax-.17)/.1,0,1)
    f=(noise((X,Y,Z),26)*.45+np.sin(ax*62+9*Z+5*np.sin(Y*20+X*8))*.55)*sv+(1-sv)*(np.sin(Z*46+ax*30+4*np.sin(X*17+1))*.35+noise((X,Y,Z*.5),30)*.6)
    s.d+=(.0042*fold*f*np.clip((sl-.05-ax)/.08,0,1)).astype('f4')
    s.cap((0,.010,1.45),(0,-.004,1.62),.0520,.060,.010,'-')
    for q in(-1,1):
        s.plane(0,q*sl,q,.006); s.cap((q*(sl-.085),.066,1.441-drop*.85),(q*(sl+.08),.066,1.441-drop),r1*.60,r1*.90,.004,'-',sz=1.05)
    s.plane(2,bot,-1,.004)
    if fn: fn(s)
    c.solid(s,tris,col,mat,rough,lambda V,F:weights(V,F,UP+ARM,.030,8)); s.fat=fat; return s
def surf(s,o,d,off=0.,far=.4):
    """walk out from o along d to the outer skin of the solid"""
    o=np.array(o,'f4');d=np.array(d,'f4');d/=np.linalg.norm(d);t=np.linspace(0,far,240);v=s.at(o+t[:,None]*d);k=np.where(v<0)[0];r=0
    if len(k): j=np.where(np.diff(k)>1)[0];r=t[k[j[0]] if len(j) else k[-1]]
    return Vector((o+d*(r+off)).tolist())
def ring(c,s,z0,z1,col,mat,rough,off=.010,n=56,m=8,w=None,bul=.006,cy=.02,fold=0.,noao=False):
    G=[[None]*(m) for _ in range(n)]
    for i in range(n):
        a=TAU*i/n
        for j in range(m):
            v=j/(m-1);e=(1 if 0<j<m-1 else -1.2);G[i][j]=surf(s,(0,cy,z0+(z1-z0)*v),(math.cos(a),math.sin(a),0),off*(1 if e>0 else .1)+bul*math.sin(math.pi*v)+fold*math.sin(v*14+a*3))
    c.grid(lambda u,v:G[int(round(u*n))%n][int(round(v*(m-1)))],n,m,col,(mat,rough),w or (lambda p:wtor(p)),True,z1<z0,noao)
def band(c,s,pts,wd,th,col,mat,rough,w,n=26,cy=.015,axis=None,fl=False):
    """a flat strip lying on the solid; pts are (x,z,front) guide points"""
    pts=[np.array(p,'f4') for p in pts];P=[];K=len(pts)-1
    for i in range(n+1):
        t=i/n*K;k=min(K-1,int(t));f=t-k;p0,p1,p2,p3=pts[max(0,k-1)],pts[k],pts[k+1],pts[min(K,k+2)];q=.5*((2*p1)+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f**3);P.append(q)
    C=[];
    for q in P:
        o=(q[0]*.35,cy,q[2]);C.append(np.array(surf(s,o,(q[0]*.65+1e-4,q[1],0.),0)))
    C=np.array(C);N=s.grad(C,.008);T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);S_=np.cross(T,N);S_/=np.linalg.norm(S_,axis=1,keepdims=True)
    pr=[(-1,-.004),(-1,th*.8),(-.7,th),(.7,th),(1,th*.8),(1,-.004)]
    c.grid(lambda u,v:Vector((C[int(round(v*n))]+S_[int(round(v*n))]*pr[int(round(u*5))][0]*wd*.5+N[int(round(v*n))]*pr[int(round(u*5))][1]).tolist()),6,n+1,col,(mat,rough),w,False,fl)
SKC=(0,.018,1.712)
def lock(c,P,w,th,col,rough=.42,bone='Head',n=9,side=None,ctr=SKC,tip=.12,wf=None):
    """one tapered, curved lock of hair"""
    P=[np.array(p,'f4') for p in P];K=len(P)-1;C=[]
    for i in range(n):
        t=i/(n-1)*K;k=min(K-1,int(t));f=t-k;a,b,d,e=P[max(0,k-1)],P[k],P[k+1],P[min(K,k+2)];C.append(.5*((2*b)+(d-a)*f+(2*a-5*b+4*d-e)*f*f+(3*b-a-3*d+e)*f**3))
    C=np.array(C);T=np.gradient(C,axis=0);T/=np.maximum(np.linalg.norm(T,axis=1,keepdims=True),1e-6);O=C-np.array(ctr);O[:,2]*=.35;O-=T*np.sum(O*T,1,keepdims=True);O/=np.maximum(np.linalg.norm(O,axis=1,keepdims=True),1e-6);S_=np.cross(T,O)
    pr=[(-1,-.35),(-.55,.62),(0,1.),(.55,.62),(1,-.35),(0,-.6)];j=random.uniform(.78,1.25)
    vs=[];cs=[]
    for i in range(n):
        t=i/(n-1);q=w*(min(1,.55+t*2.2))*max(tip,(1-max(0,t-.45)/.55)**.75);tt=th*(1-.6*t)
        for a,b in pr: vs.append(tuple(C[i]+S_[i]*a*q*.5+O[i]*b*tt))
        cs+=[tuple(x*j*(.62+.5*math.sin(math.pi*min(1,t*1.25))) for x in col)]*6
    fs=[(i*6+k,i*6+(k+1)%6,i*6+6+(k+1)%6,i*6+6+k) for i in range(n-1) for k in range(6)]+[tuple(range(6))[::-1],tuple(range(n*6-6,n*6))]
    A,D,E=[np.array(vs[k]) for k in fs[2][:3]]
    if np.dot(np.cross(D-A,E-A),O[0])<0: fs=[f[::-1] for f in fs]
    c.add(vs,fs,lambda i,p:cs[i],(HAIR,rough),wf or bone)
def sk(th,ph,k=1.,R_=(.0835,.1035,.094)):
    """point on the skull: th around (0 = face), ph from the crown"""
    r=math.sin(ph);z=math.cos(ph)*R_[2]
    if ph>1.5: r=math.sin(1.5)*(1-.07*(ph-1.5)**1.5);z=math.cos(1.5)*R_[2]-(ph-1.5)*.074
    return (SKC[0]+math.sin(th)*r*R_[0]*k,SKC[1]-math.cos(th)*r*R_[1]*k,SKC[2]+z*k)
def scalp(c,col,line,back=1.93,R_=1.0,rough=.5,nu=64,nv=12):
    """a close cap under the locks; line(th)=how far down it comes"""
    c.grid(lambda u,v:sk(TAU*u,.02+(line(TAU*u) )*v,R_*(.985 if v>.96 else 1.)),nu,nv,tuple(x*.75 for x in col),(HAIR,rough),'Head',True,True)
def feet(c,col,sole,strap,fat=1.):
    for q,sg in(('l',1),('r',-1)):
        x=sg*.089;s=Sdf((x-.075,-.235,-.01),(x+.075,.12,.24),.0042)
        s.cap((x,.036,.24),(x,.040,.09),.043*fat,.036*fat); s.cap((x,.062,.040),(x,-.09,.034),.036,.040,.03,sy=1,sz=.9); s.cap((x-sg*.012,-.09,.028),(x-sg*.012,-.175,.022),.026,.021,.02,sz=.85); s.cap((x+sg*.016,-.085,.024),(x+sg*.014,-.150,.020),.026,.020,.015,sz=.8)
        s.plane(2,.006,-1,.004); c.solid(s,1300,col,CLOTH,.9,lambda V,F:weights(V,F,['calf_'+q,'foot_'+q,'ball_'+q],.02,3))
        def so(u,v):
            a=TAU*u;return (x+math.cos(a)*(.044-.004*math.sin(a))*(1 if v<.5 else 1.03),-.055+math.sin(a)*.136,-.012+.020*v)
        wf=lambda p:{'foot_'+q:smooth(-.13,-.09,p.y),'ball_'+q:1-smooth(-.13,-.09,p.y)}
        c.grid(so,28,3,sole,(STRAW,.95),wf,True); c.add([so(k/28,1) for k in range(28)],[tuple(range(28))],sole,(STRAW,.95),wf)
        for e in(-1,1): c.tube([(x-sg*.004,-.135,.052),(x+e*.030,-.085,.066),(x+e*.044,-.03,.040),(x+e*.044,.01,.014)],.0058,6,strap,(CLOTH,.85),wf)
def hakama(c,col,col2,fat=1.,hem=.10,r1=.155,n=9,tris=8000,rough=.92,obi=1.0):
    s=Sdf((-.33*fat,-.25*fat,hem-.03),(.33*fat,.29*fat,1.10),.0068)
    for q in(-1,1): s.cap((q*.070,.022,1.00),(q*.115,.030,hem-.05),.108*fat,r1*fat,.05,sy=1.0)
    s.cap((0,.028,1.06),(0,.026,.86),.120*fat,.150*fat,.05,sy=.86)
    X,Y,Z=np.broadcast_arrays(s.X,s.Y,s.Z);ax=np.where(X>0,X-.10,X+.10);an=np.arctan2(Y-.026,ax);k=np.clip((1.0-Z)/.25,0,1);s.d+=(k*(.0085*np.sin(an*n+np.sin(Z*7)*.5)+.0035*noise((X,Y,Z*.35),22))).astype('f4')
    for q in(-1,1): s.cap((q*.109,.030,.50),(q*.115,.030,hem-.08),.070*fat,(r1-.016)*fat,.006,'-')
    s.plane(2,hem,-1,.004); s.plane(2,1.07,1,.004)
    def w(V,F):
        W=[]
        for p in V:
            l=smooth(-.055,.055,p[0]);hip=smooth(.74,1.02,p[2]);cf=1-smooth(.40,.66,p[2]);W.append({'pelvis':hip,'thigh_l':(1-hip)*l*(1-cf),'thigh_r':(1-hip)*(1-l)*(1-cf),'calf_l':(1-hip)*l*cf,'calf_r':(1-hip)*(1-l)*cf})
        return W
    def cl(i,p):
        a=math.atan2(p.y-.026,p.x-(.10 if p.x>0 else -.10));k=.5+.5*math.sin(a*n+math.sin(p.z*7)*.5);return tuple(x*k+y*(1-k) for x,y in zip(col,col2))
    c.solid(s,tris,cl,CLOTH,rough,w);return s
def brow_col(h): return hexc(h)
# ------------------------------------------------------------ Hana
def scale_head(c,k=1.42):
    for i,p in enumerate(c.v):
        h=c.w[i].get('Head',0)
        if h>0:
            f=1+(k-1)*smooth(.15,.85,h);
            if i in c.__dict__.get('mo',{}): c.mo[i]=c.mo[i]*f
            c.v[i]=Vector((p.x*f,p.y*f,1.545+(p.z-1.545)*f))
def hana():
    random.seed(11);c=Ch();W=hexc('#f6e6c4');red=hexc('#c51d18');skin=hexc('#f3c4a2');hr=hexc('#1c1312');gold=hexc('#e0a545')
    mhhead(c,skin,sex='female',age=dict(child=.62,baby=.38),tex=[('eyes/@-eye-scale-incr',1.55),('eyes/@-eye-height2-incr',.35),('head/head-round',.45),('head/head-fat-incr',.25),('nose/nose-scale-vert-decr',.6),('nose/nose-scale-horiz-decr',.45),('mouth/mouth-scale-horiz-decr',.75),('mouth/mouth-upperlip-volume-decr',.7),('mouth/mouth-lowerlip-volume-decr',.7),('mouth/mouth-scale-vert-decr',.5),('mouth/mouth-angles-up',.25),('chin/chin-width-decr',.5)],eyes=1.16,brow=.62,browt=.45,hair='#4a3028',lip='#dd8878',blush=1.0,neckw=.72,cover=lambda p:p[2]>1.56 and abs(p[0])>.0755 or p[2]>1.735 or p[1]>.035 and p[2]>1.60); hands(c,skin,.52,fat=.92,arm=.95)
    s=robe(c,W,PATT,.88,sl=.56,r1=.098,fat=.94,chest=.90,drop=.035,bot=1.02,tris=9000)
    ww=lambda p:wtor(p) if p.z<1.40 else {'spine_03':1.}
    # sleeve hems and inner layer
    for q,sg in(('l',1),('r',-1)):
        c.grid(lambda u,v:(sg*(.553+.014*v),.066+math.cos(TAU*u)*(.099+.001*math.sin(math.pi*v)),1.441-.035+math.sin(TAU*u)*(.104)),40,4,red,(CLOTH,.8),'lowerarm_'+q,True,sg<0)
        c.grid(lambda u,v:(sg*(.566-.17*v),.066+math.cos(TAU*u)*(.093-.022*v),1.441-.035+.02*v+math.sin(TAU*u)*(.098-.026*v)),36,5,red,(CLOTH,.85),'lowerarm_'+q,True,sg>0)
    # crossed collars: white under red
    for sg,o in((-1,0),(1,1)):
        for wd,th,cl,dx in((.034,.012+.004*o,red,0),(.056,.007+.004*o,hexc('#fff8ea'),0)):
            band(c,s,[(-sg*.012,.09,1.520),(sg*.040,.085,1.518),(sg*.070+sg*dx*.6,.0,1.500),(sg*.052+sg*dx,-.10,1.44),(sg*.012+sg*dx,-.13,1.34),(-sg*.040+sg*dx,-.14,1.22),(-sg*.060+sg*dx,-.14,1.15)],wd,th,cl,CLOTH,.8,ww,24,fl=False)
    # skirt: one straight tube, gently flared, with an overlap
    k=Sdf((-.25,-.23,.10),(.25,.28,1.12),.0062);k.cap((0,.026,1.08),(0,.028,.92),.112,.146,.0,sy=.82);k.cap((0,.028,.92),(0,.040,.05),.146,.186,.04,sy=.90)
    X,Y,Z=np.broadcast_arrays(k.X,k.Y,k.Z);an=np.arctan2(Y-.03,X);v=np.clip((.98-Z)/.7,0,1);k.d+=(v*(.0050*np.sin(an*7+Z*3)+.0030*np.sin(an*13+1-Z*4))-.006*v*np.exp(-((an+1.95+.12*v)/.10)**2)).astype('f4')
    k.cap((0,.034,.40),(0,.040,.02),.130,.168,.006,'-',sy=.9);k.plane(2,.155,-1,.004)
    def ws(V,F):
        W_=[]
        for p in V:
            l=smooth(-.13,.13,p[0]);d=smooth(0,1,clamp((1.02-p[2])/.55))*.86;q=smooth(0,1,clamp((.64-p[2])/.40))*.8;W_.append({'pelvis':1-d,'thigh_l':d*l*(1-q),'thigh_r':d*(1-l)*(1-q),'calf_l':d*l*q,'calf_r':d*(1-l)*q})
        return W_
    c.solid(k,8000,lambda i,p:red if p.z<.205 else W,PATT,.88,ws)
    # wide obi, cord, bow
    ring(c,s,1.055,1.205,red,CLOTH,.62,.012,m=9,bul=.008,fold=.0012); ring(c,s,1.122,1.140,gold,STRAW,.7,.024,m=5,bul=.006)
    b=Sdf((-.20,.10,.84),(.20,.27,1.30),.0055)
    for q in(-1,1):
        b.ell((q*.082,.190,1.165),(.086,.038,.052),.02,ry=-q*.32);b.ell((q*.095,.232,1.165),(.052,.020,.026),.012,'-',ry=-q*.32);b.cap((q*.018,.182,1.115),(q*.060,.200,.885),.026,.040,.02,sy=.34)
    b.ell((0,.196,1.142),(.027,.030,.032),.012);b.plane(2,.89,-1,.004);c.solid(b,2600,red,CLOTH,.62,lambda V,F:[{'spine_01':.8,'pelvis':.2}]*len(V))
    feet(c,hexc('#fff6e8'),hexc('#a8743c'),red)
    # hair: blunt fringe, chin length bob, a small side knot with a lily
    line=lambda th:1.22+.55*smooth(.5,1.1,abs((th+math.pi)%TAU-math.pi))
    scalp(c,hr,line)
    for ly in range(3):
        n=[26,30,34][ly]
        for i in range(n):
            th=.80+(TAU-1.60)*(i+.5*(ly%2)+random.uniform(-.2,.2))/n;o=1.015+.030*ly;f=abs((th+math.pi)%TAU-math.pi);zb=1.560+.014*math.cos(f)+random.uniform(-.006,.006)-.006*ly
            e=sk(th,1.62,o);P=[sk(th*.96+.12*math.sin(th)*0,.10+.12*ly,o),sk(th,.75,o),sk(th,1.25,o),(e[0]*1.02,e[1]*1.02+.0003,e[2]-.015),(e[0]*1.03,(e[1]-.01)*1.02+.01,(e[2]+zb)/2),(e[0]*.96,(e[1]-.01)*.95+.01,zb)]
            lock(c,P,.034-.003*ly,.0065,hr,.36,n=11,tip=.55)
    for ly in range(2):
        n=13-ly
        for i in range(n):
            th=(i/(n-1)-.5)*1.72*(1-.05*ly);zb=1.6865-.006*ly*0+random.uniform(-.0025,.0025)-.012*(abs(th)/.86)**2;a=sk(th,1.30,1.04+.03*ly)
            lock(c,[sk(th*.35,.12+.2*ly,1.02+.03*ly),sk(th*.85,.72,1.045+.03*ly),a,(a[0]*1.02,a[1]*1.03,(a[2]+zb)/2),(a[0]*1.02,a[1]*1.02,zb)],.026,.0055,hr,.34,n=9,tip=.62)
    for q in(-1,1):
        for k_ in range(3):
            th=q*(.86+.13*k_);a=sk(th,1.45,1.06);lock(c,[sk(th,.6,1.04),a,(a[0]*1.03,a[1]*1.02,1.63),(a[0]*.98,a[1]*1.0,1.562-.004*k_)],.030,.007,hr,.34,n=9,tip=.5)
    o=Vector((.083,-.045,1.752))
    for k_ in range(9):
        a=TAU*k_/9;dv=Vector((.35,-.25+math.cos(a)*.8,math.sin(a)*.8));c.tube([o,o+dv*.020+Vector((.008,-.004,0)),o+dv*.034+Vector((.006,-.004,.002)),o+dv*.043+Vector((-.004,-.002,.004))],lambda t:.0042*math.sin(math.pi*(.2+.75*t)),5,red,(CLOTH,.6),'Head',.35)
    for k_ in range(5): a=TAU*k_/5+.3;c.tube([o,o+Vector((.022,-.012+math.cos(a)*.020,math.sin(a)*.020)),o+Vector((.034,-.016+math.cos(a)*.040,.010+math.sin(a)*.038))],.0009,4,gold,(GOLD,.4),'Head')
    scale_head(c); fin2(c,'hana')
# ------------------------------------------------------------ brother
def tied(c,hr,bangs=11,tail=1,messy=0.,wh=None,tailL=.26,seed=2):
    random.seed(seed);hl=lambda f:1.02+.72*smooth(.55,1.25,f)+1.10*smooth(1.75,2.5,f);line=lambda th:hl(abs((th+math.pi)%TAU-math.pi));cl=lambda:wh if wh and random.random()<.35 else hr
    scalp(c,hr,line);tie=(0,.112,1.752)
    for ly in range(2):
        n=34
        for i in range(n):
            th=TAU*(i+.5*ly)/n+random.uniform(-.05,.05);f=abs((th+math.pi)%TAU-math.pi);p0=hl(f)-.10*ly;o=1.012+.022*ly
            a=np.array(sk(th,p0,o));m=np.array(sk(th+(.45*math.sin(th) if f<2.6 else 0),p0*.80 if f<1.6 else p0*.88,o+.03));t=np.array(tie)+np.array([math.sin(th)*.012,0,math.cos(th*2)*.010]);b=(m+t)/2;d=b-np.array(SKC);R=np.array((.0835,.1035,.094))*(o+.02);b=np.array(SKC)+d/np.linalg.norm(d/R)*1.0
            lock(c,[a,m,b,t],.026,.0052+.003*messy,cl(),.42,n=9,tip=.45)
    c.tube([(0,.104,1.752),(0,.124,1.757)],.0165,10,hexc('#c51d18'),(CLOTH,.7),'Head')
    if tail:
        for k in range(16):
            a=TAU*k/16;ox,oz=math.cos(a)*.012,math.sin(a)*.012;L=tailL*random.uniform(.78,1.08);sp=.010+.020*messy
            lock(c,[(ox*.5,.115,1.754+oz*.5),(ox*1.5,.148,1.764+oz),(ox*2.2+random.uniform(-sp,sp),.172,1.735+oz-L*.22),(ox*2.4+random.uniform(-sp,sp),.172,1.70-L*.55),(ox*1.4+random.uniform(-sp,sp)*1.5,.158,1.72-L)],.020,.0075,cl(),.40,n=10,ctr=(0,.16,1.66),tip=.1)
    for i in range(bangs):
        th=(i/(bangs-1)-.5)*1.7+random.uniform(-.06,.06);sg=1 if th>0.05 else -1;L=random.uniform(.020,.040)*(1+1.3*abs(th))*(1+messy);a=np.array(sk(th*.7,.95,1.03));k=np.array(sk(th*1.0,1.18,1.10));e=np.array(sk(th*1.12+sg*.10,1.35,1.09));e[2]=1.700-L*.75;
        lock(c,[sk(th*.4,.55,1.02),a,k,(k+e)/2+np.array([sg*.004,-.004,-.002]),e],.017,.0045,cl(),.42,n=9,tip=.08)
    for q in(-1,1):
        for k in range(2):
            a=np.array(sk(q*(1.02+.12*k),1.25,1.05));lock(c,[sk(q*.95,.8,1.03),a,(a[0]*1.05,a[1]-.004,1.66),(a[0]*.98,a[1]-.006,1.600-.018*k)],.013,.004,cl(),.42,n=9,tip=.08)
def human():
    c=Ch();W=hexc('#efe9dc');skin=hexc('#d8a27e');hr=hexc('#191416');red=hexc('#c51d18')
    mhhead(c,skin,tex=[('eyes/@-eye-scale-incr',.55),('eyes/@-eye-height2-incr',.45),('head/head-oval',.4),('chin/chin-jaw-drop-decr',.3)],lip='#b06a58',blush=.25,neckw=.86,cover=lambda p:p[2]>1.775 or p[1]>.03 and p[2]>1.735); hands(c,skin,.52)
    s=robe(c,W,CLOTH,.92,sl=.58,r1=.102,tris=10000)
    ww=lambda p:wtor(p) if p.z<1.40 else {'spine_03':1.}
    for sg,o in((-1,0),(1,1)): band(c,s,[(-sg*.012,.09,1.528),(sg*.040,.085,1.526),(sg*.070,.01,1.512),(sg*.056,-.10,1.45),(sg*.018,-.13,1.35),(-sg*.035,-.14,1.23),(-sg*.060,-.14,1.13)],.040,.010+.004*o,hexc('#2a3a6c'),CLOTH,.85,ww,26)
    for q,sg in(('l',1),('r',-1)): c.grid(lambda u,v:(sg*(.574+.012*v),.066+math.cos(TAU*u)*(.1035),1.441-.03+math.sin(TAU*u)*(.1085)),40,3,hexc('#2a3a6c'),(CLOTH,.85),'lowerarm_'+q,True,sg<0)
    h=hakama(c,hexc('#2c4284'),hexc('#141d42')); ring(c,s,1.030,1.115,red,CLOTH,.7,.016,m=9,bul=.010,fold=.0016)
    for q in(-1,1): c.tube([(q*.008,-.158,1.075),(q*.050,-.185,1.105),(q*.080,-.170,1.075),(q*.045,-.168,1.050),(q*.006,-.160,1.072)],.0085,7,red,(CLOTH,.7),'pelvis',.6); c.tube([(q*.006,-.165,1.07),(q*.022,-.190,.99),(q*.030,-.200,.90)],lambda t:.010+.004*t,6,red,(CLOTH,.7),wskirt,.4)
    feet(c,hexc('#e9e2d2'),hexc('#a8743c'),hexc('#2a3a6c')); tied(c,hr); fin2(c,'human')
# ------------------------------------------------------------ the porcelain hero
def blade(c,left=False,L=.86,wd=.036,steel='#e6edf6',wrap='#c51d18',guard='#f0b440',tl=.27):
    t=Ch();katana(t,L,wd,hexc(steel),hexc(wrap),hexc(guard),tl)
    m=[(METAL if a==1. and b<.2 else GOLD if a==1. else CLOTH if b>.75 else LEATH,b) for a,b in t.m]
    if left: t.v=[Vector((-p.x,p.y,p.z)) for p in t.v];t.f=[f[::-1] for f in t.f];t.w=[{'hand_l':1.}]*len(t.w)
    b=len(c.v);c.v+=t.v;c.c+=t.c;c.m+=m;c.w+=t.w;c.f+=[tuple(b+i for i in f) for f in t.f];c.noao|={b+i for i in range(len(t.v))}
def hero():
    random.seed(7);c=Ch();W=hexc('#f7f8fb');blue=hexc('#1c3f9e');nav=hexc('#1c2a5c');nav2=hexc('#0f1735');red=hexc('#c51d18');gold=hexc('#f0b440');hr=hexc('#15121a')
    s=robe(c,nav,CLOTH,.88,sl=.52,r1=.058,drop=.0,bot=1.0,tris=5500,chest=.96,fat=.97); hands(c,hexc('#1a1d30'),.50,LEATH,.55,1.06,1500)
    hd=head(c,hexc('#120f16'),tris=1800)
    mask(c,W,blue,gold,1.04,-.016)
    for i in range(len(c.m)):  # mask pieces use old codes
        a,b=c.m[i]
        if a==1: c.m[i]=(GOLD,b)
        elif a==.1 and b==.4: c.m[i]=(LACQ,.3)
    def fc(u,v,o=0):
        a=-math.pi/2+(u-.5)*2.9;z=1.775-.235*v;prof=math.sin(math.pi*(.17+.80*v))**.55;r=(.098*prof+o)*1.04;brow=.007*math.exp(-((v-.36)/.09)**2);nose=.016*math.exp(-((u-.5)/.07)**2)*math.exp(-((v-.55)/.16)**2);return(math.cos(a)*r,-.016+math.sin(a)*(r*1.22+(brow+nose)*1.04),1.66+(z-1.66)*1.04)
    ink=hexc('#0a0a12')
    for q in(-1,1):
        c.tube([fc(.5+q*(.045+.105*t),.425-.045*t+.020*math.sin(math.pi*t),.0012) for t in[k/14 for k in range(15)]],lambda t:.0082*math.sin(math.pi*(.06+.86*t))**.8,7,ink,(LACQ,.12),'Head',.5,True)
        c.tube([fc(.5+q*(.035+.125*t),.355-.075*t+.012*math.sin(math.pi*t),.001) for t in[k/12 for k in range(13)]],lambda t:.0050*(1-t)**.5+.0006,6,blue,(PORC,.12),'Head',.5)
        c.tube([fc(.5+q*(.095+.012*math.sin(t*3)),.50+.34*t,.001) for t in[k/12 for k in range(13)]],lambda t:.0042*(1-t)**.7+.0006,6,hexc('#b3201a'),(PORC,.12),'Head',.5)
    c.tube([fc(.5+(t-.5)*.11,.80+.018*math.sin(math.pi*t),.001) for t in[k/8 for k in range(9)]],lambda t:.0040*math.sin(math.pi*(.1+.8*t)),6,hexc('#b3201a'),(PORC,.12),'Head',.5)
    tied(c,hr,bangs=9,tail=0,seed=5)
    c.tube([(0,.085,1.790),(0,.120,1.835),(0,.135,1.850)],.022,10,red,(CLOTH,.6),'Head');c.tube([(.026*math.cos(TAU*k/16),.118+.012*math.sin(TAU*k/16),1.828+.022*math.sin(TAU*k/16)) for k in range(17)],.005,6,gold,(GOLD,.35),'Head')
    for k in range(26):
        a=TAU*k/26;r=.016*(1+.5*(k%2));ox,oz=math.cos(a)*r,math.sin(a)*r;L=random.uniform(.42,.58);j=lambda q:random.uniform(-q,q)
        lock(c,[(ox*.5,.118,1.838+oz*.5),(ox*1.3,.180,1.892+oz),(ox*2+j(.008),.255,1.858+oz),(ox*2.4+j(.014),.300,1.74+oz*.6),(ox*2.4+j(.02),.315,1.74-L*.42),(ox*1.2+j(.025),.300,1.74-L)],.024,.008,hr,.36,n=13,ctr=(0,.2,1.70),tip=.07)
    for sg in(-1,1):
        c.tube([(sg*.080,-.078,1.735),(sg*.118,-.050,1.800),(sg*.146,.020,1.880),(sg*.158,.105,1.945),(sg*.150,.170,1.975)],lambda t:.024*(1-t)**.65+.0015,10,W,(PORC,.1),'Head',.36)
        c.tube([(sg*.076,-.086,1.726),(sg*.088,-.082,1.742)],.027,10,gold,(GOLD,.3),'Head',.45)
    pts=[(math.sin(a)*.052,-.118-.010*math.cos(a),1.805-.045*math.cos(a)+.02) for a in[(-1+k/9)*2.1 for k in range(19)]]
    c.tube(pts,lambda t:.0075*math.sin(math.pi*(.04+.92*t))**.7,7,gold,(GOLD,.25),'Head',.5)
    P=(PORC,.1);O=[]
    def sh2(P_,nu,nv,ed,w,out,flip=False,edm=CLOTH): shell(c,P_,nu,nv,W,ed,w,out,flip=flip)
    for sy in(-1,1):
        def cu(u,v,sy=sy):
            a=(u-.5)*2.75;z=1.455-.33*v;rx,ry,cy=tor(z);top=smooth(0,.25,v);g=.040+.016*math.sin(math.pi*v)+.004*math.cos(a*2)*math.sin(v*3);zz=z+(1-top)*(.035*abs(math.sin(a))-.030*math.cos(a)**4)
            return(math.sin(a)*(rx+g)*(.80+.20*top),cy+sy*math.cos(a)*(ry+g),zz)
        sh2(cu,34,16,blue,wtor,radial(),sy<0)
        for v in(.42,.60,.78): c.tube([Vector(cu(.12+.76*k/16,v))+Vector((0,sy*.002,0)) for k in range(17)],.0028,5,gold if v==.60 else blue,(GOLD if v==.60 else PORC,.25),wtor)
    ring(c,s,1.020,1.115,red,CLOTH,.65,.030,m=9,bul=.012,fold=.002);ring(c,s,1.062,1.078,gold,STRAW,.6,.047,m=5,bul=.006)
    for sg in(-1,1):
        c.tube([(sg*.01,.165,1.065),(sg*.055,.200,1.105),(sg*.105,.195,1.070),(sg*.060,.185,1.035),(sg*.01,.170,1.060)],.015,9,red,(CLOTH,.65),'pelvis',.5)
    rx,ry,cy=tor(1.0)
    for k in range(7):
        a0=TAU*(k+.5)/7+math.pi/2
        def pet(u,v,a0=a0,k=k):
            t=(u-.5)*2;wd=.40*(1-.55*max(0,v-.35)**1.5);a=a0+t*wd;g=.056+.095*v+.012*math.cos(t*1.5)+(.008 if k%2 else 0);return(math.cos(a)*(rx+g),cy+math.sin(a)*(ry+g),1.03-(.34-.09*t*t*v)*v)
        sh2(pet,13,12,blue,lambda p,a0=a0:wskirt(Vector((math.cos(a0)*.2,0,p.z))),radial(),True)
    hakama(c,hexc('#2b489c'),hexc('#131b40'),hem=.24,r1=.158,n=10,tris=6500)
    for sd in 'lr':
        sg=1 if sd=='l' else -1
        for k in range(3):
            def pd(u,v,k=k):
                a=(u-.5)*(2.5-.15*k);x=.165+.085*k+.125*v;r=.112-.010*k+.018*math.sin(math.pi*v*.9);return(sg*x,.068+math.sin(a)*r*1.05,1.448+math.cos(a)*r*(1.02-.10*k)-.012*k)
            sh2(pd,20,7,blue if k!=2 else gold,{'upperarm_'+sd:.88,'clavicle_'+sd:.12},lambda p:Vector((.1*sg,p.y-.068,p.z-1.42)).normalized(),sg>0)
            for a in(-.7,.7): c.tube([pd(.5+a*.34,.80),pd(.5+a*.34,1.04)],.0055,5,red,(CLOTH,.8),{'upperarm_'+sd:.88,'clavicle_'+sd:.12})
        def br(u,v):
            a=(u-.5)*4.6+.2;x=.49+.235*v;r=.062-.012*v+.006*math.sin(v*math.pi);return(sg*x,.066+math.sin(a)*r,1.441+math.cos(a)*r)
        sh2(br,22,8,blue,'lowerarm_'+sd,lambda p:Vector((0,p.y-.066,p.z-1.441)).normalized(),sg>0)
        for x in(.55,.66): c.tube([(sg*x,.066+.064*math.cos(TAU*k/16),1.441+.064*math.sin(TAU*k/16)) for k in range(17)],.0055,6,red,(CLOTH,.8),'lowerarm_'+sd)
        def hb(u,v): a=(u-.5)*2.0;return(sg*(.735+.115*v),.068+math.sin(a)*(.050-.004*v),1.462+math.cos(a)*(.012-.004*v))
        sh2(hb,12,7,blue,'hand_'+sd,lambda p:Vector((0,0,1)),sg>0)
        def gr(u,v):
            a=-math.pi/2+(u-.5)*3.6;z=.455-.34*v;r=.078+.014*math.sin(math.pi*min(1,v*1.4))-.018*v+.03*math.exp(-((u-.5)/.16)**2)*(1-v)**3;return(.090*sg+math.cos(a)*r,.016+math.sin(a)*r*1.06,z+.05*math.exp(-((u-.5)/.2)**2)*(1-v)**2)
        sh2(gr,20,14,blue,'calf_'+sd,radial(.09*sg,.016))
        for z in(.36,.19): c.tube([(.09*sg+.092*math.cos(TAU*k/16),.018+.092*math.sin(TAU*k/16),z) for k in range(17)],.0055,6,red,(CLOTH,.8),'calf_'+sd)
    feet(c,hexc('#e9ecf4'),hexc('#2a3050'),red)
    # wrapped scarf
    ns=Sdf((-.15,-.17,1.42),(.15,.17,1.60),.006);k_=24
    for r_,z,rr in((.074,1.500,.026),(.066,1.532,.022)):
        for k in range(k_): a,b=TAU*k/k_,TAU*(k+1)/k_;ns.cap((math.cos(a)*r_,.008+math.sin(a)*r_*1.1,z+.010*math.sin(a*2+z*50)),(math.cos(b)*r_,.008+math.sin(b)*r_*1.1,z+.010*math.sin(b*2+z*50)),rr,rr,.008,sz=.8)
    X,Y,Z=np.broadcast_arrays(ns.X,ns.Y,ns.Z);ns.d+=(.0022*np.sin(np.arctan2(Y,X)*9+Z*160)).astype('f4');c.solid(ns,2600,red,CLOTH,.75,lambda V,F:weights(V,F,['neck_01','spine_03','Head'],.03,6))
    pts=[(.185,-.16+.74*t,1.075-.24*t+.04*t*t) for t in[k/10 for k in range(11)]];c.tube(pts,.018,10,W,(PORC,.1),'pelvis',1.4)
    for q in(0,3,7,10): c.tube([pts[q],(pts[q][0],pts[q][1]-.014,pts[q][2]+.004)],.023,10,gold if q in(0,10) else red,(GOLD if q in(0,10) else CLOTH,.3),'pelvis')
    blade(c);fin2(c,'hero')
# ------------------------------------------------------------ the village
def collar(c,s,col,ww=lambda p:wtor(p) if p.z<1.40 else {'spine_03':1.},wd=.040,k=1.):
    for sg,o in((-1,0),(1,1)): band(c,s,[(-sg*.012,.09,1.528),(sg*.040,.085,1.526),(sg*.070,.01,1.512),(sg*.056,-.10,1.45),(sg*.018,-.13,1.35),(-sg*.035,-.14,1.23),(-sg*.060,-.14,1.13)],wd,.010+.004*o,col,CLOTH,.85,ww,18)
def beard(c,col,n=18,L=.06,w=.016,seed=3,mus=1,full=1.):
    # every lock starts on the jaw itself and moves with it
    random.seed(seed);mo=c.mo;B0,Q_,kd_=c.jaw
    def on(th,z,o=0.):
        d=Vector((math.sin(th),-math.cos(th),0));r=c.hb.ray_cast(Vector((0,-.01,z))+d*.3,-d,.4);return (r[0]+d*o) if r[0] is not None else Vector((0,-.01,z))+d*(.06+o)
    def lk(P,w_,th_,tip,n_=7):
        n0=len(c.v);lock(c,[tuple(p) for p in P],w_,th_,col,.6,n=n_,ctr=(0,-.01,c.mz),tip=tip);d=mo.get(B0+kd_.find(P[0])[1])
        if d is not None:
            for k in range(n0,len(c.v)): mo[k]=d.copy()
    for ly in range(3):
        for i in range(n):
            t=(i/(n-1)-.5)*2+random.uniform(-.05,.05);th=t*1.15*full;z=c.mz-.017-.007*ly+.034*abs(t)**1.6;l=L*(1-.6*abs(t))*random.uniform(.75,1.15)
            a=on(th,z,.0005);b_=on(th,z-.006,.005+.003*(2-ly));lk([a,b_,Vector((b_.x*.92,b_.y+.001,b_.z-l*.5)),Vector((b_.x*.62,b_.y+.010,b_.z-l))],w,.0055,.1)
    if mus:
        for q in(-1,1):
            for k in range(5): a=on(q*(.05+.07*k),c.mz+.0125-.0006*k,.0008);b_=on(q*(.18+.09*k),c.mz+.009-.0022*k,.0035);e=on(q*(.36+.07*k),c.mz-.004-.004*k-L*.12*mus,.002);lk([a,b_,e],.0080,.0032,.12,6)
def vill(name,hat=0,old=0,wom=0):
    c=Ch();skin=hexc('#c98f6a' if not old else '#cf9f80');hr=hexc('#2a211f') if not old else hexc('#d8d3cb');dk=hexc('#2b2a35');W=hexc('#d9cfbd')
    if old: mhhead(c,skin,age='old',weight='min',tex=[('cheek/@-cheek-volume-decr',.6),('head/head-age-incr',.8),('eyes/@-eye-bag-incr',.8),('nose/nose-scale-vert-incr',.3)],hair='#d8d3cb',brow=1.5,browt=1.3,lip='#a06a5c',blush=.25,neckw=.86,sub=0,cover=lambda p:p[1]>.05 and 1.66<p[2]<1.70 and 0)
    elif wom: mhhead(c,skin,age=dict(young=.5,old=.5),weight='max',tex=[('head/head-round',.7),('cheek/@-cheek-volume-incr',.6),('nose/nose-volume-incr',.5)],hair='#2a211f',brow=1.,browt=1.5,stub=.35,lip='#a0604e',blush=.45,neckw=1.04,sub=0,cover=lambda p:p[2]>1.775)
    elif hat: mhhead(c,skin,age=dict(young=.45,old=.55),tex=[('head/head-square',.6),('nose/nose-scale-horiz-incr',.5),('chin/chin-bones-incr',.6),('mouth/mouth-laugh-lines-out',.6)],hair='#2a211f',brow=1.1,browt=1.3,stub=.9,lip='#935a48',neckw=.96,sub=0,cover=lambda p:p[2]>1.75)
    else: mhhead(c,skin,age=dict(young=.9,old=.1),tex=[('head/head-triangular',.4),('cheek/@-cheek-bones-incr',.7),('nose/nose-scale-depth-incr',.3)],hair='#2a211f',brow=1.,browt=1.1,stub=.5,lip='#9a5e4c',neckw=.90,sub=0,cover=lambda p:p[2]>1.775)
    hands(c,skin,.50,tris=1000)
    if hat: beard(c,hexc('#1c1614'),13,.022,.012,full=.8)
    if wom: beard(c,hexc('#1c1614'),2,.002,.004,mus=.6,full=.1)
    s=robe(c,W,PATT,.95,sl=.55,r1=.092 if old else .082,tris=5200,drop=.02,fat=1.02,bot=1.0);collar(c,s,dk)
    hakama(c,hexc('#5a5450'),hexc('#2e2b2c'),hem=.16,r1=.128 if not old else .150,n=8,tris=4200)
    ring(c,s,1.025,1.100,hexc('#4a2f24'),CLOTH,.8,.016,n=40,m=6,bul=.010);feet(c,hexc('#8a7a68'),hexc('#a8743c'),hexc('#3a2c24'))
    for sd,sg in(('l',1),('r',-1)):
        for z in(.12,.18,.24,.30,.36): c.tube([(.09*sg+.050*math.cos(TAU*k/12),.026+.050*math.sin(TAU*k/12),z+.012*math.sin(TAU*k/12)) for k in range(13)],.0085,5,hexc('#8d7f6c'),(STRAW,.95),'calf_'+sd)
    if hat:
        tied(c,hr,bangs=0,tail=0,seed=9)
        def ks(u,v): a=TAU*u;r=.015+.235*v;return(math.cos(a)*r,.010+math.sin(a)*r,1.895-.150*v-.02*v*v+.0025*math.cos(a*24)*v)
        c.grid(ks,72,9,hexc('#b08a50'),(STRAW,.95),'Head',True);c.grid(lambda u,v:(lambda q:(q[0],q[1],q[2]-.008))(ks(u,v)),48,6,hexc('#5e4526'),(STRAW,.95),'Head',True,True)
        for q in(.35,.68,.99): c.tube([Vector(ks(k/40,q))+Vector((0,0,.002)) for k in range(41)],.0040,5,hexc('#6e5430'),(STRAW,.9),'Head')
        for q in(-1,1): c.tube([(q*.085,-.01,1.765),(q*.080,-.012,1.66),(q*.045,-.052,1.568),(0,-.066,1.556)],.004,5,hexc('#8c1a16'),(CLOTH,.8),'Head')
    elif old:
        random.seed(8);hb=lambda f:1.45+.62*smooth(1.2,2.5,f)
        for ly in range(2):
            for i in range(24):
                th=1.15+(TAU-2.30)*i/23;f=abs((th+math.pi)%TAU-math.pi);p=hb(f)
                lock(c,[sk(th,1.05+.15*ly,1.01+.02*ly),sk(th,1.35,1.05+.02*ly),sk(th,p,1.06+.02*ly),tuple(np.array(sk(th,p+.55,1.05))+np.array([0,.01,-.03]))],.026,.006,hr,.6,n=8,tip=.15)
        beard(c,hr,17,.17,.017)
    else:
        tied(c,hr,bangs=0,tail=0,seed=9)
        c.tube([(0,.105,1.755),(0,.128,1.790),(0,.100,1.812),(0,.060,1.815)],lambda t:.016*(1-.35*t),8,hr,(HAIR,.5),'Head')
        def hbn(u,v): a=TAU*u;q=sk(a,1.02+.17*v+.18*(1-math.cos(a))*.5,1.075);return q
        c.grid(hbn,48,4,hexc('#e4dcc8'),(CLOTH,.9),'Head',True,True)
        for q in(-1,1): c.tube([(q*.006,.128,1.70),(q*.026,.150,1.69),(q*.034,.155,1.62)],lambda t:.010+.004*t,6,hexc('#e4dcc8'),(CLOTH,.9),'Head',.35)
    if old:
        def hao(p): return wtor(p) if p.z<1.40 else {'spine_03':1.}
        o=Sdf((-.36,-.24,.70),(.36,.26,1.56),.0075);o.cap((0,.034,.74),(0,.020,1.36),.205,.160,.0,sy=.86);o.cap((-.14,.040,1.425),(.14,.040,1.425),.080,.080,.06)
        for q in(-1,1): o.cap((q*.14,.05,1.43),(q*.36,.066,1.436),.082,.092,.05);o.plane(0,q*.33,q,.004);o.cap((q*.24,.066,1.43),(q*.40,.066,1.43),.070,.082,.004,'-')
        o.cap((0,.034,.60),(0,.020,1.36),.190,.146,.004,'-',sy=.86);o.put(np.broadcast_to(np.maximum(np.abs(o.X)-.060-.05*np.clip((1.3-o.Z),0,1),o.Y-.0),o.n),.006,'-');o.cap((0,.012,1.40),(0,-.01,1.62),.066,.090,.008,'-');o.plane(2,.74,-1,.004)
        X,Y,Z=np.broadcast_arrays(o.X,o.Y,o.Z)
        def wo(V,F):
            W_=weights(V,F,UP+ARM,.035,8)
            for i,p in enumerate(V):
                if p[2]<1.02: W_[i]=wskirt(Vector((p[0],p[1],max(.80,p[2]))))
            return W_
        c.solid(o,4200,hexc('#2c2530'),CLOTH,.85,wo)
    fin2(c,name)
def villa(): vill('villa')
def villb(): vill('villb',1)
def villc(): vill('villc',0,0,1)
def elder(): vill('elder',0,1)
def brute():
    random.seed(13);c=Ch();skin=hexc('#b97f5c');hr=hexc('#1c1614');red=hexc('#7a1a16')
    mhhead(c,skin,age=dict(young=.6,old=.4),muscle='max',weight='max',tex=[('head/head-square',.9),('chin/chin-width-incr',.7),('chin/chin-bones-incr',.7),('nose/nose-scale-horiz-incr',.8),('nose/nose-base-down',.3) if 0 else ('eyes/@-eye-scale-decr',.35),('forehead/forehead-nubian-incr',.5)],hair='#17110f',brow=1.35,browt=1.7,stub=1.,lip='#8a5244',neckw=1.30,scale=1.0,sub=0,cover=lambda p:p[2]>1.785);hands(c,skin,.20,fat=1.42,arm=1.35,tris=3800)
    s=robe(c,hexc('#6b5a48'),PATT,.95,sl=.30,r1=.115,fat=1.42,chest=1.34,tris=7000,drop=.0);collar(c,s,hexc('#2a2220'),wd=.056)
    hakama(c,hexc('#4a4038'),hexc('#231d1a'),fat=1.40,hem=.20,r1=.118,n=9,tris=5200);ring(c,s,.985,1.120,red,CLOTH,.75,.018,m=9,bul=.018,fold=.002);feet(c,hexc('#6d5f50'),hexc('#7a5630'),hexc('#241a16'),1.25)
    # twisted rope belt
    for j in(0,1): c.tube([tuple(surf(s,(0,.02,1.13+.012*math.sin(k*.9+j*math.pi)),(math.cos(TAU*k/60),math.sin(TAU*k/60),0),.030+.010*math.cos(k*.9+j*math.pi))) for k in range(61)],.017,7,hexc('#c4a468'),(STRAW,.95),wtor)
    # straw shoulder cape, boar-hide straps, iron arm guards
    for ly in range(3):
        n=44
        for i in range(n):
            a=TAU*(i+.5*ly)/n;r=.115+.02*ly;p0=(math.cos(a)*r*1.1,.02+math.sin(a)*r*.9,1.545-.030*ly);sx=1.62 if abs(math.cos(a))>.5 else 1.35
            p2=surf(s,(math.cos(a)*.12,.02,1.40-.045*ly),(math.cos(a),math.sin(a)*.9,-.10),.030+.006*ly);p1=((p0[0]+p2[0])/2*1.08,(p0[1]+p2[1])/2*1.05,(p0[2]+p2[2])/2+.030);p3=(p2[0]*1.10,p2[1]*1.06,p2[2]-.085-.03*random.random())
            lock(c,[p0,p1,tuple(p2),p3],.050,.008,hexc('#a98a4e'),.95,n=7,ctr=(0,0,1.30),tip=.35,wf=lambda p:{'spine_03':1.} if abs(p.x)<.17 else {'spine_03':.6,'clavicle_l' if p.x>0 else 'clavicle_r':.4})
    for i,(a,b) in enumerate(c.m):
        pass
    for sd,sg in(('l',1),('r',-1)):
        for x in(.52,.57,.62,.67): c.tube([(sg*x,.066+.056*math.cos(TAU*k/18),1.441+.054*math.sin(TAU*k/18)) for k in range(19)],.017,7,hexc('#3c3a40'),(METAL,.45),'lowerarm_'+sd,.8)
    tied(c,hr,bangs=0,tail=0,messy=.4,seed=4);c.tube([(0,.105,1.755),(0,.130,1.800),(0,.110,1.840),(0,.070,1.850)],lambda t:.024*(1-.4*t),8,hr,(HAIR,.5),'Head');beard(c,hr,17,.095,.022)
    # iron-shod club
    hx,hy,hz=-.825,.055,1.415
    def rr(t): return .020+.052*smooth(.30,.55,t)+.012*t
    c.tube([(hx,hy+.26-1.42*k/20,hz) for k in range(21)],rr,14,hexc('#4b3a30'),(STRAW,.7),'hand_r')
    for z in(-.52,-.74,-.96,-1.12): c.tube([(hx,hy+z+.02,hz),(hx,hy+z-.02,hz)],.090,14,hexc('#3a393f'),(METAL,.42),'hand_r')
    for r_ in range(4):
        for k in range(8): a=TAU*(k+.5*(r_%2))/8;y=hy-.60-.145*r_;o=Vector((math.cos(a),0,math.sin(a)));p=Vector((hx,y,hz));c.tube([p+o*.070,p+o*.108],lambda t:.017*(1-t)+.002,6,hexc('#6c6a70'),(METAL,.38),'hand_r')
    fin2(c,'brute')
def rival():
    random.seed(17);c=Ch();skin=hexc('#cfa084');hr=hexc('#201a1c');wh=hexc('#b9b2ac');red=hexc('#8f1d1a');bk=hexc('#1c1a22')
    mhhead(c,skin,age=dict(young=.65,old=.35),weight='min',tex=[('cheek/@-cheek-bones-incr',1.),('cheek/@-cheek-volume-decr',1.),('eyes/@-eye-bag-incr',.9),('eyes/@-eye-scale-incr',.7),('head/head-invertedtriangular',.6),('chin/chin-triangle',.5)],hair='#5a5254',brow=1.2,browt=1.1,lip='#7a4648',blush=.1,neckw=.88,cover=lambda p:p[2]>1.79);hands(c,skin,.45,tris=2000)
    s=robe(c,hexc('#2a2028'),PATT,.92,sl=.50,r1=.100,tris=9000,drop=.03,fat=.98,fn=lambda s:[s.cap((0,-.10,1.52),(0,-.17,1.16),.075,.030,.02,'-'),s.d.__iadd__((np.where((np.abs(s.X)>.44)&(np.sin(np.broadcast_to(np.arctan2(s.Z-1.41,s.Y-.066),s.n)*5+s.X*40)>.35),.02,0)).astype('f4'))])
    # bandaged chest
    t=Sdf((-.18,-.17,.98),(.18,.17,1.50),.006);t.cap((0,.022,1.0),(0,.012,1.34),.118,.132,.0,sy=.76);t.cap((-.05,-.01,1.395),(.05,-.01,1.395),.048,.048,.05);X,Y,Z=np.broadcast_arrays(t.X,t.Y,t.Z);t.d-=(.0035*np.abs(np.sin((Z+X*.35)*70))).astype('f4')
    c.solid(t,2600,lambda i,p:hexc('#c9bda6') if p.z<1.34 and abs(p.x)<.085 else skin if abs(p.x)<.085 else hexc('#1a1218'),CLOTH,.95,lambda V,F:weights(V,F,UP,.035,6))
    collar(c,s,red,wd=.030)
    hakama(c,hexc('#3a2a34'),hexc('#120e16'),hem=.13,r1=.165,n=9,tris=7500);ring(c,s,1.020,1.090,red,CLOTH,.75,.018,m=8,bul=.012,fold=.002);feet(c,hexc('#3a3440'),hexc('#5a4326'),red)
    # sixteen faded cords, one for every child: wrists, forearms, neck
    cc=[hexc(h) for h in('#8c3a33','#9d4a3e','#7c2f2c','#a8604f','#6f2a2a','#93503f')]
    for i in range(16):
        q=1 if i%2 else -1;x=.545+.0135*(i//2)*1.35;r=.0385-.00085*(i//2)*1.0
        c.tube([(q*x+.004*math.sin(k*1.3+i),.066+r*math.cos(TAU*k/18),1.441+r*math.sin(TAU*k/18)) for k in range(19)],.0042,6,cc[i%6],(STRAW,.9),'lowerarm_'+('l' if q>0 else 'r'))
        if i%3==0: c.tube([(q*x,.066,1.441-r),(q*x+.006,.062,1.441-r-.03),(q*x-.004,.058,1.441-r-.065)],.0030,5,cc[i%6],(STRAW,.9),'lowerarm_'+('l' if q>0 else 'r'))
    # what is left of his armour: one shoulder, one shin
    for k in range(4):
        def so(u,v,k=k): a=(u-.5)*2.2;x=.175+.062*k+.085*v;r=.108-.006*k+.012*math.sin(math.pi*v);return(-x,.068+math.sin(a)*r*1.08,1.445+math.cos(a)*r*(1-.10*k)-.014*k)
        c.grid(so,22,6,hexc('#5c1614') if k%2==0 else hexc('#241418'),(LACQ,.22),{'upperarm_r':.86,'clavicle_r':.14});c.tube([so(q/22,1) for q in range(23)],.0050,6,hexc('#8d6f3c'),(GOLD,.4),{'upperarm_r':.86,'clavicle_r':.14})
    for k in range(5): a=-math.pi/2+(k-2)*.45;c.tube([(.092+math.cos(a)*r,.02+math.sin(a)*r,z) for z,r in((.50,.080),(.40,.088),(.26,.080),(.13,.062))],.018,7,hexc('#3b1416'),(LACQ,.25),'calf_l',.5)
    # wild hair, half white
    line=lambda th:1.02+.7*smooth(.55,1.25,abs((th+math.pi)%TAU-math.pi))+.55*smooth(1.7,2.5,abs((th+math.pi)%TAU-math.pi));scalp(c,hr,line)
    for ly in range(4):
        for i in range(30):
            th=TAU*(i+.5*(ly%2))/30+random.uniform(-.1,.1);f=abs((th+math.pi)%TAU-math.pi)
            if f<.75 and ly>0 and random.random()<.72: continue
            L=random.uniform(.16,.34)*(1 if f>.8 else .42);o=1.02+.03*ly;e=np.array(sk(th,1.35,o+.10+random.uniform(0,.10)));fl=np.array([math.sin(th),-math.cos(th),0])
            if f<.75: th2=th+.5*(1 if th%TAU<math.pi else -1);e=np.array(sk(th2,1.30,o+.12))
            j=np.array([random.uniform(-.03,.03) for _ in range(3)]);lock(c,[sk(th*1.0,.12+.15*ly,o),sk(th,.65,o+.06),e,e+fl*.030+np.array([0,.012,-L*.5])+j*.6,e+fl*(.020+random.uniform(0,.05))+np.array([0,.03,-L])+j],.026,.007,wh if random.random()<.38 else hr,.5,n=11,tip=.06)
    blade(c,False,.90,.036,'#c9ccd6','#2a2228','#8d6f3c');blade(c,True,.74,.034,'#c9ccd6','#5c1614','#8d6f3c',.24);fin2(c,'rival')
if __name__=='__main__':
    for n in sys.argv[3:]: globals()[n]()
