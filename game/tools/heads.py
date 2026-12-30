# MakeHuman data (CC0 1.0): unzip the PyPI wheel "anny" 0.6.2 and set MH to its anny/data/mpfb2 folder
# Real heads. Base shape, age, build and expression shapes come from the MakeHuman base mesh and targets (CC0),
# then fitted to the Quaternius skeleton. Loaded by chars2.py (exec), so it shares its helpers.
import gzip
lerp=lambda a,b,t:a+(b-a)*t
MH=os.environ.get('MH','/tmp/mh/x/anny/data/mpfb2/')
MORPHS=['blink','smile','sad','angry','open','wide']
def _load():
    V=[];VT=[];F=[];FT=[];J={};g=None
    for l in open(MH+'3dobjs/base.obj'):
        t=l.split()
        if not t: continue
        if t[0]=='v': V.append([float(x) for x in t[1:4]])
        elif t[0]=='vt': VT.append([float(x) for x in t[1:3]])
        elif t[0]=='g': g=t[1]
        elif t[0]=='f':
            q=[x.split('/') for x in t[1:]];i=[int(x[0])-1 for x in q]
            if g=='body': F.append(i);FT.append([int(x[1])-1 for x in q])
            elif g=='helper-upper-teeth': J.setdefault('TF',[]).append(i)
            elif g=='helper-lower-teeth': J.setdefault('TL',[]).append(i)
            elif g.startswith('joint'): J.setdefault(g[6:],set()).update(i)
    return np.array(V),np.array(VT),F,FT,J
_MH=None
def tg(V,p,k):
    if not k: return
    for l in gzip.open(MH+'targets/'+p+'.target.gz','rt'):
        t=l.split()
        if len(t)==4 and t[0][0]!='#': V[int(t[0])]+=k*np.array([float(x) for x in t[1:]])
def both(V,p,k):
    for s in 'lr': tg(V,p.replace('@',s),k)
EX='expression/units/asian/'
UNITS=dict(blink=[('eye-left-closure',1),('eye-right-closure',1)],
 smile=[('mouth-corner-puller',.85),('eye-left-slit',.25),('eye-right-slit',.25),('mouth-part-later',.12)],
 sad=[('eyebrows-left-inner-up',1),('eyebrows-right-inner-up',1),('mouth-depression',.75),('eye-left-slit',.22),('eye-right-slit',.22)],
 angry=[('eyebrows-left-down',1.1),('eyebrows-right-down',1.1),('nose-left-elevation',.7),('nose-right-elevation',.7),('mouth-retraction',.45),('eye-left-slit',.2),('eye-right-slit',.2)],
 open=[('mouth-open',.8)],
 wide=[('eye-left-opened-up',.9),('eye-right-opened-up',.9),('eyebrows-left-up',.9),('eyebrows-right-up',.9)])
def _cc(V,F):
    """one Catmull-Clark step on positions; returns verts, quads, and the source vertex of each new vertex group"""
    n=len(V);fp=np.array([V[f].mean(0) for f in F]);E={};
    for k,f in enumerate(F):
        for a,b in zip(f,f[1:]+f[:1]): E.setdefault((min(a,b),max(a,b)),[]).append(k)
    K=list(E);ei={e:i for i,e in enumerate(K)};mid=np.array([(V[a]+V[b])/2 for a,b in K])
    ep=np.array([(V[a]+V[b]+fp[E[(a,b)][0]]+fp[E[(a,b)][1]])/4 if len(E[(a,b)])==2 else (V[a]+V[b])/2 for a,b in K])
    nf=np.zeros(n);Fs=np.zeros((n,3));Rs=np.zeros((n,3));nr=np.zeros(n);bd=np.zeros((n,3));nb=np.zeros(n)
    for k,f in enumerate(F):
        for a in f: nf[a]+=1;Fs[a]+=fp[k]
    for i,(a,b) in enumerate(K):
        for q in(a,b):
            Rs[q]+=mid[i];nr[q]+=1
            if len(E[(a,b)])<2: bd[q]+=mid[i];nb[q]+=1
    m=np.maximum(nf,1)[:,None];P=(Fs/m+2*Rs/np.maximum(nr,1)[:,None]+(m-3)*V)/m;B_=nb>0;P[B_]=(bd[B_]/nb[B_][:,None]+V[B_])/2
    o=n;fo=n+len(K);Q=[]
    for k,f in enumerate(F):
        L=len(f)
        for i in range(L):
            a,b,z=f[i],f[(i+1)%L],f[i-1];Q.append([a,o+ei[(min(a,b),max(a,b))],fo+k,o+ei[(min(z,a),max(z,a))]])
    return np.vstack([P,ep,fp]),Q
def mhhead(c,skin,tex=(),eye='#3a2416',hair='#1a1210',sex='male',age='young',asian=1.,muscle='average',weight='average',brow=1.,browt=1.,lip='#a8584c',iris=.50,scale=1.,mid=None,morphs=MORPHS,stub=0.,zcut=1.405,neckw=1.,sub=1,eyes=1.,blush=.3,cover=None,wrinkle=0.):
    """tex = extra shape targets [(name,amount)]"""
    global _MH
    if _MH is None: _MH=_load()
    V0,VT,F,FT,J=_MH;V=V0.copy()
    a=dict(baby=('baby',1),child=('child',1),young=('young',1),old=('old',1))[age][0] if isinstance(age,str) else None
    mix={a:1.} if a else age
    for k,w in mix.items():
        tg(V,f'macrodetails/asian-{sex}-{k}',w*asian);tg(V,f'macrodetails/caucasian-{sex}-{k}',w*(1-asian));tg(V,f'macrodetails/universal-{sex}-{k}-{muscle}muscle-{weight}weight',w)
    for n,k in tex: both(V,n,k) if '@' in n else tg(V,n,k)
    M={}
    for m in morphs:
        X=V.copy()
        for n,k in UNITS[m]: tg(X,EX+n,k)
        M[m]=X
    jt=lambda n,X=V:X[list(J[n])].mean(0)
    E=jt('l-eye');hz=E[1];
    used=sorted({i for f in F for i in f if V[i][1]>jt('neck')[1]-1.2 and abs(V[i][0])<1.9})
    keep=set(used);sel=[k for k,f in enumerate(F) if all(i in keep for i in f)]
    # size: the widest part of the skull above the ears fits under the hair that is already modelled
    top=np.array([V[i] for i in used if hz+.35<V[i][1]<hz+.75]);W=(top[:,0].max()-top[:,0].min())/2;s=.0800*scale/W
    back=top[:,2].min();front=top[:,2].max()
    cy=(back+front)/2
    nb=np.array([V[i] for i in used if jt('neck')[1]-.25<V[i][1]<jt('neck')[1]+.05 and abs(V[i][0])<.75])
    ny=(nb[:,2].max()+nb[:,2].min())/2;chin=min(V[i][1] for i in used if V[i][2]>E[2]-.15 and abs(V[i][0])<.1 and V[i][1]>jt('jaw')[1]-.45)
    def fit(X):
        q=np.empty_like(X);q[:,0]=X[:,0]*s;q[:,2]=1.655+(X[:,1]-hz)*s;q[:,1]=.012-(X[:,2]-cy)*s
        # below the jaw the neck slides over the neck bone
        nz=np.clip((chin-.05-X[:,1])/1.2,0,1);nz=nz*nz*(3-2*nz);q[:,1]+=nz*(.022-(.012-(ny-cy)*s));q[:,0]*=1+(neckw-1)*nz;q[:,1]=q[:,1]*(1)+(q[:,1]-.02)*(neckw-1)*nz
        # the collar covers everything below the throat: keep it a plain round neck there
        lz=np.clip((1.520-q[:,2])/.045,0,1);dx=q[:,0];dy=q[:,1]-.018;r=np.hypot(dx,dy);lim=.0590*neckw+.020*(1-lz);f=np.where(r>lim,1+(lim/np.maximum(r,1e-6)-1)*np.minimum(1,lz*2),1.);on=q[:,2]<1.520;q[on,0]=(dx*f)[on];q[on,1]=(.018+dy*f)[on]
        return q
    P=fit(V);MP={m:fit(X) for m,X in M.items()}
    # what each vertex is: lips, inner mouth, from the mesh's own texture masks
    uv=np.zeros((len(V),2));
    for f,t in zip(F,FT):
        for i,j in zip(f,t): uv[i]=VT[j]
    msk={}
    for n in('lips','inside-mouth','eyelids'):
        im=bpy.data.images.load(MH+f'textures/mpfb_{n}.jpg',check_existing=True);w,h=im.size;px=np.array(im.pixels[:],'f4').reshape(h,w,-1)[:,:,0];msk[n]=px[np.clip((uv[:,1]*h).astype(int),0,h-1),np.clip((uv[:,0]*w).astype(int),0,w-1)]
    Fs=[F[k] for k in sel];ec={sg:np.array([sg*E[0]*s,.012-(E[2]-cy)*s,1.655]) for sg in(1,-1)};R=.1385*s*eyes
    att=np.stack([msk['lips'],msk['inside-mouth'],msk['eyelids']],1)
    ids=sorted({i for f in Fs for i in f});rm={i:k for k,i in enumerate(ids)};Fs=[[rm[i] for i in f] for f in Fs];P=P[ids];MP={m:X[ids] for m,X in MP.items()};att=att[ids]
    def sd(X): return _cc(X,Fs)
    if sub:
        Q,F2=sd(P);MP={m:sd(X)[0] for m,X in MP.items()};att,_=_cc(att,Fs);
    else: Q,F2=P,Fs
    F2=[f for f in F2 if min(Q[i][2] for i in f)>zcut-.012 and not(cover and all(cover(Q[i]) for i in f))]
    ids=sorted({i for f in F2 for i in f});rm={i:k for k,i in enumerate(ids)};F2=[[rm[i] for i in f] for f in F2];Q=Q[ids];MP={m:X[ids] for m,X in MP.items()};att=att[ids]
    lipc=np.array(hexc(lip));sk0=np.array(skin);bv=BVHTree.FromPolygons([tuple(p) for p in Q],F2)
    def col(i,p):
        p=Q[i];x,y,z=abs(p[0]),p[1],p[2];q=sk0.copy()
        q=q*(1+blush*math.exp(-((x-.040*scale)/.017)**2-((z-1.624)/.015)**2)*(y<-.03)*np.array([.10,-.30,-.30]))
        q=q*(1+.7*blush*math.exp(-(x/.012)**2-((z-1.625)/.012)**2)*(y<-.07)*np.array([.08,-.25,-.22]))
        if x>.066*scale and z>1.60: q=q*np.array([1.03,.86,.82])
        if stub: st=stub*smooth(1.628,1.602,z)*smooth(.0,-.03,y)*smooth(1.535,1.550,z);q=q*(1-st*np.array([.36,.30,.24]))
        d=np.linalg.norm(p-ec[1 if p[0]>0 else -1]);
        if y<ec[1][1]+.004: 
            rim=smooth(R*1.13,R*1.03,d);q=q*(1-rim*(.80 if z>1.6545 else .42));q=q*(1-.16*smooth(R*1.9,R*1.2,d)*np.array([.8,1.1,1.0]))
        q=q*(1-.10*smooth(1.575,1.55,z))
        a_=min(1,max(0,att[i][0]));q=q*(1-a_)+lipc*a_;b_=smooth(.3,.8,att[i][1]);q=q*(1-b_)+np.array([.16,.03,.035])*b_
        return tuple(np.clip(q,0,1))
    b=len(c.v);w=weights(Q,F2,['Head','neck_01','spine_03'],.012,10 if sub else 6)
    for i,p in enumerate(Q):
        if p[2]>1.60 or p[1]<-.045 and p[2]>1.56: w[i]={'Head':1.}
    c.add([tuple(p) for p in Q],[tuple(f) for f in F2],col,(FACE,.50),'root')
    for i in range(len(Q)): c.w[b+i]=w[i]
    mo=c.__dict__.setdefault('mo',{});D=np.stack([MP[m]-Q if m in MP else np.zeros_like(Q) for m in MORPHS],1)
    for i in range(len(Q)):
        if np.abs(D[i]).max()>2e-5: mo[b+i]=D[i]
    kd=KDTree(len(Q));[kd.insert(Vector(p),i) for i,p in enumerate(Q)];kd.balance()
    # eyes: real spheres; the shader paints the iris where the eye is looking
    for sg in(1,-1):
        o=ec[sg];n0=len(c.v);nu,nv=(20,9) if sub else (12,6)
        c.grid(lambda u,v:(o[0]+R*math.sin(math.pi*(.02+.60*v))*math.cos(TAU*u),o[1]-R*math.cos(math.pi*(.02+.60*v)),o[2]+R*math.sin(math.pi*(.02+.60*v))*math.sin(TAU*u)),nu,nv,(.93,.90,.87),(FACE,.02),'Head',True,False,True)
        for i in range(n0,len(c.v)): c.nn[i]=np.array(c.v[i])-o
    # teeth: two curved rows, a little behind the lips; the lower row follows the jaw
    mth=[k for k in range(len(Q)) if att[k][0]>.5 and abs(Q[k][0])<.012]
    fy=min(Q[k][1] for k in mth);lo=[Q[k][2] for k in mth];zc=(max(lo)+min(lo))/2;hw=max(abs(Q[k][0]) for k in range(len(Q)) if att[k][0]>.5)*.92
    c.mz=zc;c.hb=bv;c.jaw=(b,Q,kd)
    dop=np.zeros((len(MORPHS),3))
    if 'open' in M:
        ch=min(range(len(Q)),key=lambda k:abs(Q[k][0])*2+abs(Q[k][2]-(zc-.022))+max(0,Q[k][1]-fy-.02));dop[MORPHS.index('open')]=(MP['open'][ch]-Q[ch])*.92
    for up in(1,0):
        n0=len(c.v);nu=25 if sub else 11
        c.grid(lambda u,v:((u*2-1)*hw,fy+.0125+(u*2-1)**2*.017,zc+(.0010 if up else -.0012)+(1 if up else -1)*.0085*v-(.0014*(u*2-1)**2 if up else 0)),nu,2,lambda i,p:(.72,.66,.57) if sub==0 or i%2 else (.60,.54,.46),(SKIN,.32),'Head',False,bool(up),True)
        for k in range(n0,len(c.v)):
            c.nn[k]=np.array([c.v[k].x*12,-1.,0.])
            if not up: mo[k]=dop.copy()
    # brows: short hairs that ride on the skin
    hc=hexc(hair)
    for sg in(1,-1):
        N_=(34 if sub else 14) if brow else 0
        for k in range(N_):
            t=(k+random.uniform(-.4,.4))/N_;t=clamp(t);x=sg*(E[0]*s+(-.0185+.0405*t)*scale);z=1.655+(.0175+.0050*math.sin(math.pi*min(1,t*1.15+.05))-.0045*t*t)*scale+random.uniform(-1,1)*.0022*browt*(1-.6*t)
            r=bv.ray_cast(Vector((x,-.3,z)),Vector((0,1,0)),.6)
            if r[0] is None: continue
            p=r[0];n=r[1]*(1 if r[1].y<0 else -1);an=lerp(1.15,.05,clamp(t*2.2)) if t<.45 else lerp(.05,-.45,(t-.45)/.55);d=Vector((sg*math.cos(an),0,math.sin(an)));d=(d-n*d.dot(n)).normalized();L=(.0095 if sub else .013)*brow*(1-.35*t);u=n.cross(d)*(.00095 if sub else .0022)*browt
            A=p+n*.0007;Bp=p+d*L*.55+n*.0016;C=p+d*L+n*.0004;n0=len(c.v);c.add([A-u,A+u,Bp+u*.9,Bp-u*.9,C],[(0,1,2,3),(3,2,4)] ,hc,(HAIR,.6),'Head',True)
            j=kd.find(p)[1]
            for q_ in range(5): c.nn[n0+q_]=np.array(n)
            for q_ in range(5): mo[n0+q_]=D[j]
        # upper lashes
        o=ec[sg]
        if sub:
            for k in range(15):
                t=k/14;an=math.pi*(.10+.80*t);
                for rr in(1.0,):
                    x=o[0]+math.cos(an)*R*1.02*1.12;z=None
                    for zz in np.linspace(R*1.0,-R*.3,40):
                        rc=bv.ray_cast(Vector((x,-.3,o[2]+zz)),Vector((0,1,0)),.6)
                        if rc[0] is not None and (rc[0]-Vector(o)).length<R*1.13 and rc[0].y<o[1]+R*.35: continue
                        if rc[0] is not None and rc[0].y<o[1]+.002: z=o[2]+zz;hit=rc[0]
                        elif z is not None: break
                    if z is None: continue
                    dv=Vector((math.cos(an)*.55,-.9,.42)).normalized();L=.0052*(1+.5*abs(math.cos(an)))*(1.35 if sex=='female' else .8);u=Vector((.0007,0,0));n0=len(c.v)
                    c.add([hit-u,hit+u,hit+dv*L],[(0,1,2)],hexc('#120c0c'),(HAIR,.6),'Head',True);j=kd.find(hit)[1]
                    for q_ in range(3): mo[n0+q_]=D[j]
    return Q
