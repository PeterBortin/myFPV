#!/usr/bin/env python3
"""Збірка 1149: запікання моделей користувача з архівів tater-aircraft і tater-models (Tater Flight Sim, MIT © 2026 Jared Tate) у дані для гри.
   Вихід:  myFPV/assets/tat_own.js (F-16C, A-10C), tat_civ.js (Boeing 747-400, Cessna 172RG), tat_foe.js (МіГ-29, Су-25, Мі-24) — вантажаться у фоні, tatAddData(група, …)
           myFPV/assets/tat_veh.js — п'ять наземних машин (tatAddData('veh', …))
   Формат сітки той самий, що в bake42 (читає x42Geo): n, lo, hi, p (Uint16 xyz), nm (Int8 xyz), [uv (Uint16) + ulo/uhi], [c (Uint8 rgb)], ix (Uint16|Uint32).
   Простір моделі в грі: ніс у +z, вісь симетрії x = 0, низ коліс y = 0, вісь основного шасі (для літаків) або центр (для гелікоптера) z = 0.
   Наземні машини — ніс у +x (як техніка рушія після mlVeh).
   Руками дані не правити — перезапустити: python3 tools/liv49.py && python3 tools/bake49.py [air|veh] [ід…]"""
import sys, os, re, json, base64, math, io
import numpy as np
import meshoptimizer as mo
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__));ROOT=os.path.dirname(HERE);sys.path.insert(0,HERE)
from glb49 import Glb
SRC_A=os.environ.get('TAT_AIR','/home/claude/in1149/aircraft/tater-aircraft');SRC_M=os.environ.get('TAT_MOD','/home/claude/in1149/models/tater-models')
LIV=os.path.join(HERE,'out','liv');OUTD=os.path.join(HERE,'out');ASSETS=os.path.join(ROOT,'myFPV','assets')
def b64(a):return base64.b64encode(np.ascontiguousarray(a).tobytes()).decode()

# ───────────────────────── сітка: зварювання, спрощення, запис ─────────────────────────
def weld(P,A):
    """однакові вершини (позиція + атрибути) — в одну; повертає P, A, перенумерування"""
    k=np.concatenate([np.round(P,5),np.round(A,4)],axis=1) if A is not None and A.shape[1] else np.round(P,5)
    _,first,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
    return P[first],(A[first] if A is not None else None),inv
def drop_deg(I,P=None):
    F=I.reshape(-1,3);ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])
    if P is not None:
        a=np.linalg.norm(np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]),axis=1);ok&=a>1e-10
    return F[ok].reshape(-1)
def compact(P,A,I):
    u,inv=np.unique(I,return_inverse=True);return P[u],(A[u] if A is not None else None),inv.reshape(-1)
import ctypes
from meshoptimizer._loader import lib as _mo
_FP=ctypes.POINTER(ctypes.c_float);_UP=ctypes.POINTER(ctypes.c_uint)
_mo.meshopt_simplifyWithAttributes.restype=ctypes.c_size_t
_mo.meshopt_simplifyWithAttributes.argtypes=[_UP,_UP,ctypes.c_size_t,_FP,ctypes.c_size_t,ctypes.c_size_t,_FP,ctypes.c_size_t,_FP,ctypes.c_size_t,ctypes.POINTER(ctypes.c_ubyte),ctypes.c_size_t,ctypes.c_float,ctypes.c_uint,_FP]
_mo.meshopt_simplify.restype=ctypes.c_size_t
_mo.meshopt_simplify.argtypes=[_UP,_UP,ctypes.c_size_t,_FP,ctypes.c_size_t,ctypes.c_size_t,ctypes.c_size_t,ctypes.c_float,ctypes.c_uint,_FP]
def simplify(P,A,I,target,w=None,err=.05,lock=False):
    """meshoptimizer (напряму через ctypes): шви атрибутів (UV, колір) не рвуться; вершини лишаються з вихідних"""
    I=np.ascontiguousarray(I,np.uint32);n=len(I)
    if target*3>=n:return I.astype(np.int64)
    dst=np.zeros(n,np.uint32);Pf=np.ascontiguousarray(P,np.float32);opt=mo.SIMPLIFY_LOCK_BORDER if lock else 0;re_=ctypes.c_float(0)
    if A is not None and w is not None:
        Af=np.ascontiguousarray(A,np.float32);wf=np.ascontiguousarray(w,np.float32)
        k=_mo.meshopt_simplifyWithAttributes(dst.ctypes.data_as(_UP),I.ctypes.data_as(_UP),n,Pf.ctypes.data_as(_FP),len(Pf),12,Af.ctypes.data_as(_FP),4*Af.shape[1],wf.ctypes.data_as(_FP),len(wf),None,int(target)*3,float(err),opt,ctypes.byref(re_))
    else:k=_mo.meshopt_simplify(dst.ctypes.data_as(_UP),I.ctypes.data_as(_UP),n,Pf.ctypes.data_as(_FP),len(Pf),12,int(target)*3,float(err),opt,ctypes.byref(re_))
    return dst[:k].astype(np.int64)
def quant(P,N=None,U=None,C=None,I=None):
    """запис частини у форматі x42Geo"""
    n=len(P);lo=P.min(0);hi=P.max(0);hi=np.where(hi-lo<1e-6,lo+1e-6,hi)
    d=dict(n=int(n),lo=[round(float(v),4) for v in lo],hi=[round(float(v),4) for v in hi],p=b64(np.round((P-lo)/(hi-lo)*65535).astype(np.uint16)))
    if N is not None:
        l=np.linalg.norm(N,axis=1);N=N/np.maximum(l,1e-9)[:,None];d['nm']=b64(np.clip(np.round(N*127),-127,127).astype(np.int8))
    if U is not None:
        ulo=U.min(0);uhi=U.max(0);uhi=np.where(uhi-ulo<1e-6,ulo+1e-6,uhi);d['uv']=b64(np.round((U-ulo)/(uhi-ulo)*65535).astype(np.uint16));d['ulo']=[round(float(v),5) for v in ulo];d['uhi']=[round(float(v),5) for v in uhi]
    if C is not None:d['c']=b64(np.clip(np.round(C*255),0,255).astype(np.uint8))
    if n>65535:d['i32']=1;d['ix']=b64(I.astype(np.uint32))
    else:d['ix']=b64(I.astype(np.uint16))
    d['t']=int(len(I)//3);return d
def face_normals(P,I):
    F=I.reshape(-1,3);fn=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);a=np.linalg.norm(fn,axis=1);return fn/np.maximum(a,1e-12)[:,None],a
def crease_build(V,F,crease=40.0,corner=None):
    """нормалі зі зламом: V,F — зварена за позицією сітка; corner — словник атрибутів на кут грані {назва: масив [nf,3,k]}.
       Повертає вершини, розщеплені на зламах і там, де різняться атрибути."""
    nf=len(F);fn,fa=face_normals(V,F.reshape(-1));cosT=math.cos(math.radians(crease));inc=[[] for _ in range(len(V))]
    for f in range(nf):
        for k in range(3):inc[F[f,k]].append(f)
    clus=np.zeros((nf,3),np.int64);vn={}
    for v in range(len(V)):
        cl=[]
        for f in inc[v]:
            n=fn[f];best=-1;bd=-2
            for ci,(s,mem) in enumerate(cl):
                l=np.linalg.norm(s);d=float(np.dot(s/l,n)) if l>0 else 1.
                if d>bd:bd=d;best=ci
            if best>=0 and bd>=cosT:cl[best][0]=cl[best][0]+n*max(fa[f],1e-9);cl[best][1].append(f)
            else:cl.append([n*max(fa[f],1e-9),[f]])
        for ci,(s,mem) in enumerate(cl):
            l=np.linalg.norm(s);vn[(v,ci)]=s/l if l>0 else np.array([0,1,0.])
            for f in mem:
                for kk in range(3):
                    if F[f,kk]==v:clus[f,kk]=ci
    key2i={};OP=[];ON=[];OA={k:[] for k in (corner or {})};OI=[]
    for f in range(nf):
        for k in range(3):
            v=int(F[f,k]);ci=int(clus[f,k]);key=(v,ci)+tuple(tuple(np.round(corner[a][f,k],4)) for a in (corner or {}))
            i=key2i.get(key)
            if i is None:
                i=len(OP);key2i[key]=i;OP.append(V[v]);ON.append(vn[(v,ci)])
                for a in OA:OA[a].append(corner[a][f,k])
            OI.append(i)
    out=dict(P=np.array(OP),N=np.array(ON),I=np.array(OI,np.int64))
    for a in OA:out[a]=np.array(OA[a])
    return out
def box_uv(P,N,s):
    """проєкція кубом (метрів на один повтор текстури деталей); вершини вже розщеплені на зламах, тож вісь беремо з нормалі"""
    ax=np.argmax(np.abs(N),axis=1);U=np.zeros((len(P),2))
    m=ax==0;U[m]=np.stack([P[m,2],P[m,1]],1)/s;m=ax==1;U[m]=np.stack([P[m,0],P[m,2]],1)/s;m=ax==2;U[m]=np.stack([P[m,0],P[m,1]],1)/s;return U

# ───────────────────────── читання GLB: вузли з геометрією у світових координатах ─────────────────────────
def nodes(g):
    out=[]
    for i,n in enumerate(g.nodes):
        if 'mesh' not in n:continue
        W=g.world(i);inst=g.instances(i) or [np.eye(4)];prs=[]
        for pr in g.prims(n['mesh']):
            if pr['mode']!=4:continue
            for M in inst:
                X=W@M;P=(X[:3,:3]@pr['P'].T).T+X[:3,3];Nn=None
                if 'N' in pr:
                    R=np.linalg.inv(X[:3,:3]).T;Nn=(R@pr['N'].T).T;Nn/=np.maximum(np.linalg.norm(Nn,axis=1),1e-9)[:,None]
                I=pr['I']
                if np.linalg.det(X[:3,:3])<0:I=I.reshape(-1,3)[:,::-1].reshape(-1)
                prs.append(dict(P=P,N=Nn,U=pr.get('U'),C=(pr['C'][:,:3] if 'C' in pr else None),I=I,mat=pr['mat']))
        out.append(dict(i=i,path=g.path(i),name=g.name(i),prims=prs))
    return out
def node_by(g,rx):
    r=re.compile(rx)
    for i in range(len(g.nodes)):
        if r.search(g.path(i)):return i
    raise Exception('немає вузла '+rx)

# ───────────────────────── текстуровані літаки (tater-aircraft) ─────────────────────────
FLIP=np.diag([-1.,1.,-1.])                                             # ніс із −z у +z (поворот на 180° довкола y)
def mat_cls(mn):
    """клас матеріалу в грі: paint (атлас лівреї), parts (колір вершин), glass, None — не беремо"""
    if mn is None:return 'parts'
    if re.search(r'\.(hud|panel|screens)$',mn):return None
    if re.search(r'\.(paint|surfaces)$|^ac\.skin$|^ac\.fin$|^ac\.paint$',mn):return 'paint'
    if re.search(r'\.(canopy|glass)$',mn):return 'glass'
    return 'parts'
def srgb(c):return np.clip(c,0,1)**(1/2.2)
def tex_ac(id,cfg):
    g=Glb(os.path.join(SRC_A,cfg['src']));N=nodes(g);gy=cfg['ground'];zm=cfg['zmain'];sh=np.array([0,-gy,zm])     # після повороту: z' = −z + zm
    tog=lambda P:(P@FLIP.T)+sh;tov=lambda V:V@FLIP.T
    rules=[(re.compile(r),k,q) for r,k,q in cfg['rules']];simp=[(re.compile(r),q) for r,q in cfg.get('simp',[])]
    pdef={k:o for k,_,o in cfg['parts']};ppiv={}
    for k,rx,o in cfg['parts']:
        if rx is None:continue
        if isinstance(rx,tuple):                                       # ('anc', вузол із сіткою): найближчий предок із власним зсувом — це шарнір
            i=node_by(g,rx[1])
            while i in g.parent and np.allclose(g.local(i),np.eye(4),atol=1e-6):i=g.parent[i]
        else:i=node_by(g,rx)
        W=g.world(i);pv=tog(W[:3,3][None])[0];a=o.get('ax','x')
        if a=='x':ax=np.array([1.,0,0])
        elif a=='z':ax=np.array([0,0,1.])
        elif a=='y':ax=np.array([0,1.,0])
        else:
            ax=tov(W[:3,{'lx':0,'ly':1,'lz':2}[a]][None])[0];ax/=np.linalg.norm(ax);j={'lx':0,'ly':1,'lz':2}[a]
            if ax[j]<0:ax=-ax
        ppiv[k]=(pv,ax)
    buck={}                                                              # (частина, клас) → список (P,N,U,C,I)
    stat={}
    for nd in N:
        key='body';ratio=None
        for rx,k,q in rules:
            if rx.search(nd['path']):key=k;ratio=q;break
        if key=='drop':continue
        for rx,q in simp:
            if rx.search(nd['path']):ratio=q;break                      # точніше правило спрощення важить більше за частку з правила частини
        for pr in nd['prims']:
            mn=g.mats[pr['mat']].get('name') if pr['mat'] is not None else None;cls=mat_cls(mn)
            if cls is None:continue
            mat=g.mats[pr['mat']] if pr['mat'] is not None else {};bc=np.array(mat.get('pbrMetallicRoughness',{}).get('baseColorFactor',[1,1,1,1])[:3],float)
            P=tog(pr['P']);Nn=tov(pr['N']) if pr['N'] is not None else None;I=pr['I'];n=len(P);U=None;C=None
            if cls=='paint':
                U=pr['U'].copy() if pr['U'] is not None else np.zeros((n,2))
                if 'uvfix' in cfg:U=cfg['uvfix'](mn,U)
            elif cls=='parts':
                C=(pr['C'] if pr['C'] is not None else np.ones((n,3)))*bc;k2=cfg.get('dark',{})
                for rxd,kd in k2.items():
                    if re.search(rxd,nd['path']) or (mn and re.search(rxd,mn)):C=C*kd
                C=srgb(C)
            # спрощення вузла
            r=ratio if ratio is not None else cfg.get('def_',{}).get(cls,.5)
            A=[Nn] if Nn is not None else [];w=[.3,.3,.3] if Nn is not None else []
            if U is not None:A.append(U);w+=[.6,.6]
            if C is not None:A.append(C);w+=[.25,.25,.25]
            A=np.concatenate(A,axis=1) if A else None
            P2,A2,inv=weld(P,A);I2=drop_deg(inv[I],P2);t0=len(I2)//3
            if r<1 and t0>24:I2=drop_deg(simplify(P2,A2,I2,max(12,int(t0*r)),w=w if A2 is not None else None,err=cfg.get('err',.03)),P2)
            P2,A2,I2=compact(P2,A2,I2);o=0;Nn2=U2=C2=None
            if Nn is not None:Nn2=A2[:,o:o+3];o+=3
            if U is not None:U2=A2[:,o:o+2];o+=2
            if C is not None:C2=A2[:,o:o+3];o+=3
            if key in ppiv:P2=P2-ppiv[key][0]
            buck.setdefault((key,cls),[]).append((P2,Nn2,U2,C2,I2));s=stat.setdefault(key,[0,0]);s[0]+=t0;s[1]+=len(I2)//3
            if os.environ.get('VERB') and t0>300:print('     %-60s %-6s %6d → %5d'%(nd['path'][-60:],cls,t0,len(I2)//3))
    M=dict(n=cfg['n'],k=cfg['k'],parts=[]);tot=0
    def pack(key):
        out={}
        for cls in ('paint','parts','glass'):
            L=buck.get((key,cls))
            if not L:continue
            P=np.concatenate([q[0] for q in L]);off=np.cumsum([0]+[len(q[0]) for q in L[:-1]]);I=np.concatenate([q[4]+o for q,o in zip(L,off)])
            Nn=np.concatenate([q[1] if q[1] is not None else np.tile([0,1.,0],(len(q[0]),1)) for q in L])
            U=np.concatenate([q[2] for q in L]) if cls=='paint' else None;C=np.concatenate([q[3] for q in L]) if cls=='parts' else None
            out[cls]=quant(P,Nn,U,C,I)
        return out
    M['body']=pack('body');tot+=sum(v['t'] for v in M['body'].values())
    for k,rx,o in cfg['parts']:
        gq=pack(k)
        if not gq:print('   ! частина без геометрії',k);continue
        pv,ax=ppiv[k];e=dict(k=k,t=o['t'],pv=[round(float(v),4) for v in pv],ax=[round(float(v),4) for v in ax],geo=gq)
        for f in ('a','hide','sg'):
            if f in o:e[f]=o[f]
        M['parts'].append(e);tot+=sum(v['t'] for v in gq.values())
    # габарити, коробки влучань, точки
    allP=np.concatenate([q[0]+(ppiv[k][0] if k in ppiv else 0) for (k,c),L in buck.items() for q in L]);lo=allP.min(0);hi=allP.max(0)
    M['bb']=[round(float(v),3) for v in list(lo)+list(hi)];M['L']=round(float(hi[2]-lo[2]),2);M['W']=round(float(hi[0]-lo[0]),2);M['H']=round(float(hi[1]),2)
    def tb(b):
        a=tog(np.array([b[:3],b[3:]],float));return [round(float(v),2) for v in list(a.min(0))+list(a.max(0))]
    M['box']=[tb(b) for b in cfg['boxes']]
    M['pts']={k:[[round(float(v),3) for v in tog(np.array([p],float))[0]] for p in L] for k,L in cfg.get('pts',{}).items()}
    for k,rx in cfg.get('ptn',{}).items():                               # точки з вузлів (центр габариту вузла)
        r=re.compile(rx);L=[]
        for nd in N:
            if r.search(nd['path']):
                P=np.concatenate([tog(pr['P']) for pr in nd['prims']]);L.append([round(float(v),3) for v in (P.min(0)+P.max(0))/2])
        M['pts'][k]=L
    M['mat']=cfg['mat'];M['tex']=cfg['tex'];M['t']=int(tot)
    print('%-5s трикутників %6d → %6d | '%(id,sum(s[0] for s in stat.values()),tot)+' '.join('%s %d→%d'%(k,s[0],s[1]) for k,s in sorted(stat.items(),key=lambda q:-q[1][1])[:14]))
    return M

# опис частин: (ключ, вузол-шарнір, {t: gear|spin|flap|elev|rud|stab|spoil, ax: x|y|z — вісь у просторі гри, lx|ly|lz — місцева вісь вузла, a: кут прибирання, hide: сховати прибране})
def c172_uv(mn,U):
    H=2048+384
    if mn=='ac.fin':V=np.clip(U,0,1);return np.stack([V[:,0],(2048+V[:,1]*384)/H],1)
    if mn=='ac.paint':return np.tile([(523+.5)/1024,(5+.5)/H],(len(U),1))          # однотонна біла фарба крил — білий піксель атласа
    return np.stack([U[:,0],np.clip(U[:,1],0,1)*2048/H],1)
TEX_AC={
 'f16':dict(src='F-16C.glb',n='F-16C',k='jet',ground=-1.75,zmain=.5,tex='f16',err=.03,def_={'paint':.4,'parts':.4,'glass':.3},
   rules=[(r'cockpit\.panel|cockpit\.hud|gearDoors|ormationLights','drop',None),(r'cockpit\.interior','body',.06),(r'f16\.pilot','body',.22),
          (r'f16\.noseGear','gN',.32),(r'f16\.leftMainGear','gL',.32),(r'f16\.rightMainGear','gR',.32),(r'f16\.leftStab','sL',.9),(r'f16\.rightStab','sR',.9),
          (r'f16\.rudder','rud',.8),(r'flaperon\.left','fL',.7),(r'flaperon\.right','fR',.7)],
   simp=[(r'f16\.skin',.26),(r'axle',.3),(r'radome',.18),(r'canopy\.glass',.3),(r'canopy\.frame',.4),(r'Wing\.panel',.55),(r'f16\.lef\.',.3),(r'f16\.fin$',.55),(r'fin\.details',.4),
         (r'nozzle\.interior',.4),(r'store|aim9',.36),(r'intakeDuct',.3),(r'speedBrake',.3),(r'navLights|tailLight|strobe',.4),(r'tipStore',.6)],
   parts=[('gN',r'f16\.noseGear$',dict(t='gear',ax='x',a=1.62,hide=1)),('gL',r'f16\.leftMainGear$',dict(t='gear',ax='x',a=-1.5,hide=1)),('gR',r'f16\.rightMainGear$',dict(t='gear',ax='x',a=-1.5,hide=1)),
          ('sL',r'f16\.leftStab$',dict(t='stab',ax='lx')),('sR',r'f16\.rightStab$',dict(t='stab',ax='lx')),('rud',r'f16\.rudder\.pivot$',dict(t='rud',ax='ly')),
          ('fL',r'flaperon\.left\.pivot$',dict(t='flap',ax='lx')),('fR',r'flaperon\.right\.pivot$',dict(t='flap',ax='lx'))],
   dark={r'cockpit\.interior':.5},
   boxes=[[-.75,-1.,-8.4,.75,1.,5.6],[-4.6,-.5,-1.,4.6,-.1,3.1],[-.18,.5,2.2,.18,3.1,5.8],[-2.8,-.6,3.7,2.8,-.2,5.8],[-.5,.4,-6.1,.5,1.3,-2.6]],
   pts={'ex':[[0,-.05,5.4]],'gun':[[-.72,.3,-4.6]],'nav':[[-4.6,-.3,2.2],[4.6,-.3,2.2],[0,3.02,5.82]],'wh':[[0,-1.75,-3.5],[-1.18,-1.75,.5],[1.18,-1.75,.5]]},
   ptn={'st':r'f16\.(store|aim9)\.\d$'},
   mat={'paint':{'r':.55,'m':.2},'parts':{'r':.6,'m':.3},'glass':{'c':[.09,.07,.04],'o':.62,'r':.08,'m':.6}}),
 'a10':dict(src='A-10C.glb',n='A-10C',k='jet',ground=-1.95,zmain=.55,tex='a10',err=.03,def_={'paint':.45,'parts':.4,'glass':.3},
   rules=[(r'cockpit\.(screens|panel|hud)|gearDoors','drop',None),(r'cockpit\.interior','body',.06),(r'a10\.pilot','body',.22),(r'canopy\.frame','body',.4),
          (r'a10\.noseGear','gN',.3),(r'a10\.leftMainGear','gL',.3),(r'a10\.rightMainGear','gR',.3),(r'a10\.elevators','el',.9),(r'rudder\.left','rL',.8),(r'rudder\.right','rR',.8),
          (r'flap\.leftInner','f1',.9),(r'flap\.rightInner','f2',.9),(r'flap\.leftOuter','f3',.9),(r'flap\.rightOuter','f4',.9),(r'engine\.left\.fan','n1',.6),(r'engine\.right\.fan','n2',.6)],
   simp=[(r'a10\.skin',.26),(r'forwardSkin',.3),(r'centreWing',.5),(r'canopy\.glass',.3),(r'Wing\.panel',.6),(r'tail\.surfaces',.4),(r'nacelle',.4),(r'exhaust',.34),(r'pod\.',.4),(r'axle',.28),
         (r'store|Stores|stores',.28),(r'gun\.cluster',.4),(r'navLight|strobe',.4),(r'slat|decel',.6)],
   parts=[('gN',r'a10\.noseGear$',dict(t='gear',ax='x',a=-1.5,hide=1)),('gL',r'a10\.leftMainGear$',dict(t='gear',ax='x',a=-1.3)),('gR',r'a10\.rightMainGear$',dict(t='gear',ax='x',a=-1.3)),
          ('el',r'a10\.elevators\.pivot$',dict(t='elev',ax='lx')),('rL',r'rudder\.left\.pivot$',dict(t='rud',ax='ly')),('rR',r'rudder\.right\.pivot$',dict(t='rud',ax='ly')),
          ('f1',r'flap\.leftInner\.pivot$',dict(t='flap',ax='lx')),('f2',r'flap\.rightInner\.pivot$',dict(t='flap',ax='lx')),('f3',r'flap\.leftOuter\.pivot$',dict(t='flap',ax='lx')),('f4',r'flap\.rightOuter\.pivot$',dict(t='flap',ax='lx')),
          ('n1',r'engine\.left\.fan$',dict(t='spin',ax='lz')),('n2',r'engine\.right\.fan$',dict(t='spin',ax='lz'))],
   dark={r'cockpit\.interior':.5,r'canopy\.frame':.55},
   boxes=[[-.8,-1.1,-7.2,.8,1.1,9.],[-8.7,-.85,-.75,8.7,.15,2.3],[-2.2,.45,3.1,2.2,1.75,6.4],[-2.95,.3,7.2,2.95,.6,9.],[-2.97,-.3,7.2,-2.75,2.5,9.],[2.75,-.3,7.2,2.97,2.5,9.]],
   pts={'ex':[[-1.55,1.1,6.4],[1.55,1.1,6.4]],'gun':[[-.12,-.55,-7.3]],'nav':[[-8.72,-.14,.6],[8.72,-.14,.6],[0,.3,8.95]],'wh':[[.3,-1.95,-4.85],[-2.62,-1.95,.55],[2.62,-1.95,.55]]},
   ptn={'st':r'a10\.(store|airStore)\.\d$'},
   mat={'paint':{'r':.6,'m':.15},'parts':{'r':.6,'m':.3},'glass':{'c':[.05,.07,.06],'o':.6,'r':.08,'m':.6}}),
 'b747':dict(src='Boeing-747-400.glb',n='Boeing 747-400',k='liner',ground=-5.0,zmain=3.5,tex='b747',err=.02,def_={'paint':.5,'parts':.4,'glass':1},
   rules=[(r'gear\.nose','gN',.4),(r'gear\.wing\.left','gWL',.4),(r'gear\.wing\.right','gWR',.4),(r'gear\.body\.left','gBL',.4),(r'gear\.body\.right','gBR',.4),
          (r'engine1\.fan','n1',.3),(r'engine2\.fan','n2',.3),(r'engine3\.fan','n3',.3),(r'engine4\.fan','n4',.3),
          (r'flap\.left\.inboard','f1',1),(r'flap\.right\.inboard','f2',1),(r'flap\.left\.outboard','f3',1),(r'flap\.right\.outboard','f4',1),
          (r'spoiler\.left\.inboard','s1',1),(r'spoiler\.right\.inboard','s2',1),(r'spoiler\.left\.outboard','s3',1),(r'spoiler\.right\.outboard','s4',1)],
   simp=[(r'skin\.forward',.3),(r'skin\.centre',.3),(r'skin\.aft',.3),(r'fan\.blades',.3),(r'Wing\.panel',.6),(r'Wing\.parts',.5),(r'tail\.surfaces',.5),(r'nacelle',.26),(r'wheels',.1),(r'lenses|beacons',.4)],
   parts=[('gN',r'b747\.gear\.nose$',dict(t='gear',ax='x',a=-1.5,hide=1)),('gWL',r'b747\.gear\.wing\.left$',dict(t='gear',ax='z',a=-1.45,hide=1)),('gWR',r'b747\.gear\.wing\.right$',dict(t='gear',ax='z',a=1.45,hide=1)),
          ('gBL',r'b747\.gear\.body\.left$',dict(t='gear',ax='x',a=-1.5,hide=1)),('gBR',r'b747\.gear\.body\.right$',dict(t='gear',ax='x',a=-1.5,hide=1)),
          ('n1',r'engine1\.fan$',dict(t='spin',ax='lz')),('n2',r'engine2\.fan$',dict(t='spin',ax='lz')),('n3',r'engine3\.fan$',dict(t='spin',ax='lz')),('n4',r'engine4\.fan$',dict(t='spin',ax='lz')),
          ('f1',r'flap\.left\.inboard\.pivot$',dict(t='flap',ax='lx')),('f2',r'flap\.right\.inboard\.pivot$',dict(t='flap',ax='lx')),('f3',r'flap\.left\.outboard\.pivot$',dict(t='flap',ax='lx')),('f4',r'flap\.right\.outboard\.pivot$',dict(t='flap',ax='lx')),
          ('s1',r'spoiler\.left\.inboard\.pivot$',dict(t='spoil',ax='lx')),('s2',r'spoiler\.right\.inboard\.pivot$',dict(t='spoil',ax='lx')),('s3',r'spoiler\.left\.outboard\.pivot$',dict(t='spoil',ax='lx')),('s4',r'spoiler\.right\.outboard\.pivot$',dict(t='spoil',ax='lx'))],
   boxes=[[-3.3,-3.3,-32,3.3,5.3,-10],[-3.3,-3.3,-10,3.3,3.5,25],[-2.,-1.5,25,2.,3.2,38],[-12,-3.,-9,12,-.4,7],[-22,-2.2,0,-12,.3,12],[12,-2.2,0,22,.3,12],[-32,-.8,9,-22,1.6,18.5],[22,-.8,9,32,1.6,18.5],
          [-.6,3.,25,.6,14.5,38.5],[-11,.5,30,11,2.3,38.6],[-13.2,-3.6,-7.6,-10.6,-1.2,-1.5],[10.6,-3.6,-7.6,13.2,-1.2,-1.5],[-22.6,-2.9,.8,-19.8,.45,8.8],[19.8,-2.9,.8,22.6,.45,8.8]],
   pts={'ex':[[-21.2,-1.5,8.7],[-11.9,-2.4,.4],[11.9,-2.4,.4],[21.2,-1.5,8.7]],'nav':[[-32.1,1.5,18.3],[32.1,1.5,18.3],[0,2.,38.6]],'wh':[[0,-5,-23.6],[-5.5,-5,2.],[5.5,-5,2.],[-1.9,-5,5.1],[1.9,-5,5.1]]},
   mat={'paint':{'r':.42,'m':.1},'parts':{'r':.55,'m':.3},'glass':{'c':[.02,.03,.04],'o':.92,'r':.06,'m':.7}}),
 'c172':dict(src='Cessna-172RG.glb',n='Cessna 172RG',k='light',ground=-1.22,zmain=.45,tex='c172',err=.03,def_={'paint':.5,'parts':.35,'glass':.14},uvfix=c172_uv,
   rules=[(r'interior/panel|yoke|cabinTrim|noseDoors','drop',None),(r'cabinShell','body',.05),(r'cabinFurniture','body',.05),(r'part\.prop','prop',.22),
          (r'gear\.nose','gN',.2),(r'gear\.main\.left','gL',.18),(r'gear\.main\.right','gR',.18),(r'flap\.left','fL',1),(r'flap\.right','fR',1),(r'elevator','el',.5),(r'rudder','rud',.5)],
   simp=[(r'part\.fuselage/fuselage',.4),(r'cowl',.45),(r'details\.engine',.2),(r'wing\.(left|right)$',.45),(r'glass\.door',.14),(r'cabinFurniture',.025),(r'wheel\.',.16),(r'spinner',.2),(r'propBlades',.22),(r'tailplane',.5),(r'fin/#',.5),(r'gearWells',.3),(r'navLights|strobes|beacon',.3),(r'door\.',.6)],
   parts=[('prop',r'propHub$',dict(t='spin',ax='lz')),('gN',r'noseLeg\.upper$',dict(t='gear',ax='x',a=-1.5,hide=1)),('gL',r'leg\.left$',dict(t='gear',ax='x',a=1.38,hide=1)),('gR',r'leg\.right$',dict(t='gear',ax='x',a=1.38,hide=1)),
          ('fL',('anc',r'flap\.left'),dict(t='flap',ax='lx')),('fR',('anc',r'flap\.right'),dict(t='flap',ax='lx')),('el',('anc',r'/elevator/#\d+$'),dict(t='elev',ax='lx')),('rud',('anc',r'/rudder/#63'),dict(t='rud',ax='ly'))],
   dark={r'cabinShell':1.,r'cabinFurniture':.7,r'gearWells':.6},
   boxes=[[-.6,-.9,-2.3,.6,1.,3.],[-.3,-.45,3.,.3,.45,6.],[-5.45,.9,-.55,5.45,1.2,1.1],[-.1,.2,4.6,.1,1.5,6.],[-1.73,-.1,4.7,1.73,.1,5.9]],
   pts={'ex':[[.3,-.5,-1.6]],'nav':[[-5.46,1.05,.3],[5.46,1.05,.3],[0,0,6.]],'wh':[[0,-1.22,-1.25],[-1.27,-1.22,.45],[1.27,-1.22,.45]]},
   mat={'paint':{'r':.4,'m':.1},'parts':{'r':.6,'m':.25},'glass':{'c':[.03,.05,.06],'o':.78,'r':.06,'m':.6}}),
}
# ───────────────────────── прості моделі (tater-models): доробка й запікання ─────────────────────────
import low49 as low
UVS_AIR=2.4;UVS_VEH=1.7                                                   # метрів на один повтор фактури фарби
def lin(c):return tuple((v/255.)**2.2 for v in c)
FLAG3=[lin((232,232,232)),lin((33,70,160)),lin((184,36,44))]              # ворожий розпізнавальний знак проєкту — маленький триколор (без написів і зірок)
def low_nodes(path):
    g=Glb(path);out={}
    for i,n in enumerate(g.nodes):
        if 'mesh' not in n:continue
        W=g.world(i);L=[]
        for pr in g.prims(n['mesh']):
            P=(W[:3,:3]@pr['P'].T).T+W[:3,3];C=pr['C'][:,:3] if 'C' in pr else np.ones((len(P),3));L+=low.split_comps(P,C,pr['I'])
        out[g.name(i)]=dict(T=W[:3,3].copy(),comps=L)
    return out
def cat5(L):
    L=[q for q in L if len(q[4])]
    if not L:return None
    off=np.cumsum([0]+[len(q[0]) for q in L[:-1]]);return tuple(np.concatenate([q[k] for q in L]) for k in range(4))+(np.concatenate([q[4]+o for q,o in zip(L,off)]),)
def q5(t,pv=None):
    P,N,U,C,I=t
    if pv is not None:P=P-np.asarray(pv,float)
    return quant(P,N,U,np.clip(C,0,1),I)
def fin5(part,uvs,thr=40.):
    V,F,C=part;return low.finish(V,F,srgb(C),None,thr,uvs)
def flag_quad(V,F,w=.9):
    """прямокутна наліпка-заглушка → маленький триколор у її площині (три смуги), трохи над поверхнею"""
    P=V[F[0]];n=np.cross(P[1]-P[0],P[2]-P[0]);n/=np.linalg.norm(n);c=V.mean(0);up=np.array([0,1.,0])-n*n[1];up/=np.linalg.norm(up);sd=np.cross(up,n)
    hw=min(w,2*np.abs((V-c)@sd).max())/2;hh=hw*2/3;Vs=[];Fs=[];Cs=[]
    for k in range(3):
        y1=hh-k*hh*2/3;y0=y1-hh*2/3;o=len(Vs);Vs+=[c+sd*-hw+up*y0+n*.006,c+sd*hw+up*y0+n*.006,c+sd*hw+up*y1+n*.006,c+sd*-hw+up*y1+n*.006]
        Fs+=[[o,o+1,o+2],[o,o+2,o+3]];Cs+=[low.col3(FLAG3[k])]*2
    Vs=np.array(Vs);Fs=np.array(Fs,np.int64);Cs=np.array(Cs);P=Vs[Fs[0]]
    if np.dot(np.cross(P[1]-P[0],P[2]-P[0]),n)<0:Fs=Fs[:,::-1].copy()
    return Vs,Fs,Cs
def gear_leg(top,foot,r,w,n=1,sr=.07,col=(.42,.44,.45),door=None,gap=.0):
    """стійка шасі в просторі гри: top — вузол навіски (вісь прибирання), foot — центр осі коліс; n — коліс на осі. Повертає трикутники."""
    top=np.asarray(top,float);foot=np.asarray(foot,float);mid=top+(foot-top)*.55;parts=[low.cyl(top,mid,sr,col,seg=10),low.cyl(mid,foot,sr*.62,low.CHR,seg=10),low.cyl(mid+(top-mid)*.08,mid,sr*1.25,col,seg=10)]
    parts.append(low.cyl(top+np.array([0,-.02,-.28]),foot+(top-foot)*.42,sr*.45,col,seg=6))                                  # підкіс
    a=foot+(top-foot)*.36;parts.append(low.cyl(a+np.array([0,0,.05]),foot+np.array([0,.06,.16]),sr*.3,col,seg=5,caps=False));parts.append(low.cyl(foot+np.array([0,.06,.16]),foot,sr*.3,col,seg=5,caps=False))   # шліц-шарнір
    if n==1:parts.append(low.xform(low.tyre(r,w,axis=0,seg=16),t=foot+np.array([gap,0,0])))
    else:
        parts.append(low.cyl(foot-np.array([w*.9,0,0]),foot+np.array([w*.9,0,0]),sr*.5,col,seg=8))
        for sd in (-1,1):parts.append(low.xform(low.tyre(r,w,axis=0,seg=16),t=foot+np.array([sd*w*.78,0,0])))
    if door is not None:parts.append(low.box(door[0],door[1],door[2]))
    return low.merge(parts)
def low_ac(id,cfg):
    N=low_nodes(os.path.join(SRC_M,cfg['src']));sh=np.array([0,-cfg['ground'],cfg['zmain']]);tog=lambda P:(P@FLIP.T)+sh;body=[];t0=0;nflag=0;ndec=0
    for nm,nd in N.items():
        if nm in cfg.get('dropn',()):continue
        for V,F,C in nd['comps']:
            V=tog(V);t0+=len(F)
            if len(F)==2:                                                  # прямокутники-заглушки під знаки й номери
                c=C.reshape(-1,3).mean(0);ndec+=1
                if c.min()>.9 and cfg['flag'](nm,V.mean(0)):body.append(fin5(flag_quad(V,F,cfg.get('flagw',.9)),UVS_AIR));nflag+=1
                continue
            V2,F2,C2,cr=low.smooth(V,F,C,thr=cfg.get('thr',50.),eps=cfg.get('eps',(.004,.012)));body.append(low.finish(V2,F2,srgb(C2*cfg.get('tone',1.)),cr,40.,UVS_AIR))
    for q in cfg.get('extra',[]):body.append(fin5(q,UVS_AIR))
    M=dict(n=cfg['n'],k=cfg['k'],parts=[],low=1);B=cat5(body);M['body']={'parts':q5(B)};tot=M['body']['parts']['t'];allP=[B[0]]
    for g in cfg.get('gear',[]):
        t=fin5(gear_leg(g['top'],g['foot'],g['r'],g['w'],g.get('n',1),g.get('sr',.07),door=g.get('door')),UVS_AIR);e=dict(k=g['k'],t='gear',pv=[round(float(v),4) for v in g['top']],ax=g.get('ax',[1,0,0]),a=g['a'],hide=1,geo={'parts':q5(t,g['top'])});M['parts'].append(e);tot+=e['geo']['parts']['t'];allP.append(t[0])
    for r in cfg.get('rot',[]):
        t=fin5(r['geo'],UVS_AIR);e=dict(k=r['k'],t=r['t'],pv=[round(float(v),4) for v in r['pv']],ax=r['ax'],geo={'parts':q5(t,r['pv'])});M['parts'].append(e);tot+=e['geo']['parts']['t'];allP.append(t[0])
    if 'heli' in cfg:M['heli']=cfg['heli']
    allP=np.concatenate(allP);lo=allP.min(0);hi=allP.max(0);M['bb']=[round(float(v),3) for v in list(lo)+list(hi)];M['L']=round(float(hi[2]-lo[2]),2);M['W']=round(float(hi[0]-lo[0]),2);M['H']=round(float(hi[1]),2)
    M['box']=cfg['boxes'];M['pts']=cfg['pts'];M['mat']=cfg['mat'];M['t']=int(tot)
    print('%-5s трикутників %6d → %6d | заглушок %d, з них прапорців %d'%(id,t0,tot,ndec,nflag));return M
def rotor_main(hub,R,nb,chord,col,droop):
    parts=[low.cyl([0,-.34,0],[0,.1,0],.2,low.DRK,seg=10),low.cyl([0,-.02,0],[0,.14,0],.46,low.DRK,r1=.3,seg=10)]
    for i in range(nb):
        Ry=low.rot_axis([0,1,0],i/nb*2*math.pi);parts.append(low.xform(low.blade(.95,R,chord,col,th=.075,twist=.1,droop=droop,n=7,tip=col),R=Ry))
        parts.append(low.xform(low.cyl([.3,.02,0],[1.,.02,0],.075,low.STL,seg=6),R=Ry))
    return low.xform(low.merge(parts),t=hub)
def rotor_tail(hub,R,nb,chord,col):
    parts=[low.cyl([-.16,0,0],[.1,0,0],.12,low.DRK,seg=8)]
    for i in range(nb):
        b=low.blade(.22,R,chord,col,th=.045,twist=.06,droop=0,n=3,tip=col);b=low.xform(b,R=low.rot_axis([0,0,1],math.pi/2));parts.append(low.xform(b,R=low.rot_axis([1,0,0],i/nb*2*math.pi)))
    return low.xform(low.merge(parts),t=hub)
GRY=(.2,.22,.23)
LOW_AC={
 'mig29':dict(src='MiG-29.glb',n='МіГ-29',k='jet',ground=-2.3,zmain=.5,flag=lambda nm,c:nm=='tail',flagw=.7,
   gear=[dict(k='gN',top=[0,1.75,3.6],foot=[0,.29,3.72],r=.29,w=.16,n=2,a=-1.5,sr=.065),dict(k='gL',top=[-1.5,1.7,.1],foot=[-1.56,.42,0],r=.42,w=.26,a=1.5,sr=.085),dict(k='gR',top=[1.5,1.7,.1],foot=[1.56,.42,0],r=.42,w=.26,a=1.5,sr=.085)],
   boxes=[[-.6,1.6,3.5,.6,3.3,9.1],[-1.9,1.,-7.6,1.9,2.9,3.5],[-5.7,1.5,-3.6,5.7,2.5,.8],[-3.9,1.6,-7.6,3.9,2.2,-4.2],[-1.7,2.6,-6.4,1.7,4.7,-3.]],
   pts={'ex':[[-.75,2.3,-7.5],[.75,2.3,-7.5]],'gun':[[-1.,2.6,4.]],'st':[[-3.,1.5,-1.],[3.,1.5,-1.],[-4.2,1.5,-1.4],[4.2,1.5,-1.4]],'nav':[[-5.7,2.2,-3.],[5.7,2.2,-3.],[0,2.4,-7.6]],'wh':[[0,0,3.72],[-1.56,0,0],[1.56,0,0]]},
   mat={'parts':{'r':.56,'m':.22,'det':'air'}}),
 'su25':dict(src='Su-25.glb',n='Су-25',k='jet',ground=-1.7,zmain=-.5,flag=lambda nm,c:nm=='tail',flagw=.7,
   gear=[dict(k='gN',top=[0,1.5,3.5],foot=[0,.33,3.58],r=.33,w=.22,a=-1.5,sr=.07),dict(k='gL',top=[-1.2,1.5,.1],foot=[-1.25,.42,0],r=.42,w=.3,a=1.5,sr=.09),dict(k='gR',top=[1.2,1.5,.1],foot=[1.25,.42,0],r=.42,w=.3,a=1.5,sr=.09)],
   boxes=[[-.8,1.,-8.1,.8,2.9,7.2],[-7.2,1.6,-3.4,7.2,2.3,.5],[-2.45,2.2,-7.75,2.45,2.6,-4.4],[-.2,2.6,-7.75,.2,4.8,-4.4],[-1.52,1.2,-4.5,1.52,2.4,1.5]],
   pts={'ex':[[-1.2,1.9,-4.4],[1.2,1.9,-4.4]],'gun':[[.3,1.3,5.6]],'st':[[-2.2,1.25,-1.2],[2.2,1.25,-1.2],[-3.1,1.25,-1.2],[3.1,1.25,-1.2],[-4.,1.25,-1.2],[4.,1.25,-1.2],[-4.9,1.25,-1.2],[4.9,1.25,-1.2]],'nav':[[-7.2,1.9,-2.2],[7.2,1.9,-2.2],[0,4.7,-7.6]],'wh':[[0,0,3.58],[-1.25,0,0],[1.25,0,0]]},
   mat={'parts':{'r':.62,'m':.16,'det':'air'}}),
 'mi24':dict(src='Mi-24.glb',n='Мі-24',k='heli',ground=-1.54,zmain=-.8,flag=lambda nm,c:True,flagw=.6,dropn=('blades','tailRotor'),
   gear=[dict(k='gN',top=[0,.8,3.45],foot=[0,.24,3.5],r=.24,w=.13,n=2,a=-1.5,sr=.055),dict(k='gL',top=[-.95,.85,-.8],foot=[-1.5,.36,-.9],r=.36,w=.24,a=-1.45,sr=.07),dict(k='gR',top=[.95,.85,-.8],foot=[1.5,.36,-.9],r=.36,w=.24,a=-1.45,sr=.07)],
   rot=[dict(k='rot',t='rot',pv=[0,3.86,0],ax=[0,1,0],geo=rotor_main([0,3.86,0],8.65,5,.58,(.03,.034,.036),.42)),dict(k='tr',t='trot',pv=[.5,3.16,-8.83],ax=[1,0,0],geo=rotor_tail([.5,3.16,-8.83],1.95,3,.3,(.03,.034,.036)))],
   heli={'hub':[0,3.86,0],'thub':[.5,3.16,-8.83],'rr':8.65,'trr':1.95},
   boxes=[[-1.05,.4,-3.,1.05,3.9,7.75],[-.4,1.5,-9.4,.4,2.6,-3.],[-.3,2.,-9.9,.3,4.9,-8.2],[-3.4,.9,-1.3,3.4,1.9,.7]],
   pts={'ex':[[-.9,3.1,.6],[.9,3.1,.6]],'gun':[[0,.44,7.3]],'st':[[-1.75,.73,1.3],[1.75,.73,1.3],[-2.55,.56,1.3],[2.55,.56,1.3]],'nav':[[-3.4,1.2,-.3],[3.4,1.2,-.3],[0,4.9,-9.4]],'wh':[[0,0,3.5],[-1.5,0,-.9],[1.5,0,-.9]]},
   mat={'parts':{'r':.66,'m':.14,'det':'air'}}),
}
# ───────────────────────── наземні машини (tater-models) ─────────────────────────
RV=np.array([[0,0,-1.],[0,1,0],[1,0,0]])                                   # ніс із −z моделі в +x рушія: (x,y,z) → (−z, y, x)
def sstep(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def dirt(P,C):
    """бруд і пил знизу, темніше під днищем — у лінійному кольорі"""
    y=P[:,1];k=(.72+.28*sstep(.05,1.25,y))[:,None];d=((1-sstep(0,.95,y))*.3)[:,None];return C*k*(1-d)+np.array([.105,.09,.065])*d
def low_veh(id,cfg):
    N=low_nodes(os.path.join(SRC_M,cfg['src']));tov=lambda P:P@RV.T;t0=0;hull=[];tur=[];nd=0
    def running(V,C):
        lo,hi=low.bbox(V);c=(lo+hi)/2;s=hi-lo
        if abs(c[0])<cfg.get('rgx',.8) or c[1]>1.05:return False
        if s[1]>.25 and abs(s[1]-s[2])<.08*max(s[1],s[2]) and s[0]<.75:return True            # колесо, коток, маточина, барабан гусениці (циліндр з віссю впоперек)
        col=C.reshape(-1,3).mean(0);return bool(np.abs(col-np.array([.1,.09,.07])).max()<.02)      # полотно гусениці
    def proc(V,F,C,pv=None):
        V2,F2,C2,cr=low.smooth(V,F,C,thr=cfg.get('thr',50.),eps=cfg.get('eps',(.003,.009)));Ve=tov(V2);P,Nn,U,Cc,I=low.finish(Ve,F2,C2,cr,40.,UVS_VEH);return (P,Nn,U,srgb(dirt(P,Cc)*cfg.get('tone',1.)),I)
    for nm,n in N.items():
        for V,F,C in n['comps']:
            t0+=len(F)
            if nm!='turret' and running(V,C):nd+=1;continue
            (tur if nm=='turret' else hull).append(proc(V,F,C))
    def gen(part,dr=True):
        V,F,C=part;P,Nn,U,Cc,I=low.finish(V,F,C,None,40.,UVS_VEH);return (P,Nn,U,srgb(dirt(P,Cc) if dr else Cc),I)
    M=dict(n=cfg['n'],k='veh',low=1,wh=[]);circ=[]
    for W in cfg['wheels']:
        r=W['r'];w=W['w'];kind=W['kind'];geo=low.roadwheel(r,w,axis=2,col=cfg.get('wcol',(.07,.08,.04))) if kind=='road' else low.sprocket(r,w,axis=2) if kind=='spr' else low.roadwheel(r,w*.8,axis=2,col=(.1,.1,.09),seg=14) if kind=='idl' else low.tyre(r,w,axis=2,lugs=W.get('lugs',0),hub=W.get('hub',(.2,.21,.19)))
        t=gen(geo,False);inst=[[round(-z,3),round(W['y'],3),round(sd*W['x'],3)] for z in W['zs'] for sd in (-1,1)]
        M['wh'].append(dict(r=r,inst=inst,geo=q5(t),sh=1 if kind=='tyre' else 0))
        if kind!='tyre':circ+=[(-z,W['y'],r) for z in W['zs']]
    if cfg.get('track'):
        tw=cfg['track']
        for sd in (-1,1):hull.append(gen(low.track(circ,sd*tw['x'],tw['w'])))
    for q in cfg.get('extra',[]):(tur if q[0]=='tur' else hull).append(gen(q[1]))
    H=cat5(hull);M['hull']=q5(H);tot=M['hull']['t']+sum(W['geo']['t']*len(W['inst']) for W in M['wh']);allP=[H[0]]
    if tur:
        pv=tov(N['turret']['T'][None])[0];Tq=cat5(tur);M['tur']=dict(pv=[round(float(v),4) for v in pv],geo=q5(Tq,pv));tot+=M['tur']['geo']['t'];allP.append(Tq[0])
        if 'mz' in cfg:M['mz']=[round(float(v),3) for v in (tov(np.array([cfg['mz']],float))[0]-pv)]
    allP=np.concatenate(allP);lo=allP.min(0);hi=allP.max(0);M['L']=round(float(hi[0]-lo[0]),2);M['W']=round(float(hi[2]-lo[2]),2)
    M['H']=round(float(max(V[:,1].max() for n in N.values() for V,F,C in n['comps'])),2)          # висота корпусу з баштою — без антен (їй рівняються зона «дах» і очі екіпажу)
    M['bbm']=[round(float(v),3) for v in (-hi[2],lo[1],lo[0],-lo[2],hi[1],hi[0])];M['mat']={'parts':{'r':cfg.get('rough',.78),'m':.12,'det':'veh'}};M['t']=int(tot)
    print('%-6s трикутників %5d → %6d (корпус %d, башта %d, коліс %d) | прибрано ходової %d'%(id,t0,tot,M['hull']['t'],M['tur']['geo']['t'] if tur else 0,sum(len(W['inst']) for W in M['wh']),nd));return M
OLV=(.1,.11,.05);OLD=(.07,.08,.04)
def g_hl(x,y,z,r=.1):return [('hull',low.cyl([x-.1,y,z],[x+.04,y,z],r,OLD,seg=10)),('hull',low.cyl([x+.04,y,z],[x+.052,y,z],r*.8,(.55,.55,.46),seg=10))]
def g_hatch(x,y,z,r=.3,h=.05,k='hull'):return [(k,low.cyl([x,y,z],[x,y+h,z],r,OLV,seg=14)),(k,low.cyl([x+r*.55,y+h,z],[x+r*.55,y+h+.035,z],.028,low.DRK,seg=6))]
def g_ant(x,y,z,h=2.3,k='hull'):return [(k,low.cyl([x,y,z],[x,y+.14,z],.03,low.DRK,seg=6)),(k,low.cyl([x,y+.14,z],[x,y+h,z],.008,low.DRK,seg=4,caps=False))]
def g_cyl(p0,p1,r,col=OLD,seg=10,k='hull'):return [(k,low.cyl(p0,p1,r,col,seg=seg))]
def g_box(c,s,col=OLV,k='hull'):return [(k,low.box(c,s,col))]
def g_hooks(x,y,zs):return sum([g_box([x,y,z],[.12,.1,.06],low.DRK) for z in zs],[])
def g_smoke(x,y,z,sd,n=3,k='tur'):                                          # димові гранатомети на башті
    return sum([[(k,low.cyl([x-.02+i*.01,y+i*.085,z],[x+.3,y+i*.085+.1,z+sd*.08],.045,OLD,seg=8))] for i in range(n)],[])
LOW_VEH={
 't72':dict(src='T-72B.glb',n='Т-72Б',mz=[0,1.85,-6.75],track=dict(x=1.44,w=.58),
   wheels=[dict(kind='road',r=.37,w=.46,x=1.44,y=.42,zs=[-2.205,-1.34,-.48,.375,1.245,2.1]),dict(kind='idl',r=.3,w=.44,x=1.44,y=.5,zs=[-2.8]),dict(kind='spr',r=.33,w=.5,x=1.44,y=.52,zs=[2.8])],
   extra=g_hl(3.32,1.2,-.86)+g_hl(3.32,1.2,.86)+g_box([3.3,1.2,-.86],[.04,.3,.32],OLD)+g_box([3.3,1.2,.86],[.04,.3,.32],OLD)+g_hooks(3.46,.72,[-.75,.75])+g_hooks(-3.46,.8,[-.75,.75])
        +g_cyl([1.3,1.95,.78],[1.52,1.95,.78],.17,OLD,12,'tur')+g_cyl([1.52,1.95,.78],[1.535,1.95,.78],.14,(.3,.1,.09),12,'tur')+g_ant(-.55,2.15,-.75,2.4,'tur')
        +g_smoke(.75,1.78,-1.16,-1)+g_smoke(.75,1.78,1.16,1)+g_cyl([-1.2,1.05,-1.82],[-2.3,1.05,-1.82],.09,low.DRK,8)+g_box([-2.55,1.47,0],[1.,.04,1.5],OLD)),
 'bmp2':dict(src='BMP-2.glb',n='БМП-2',mz=[0,2.1,-4.53],track=dict(x=1.32,w=.3),
   wheels=[dict(kind='road',r=.325,w=.24,x=1.32,y=.4,zs=[-2.1,-1.22,-.34,.54,1.42,2.3]),dict(kind='spr',r=.33,w=.3,x=1.32,y=.53,zs=[-2.75]),dict(kind='idl',r=.29,w=.26,x=1.32,y=.5,zs=[2.75])],
   extra=g_hl(3.02,1.25,-.95)+g_hl(3.02,1.25,.95)+g_hooks(3.3,.85,[-.7,.7])+g_hatch(1.95,1.78,-.62,.3)+g_hatch(.95,1.78,-.62,.28)+g_box([1.6,1.8,.75],[1.1,.03,.6],OLD)
        +g_smoke(.55,2.02,-.93,-1)+g_smoke(.55,2.02,.93,1)+g_ant(-.35,2.33,-.6,2.3,'tur')+g_cyl([.78,2.38,.48],[.98,2.38,.48],.13,OLD,10,'tur')+g_cyl([.98,2.38,.48],[.995,2.38,.48],.105,(.3,.1,.09),10,'tur')
        +g_box([-3.4,1.5,-.5],[.05,.1,.12],low.DRK)+g_box([-3.4,1.5,.5],[.05,.1,.12],low.DRK)+g_cyl([-1.,1.83,1.26],[-2.6,1.83,1.26],.035,low.DRK,6)),
 'btr80':dict(src='BTR-80.glb',n='БТР-80',mz=[0,2.26,-3.45],
   wheels=[dict(kind='tyre',r=.56,w=.38,x=1.19,y=.56,zs=[-2.3,-.9,.9,2.3],lugs=14,hub=(.09,.1,.05))],
   extra=g_hl(3.75,1.52,-.82)+g_hl(3.75,1.52,.82)+g_box([3.74,1.52,-.82],[.03,.3,.3],OLD)+g_box([3.74,1.52,.82],[.03,.3,.3],OLD)+g_hooks(3.84,.95,[-.6,.6])+g_hatch(2.55,2.,-.55,.3)+g_hatch(2.55,2.,.55,.3)
        +g_hatch(-.2,2.,-.5,.32)+g_hatch(-.2,2.,.5,.32)+g_box([0,1.12,-1.19],[.8,.72,.05],OLD)+g_box([0,1.12,1.19],[.8,.72,.05],OLD)+g_box([0,.72,-1.22],[.8,.05,.18],OLD)+g_box([0,.72,1.22],[.8,.05,.18],OLD)
        +g_cyl([-2.3,1.78,-1.5],[-3.5,1.78,-1.5],.11,low.DRK,10)+g_cyl([-2.3,1.78,1.5],[-3.5,1.78,1.5],.11,low.DRK,10)+g_ant(-1.3,2.,.95,2.4)+g_box([3.55,.78,0],[.5,.04,2.1],OLD)
        +sum([g_box([x,1.6,sd*1.455],[.14,.1,.03],low.DRK) for x in (1.9,1.3,.7,-.9,-1.5) for sd in (-1,1)],[])+g_cyl([.1,2.3,-.62],[.42,2.3,-.62],.07,OLD,8,'tur')),
 'ural':dict(src='Ural-4320.glb',n='Урал-4320',
   wheels=[dict(kind='tyre',r=.54,w=.4,x=1.02,y=.54,zs=[-2.55,1.,2.4],lugs=14,hub=(.09,.1,.05))],
   extra=sum([g_box([3.56,1.5+i*.09,0],[.03,.035,.92],low.DRK) for i in range(-2,4)],[])+g_box([2.2,2.25,-1.36],[.05,.3,.18],low.DRK)+g_box([2.2,2.25,1.36],[.05,.3,.18],low.DRK)+g_cyl([2.05,2.2,-1.18],[2.2,2.25,-1.36],.015,low.DRK,4)+g_cyl([2.05,2.2,1.18],[2.2,2.25,1.36],.015,low.DRK,4)
        +g_cyl([.35,.95,-1.02],[1.2,.95,-1.02],.27,OLD,12)+g_cyl([-.6,.82,.55],[-3.2,.82,.55],.05,low.DRK,8)+g_box([-3.05,.75,-1.02],[.04,.55,.42],low.RUB)+g_box([-3.05,.75,1.02],[.04,.55,.42],low.RUB)+g_hooks(3.76,.95,[-.45,.45])
        +sum([g_box([x,1.47,sd*1.262],[.07,.52,.03],OLD) for x in (-3.3,-2.6,-1.9,-1.2,-.5,.2) for sd in (-1,1)],[])+sum([g_box([x,2.72,0],[.06,.04,2.46],(.24,.21,.12)) for x in (-3.2,-2.2,-1.2,-.2)],[])
        +g_box([1.38,2.08,-1.185],[1.,.5,.02],(.03,.04,.05))+g_box([1.38,2.08,1.185],[1.,.5,.02],(.03,.04,.05))+g_box([.95,1.55,-1.19],[.12,.04,.03],low.DRK)+g_box([.95,1.55,1.19],[.12,.04,.03],low.DRK)),
 'shilka':dict(src='ZSU-23-4_Shilka.glb',n='ЗСУ-23-4 «Шилка»',mz=[0,1.76,-3.7],track=dict(x=1.35,w=.36),
   wheels=[dict(kind='road',r=.325,w=.29,x=1.35,y=.38,zs=[-2.3,-1.38,-.46,.46,1.38,2.3]),dict(kind='idl',r=.28,w=.3,x=1.35,y=.47,zs=[-2.7]),dict(kind='spr',r=.32,w=.36,x=1.35,y=.5,zs=[2.7])],
   extra=g_hl(3.2,1.08,-.8)+g_hl(3.2,1.08,.8)+g_hooks(3.3,.72,[-.7,.7])+g_hatch(2.5,1.36,-.6,.3)+g_ant(-1.2,2.15,1.3,2.4,'tur')+g_box([-2.6,1.37,0],[1.1,.03,1.6],OLD)+g_cyl([-1.5,1.05,-1.68],[-2.5,1.05,-1.68],.08,low.DRK,8)
        +sum([g_cyl([3.5,y,z],[3.72,y,z],.045,low.DRK,8,'tur') for y in (1.65,1.87) for z in (-.55,.55)],[])),
}
def jpeg(im,q=84):
    b=io.BytesIO();im.convert('RGB').save(b,'JPEG',quality=q,optimize=True);return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode(),len(b.getvalue())
def liveries():
    T={};sz={}
    for k in ('f16','a10','b747'):T[k],sz[k]=jpeg(Image.open(os.path.join(LIV,k+'.png')))
    a=Image.open(os.path.join(LIV,'c172.png')).convert('RGB');f=Image.open(os.path.join(LIV,'c172fin.png')).convert('RGB');c=Image.new('RGB',(1024,2048+384),(242,243,238));c.paste(a,(0,0));c.paste(f,(0,2048));T['c172'],sz['c172']=jpeg(c)
    print('лівреї, КБ:',{k:v//1024 for k,v in sz.items()});return T

HEAD='/* моделі користувача з архівів tater-aircraft і tater-models (Tater Flight Sim, MIT © 2026 Jared Tate — assets/LICENSE-tater-MIT.txt), група «%s». Згенеровано tools/bake49.py — руками не правити. Вантажиться у фоні (tmod.js). */\n'
def write(g,D):
    p=os.path.join(ASSETS,'tat_%s.js'%g);s=HEAD%g+'tatAddData("%s",'%g+json.dumps(D,ensure_ascii=False,separators=(',',':'))+');\n';open(p,'w',encoding='utf8').write(s);print('→',p,len(s)//1024,'КБ')
GROUPS={'own':['f16','a10'],'civ':['b747','c172'],'foe':['mig29','su25','mi24']}
def main():
    what=sys.argv[1] if len(sys.argv)>1 else 'air'
    if what=='air':
        T=liveries()
        for g,ids in GROUPS.items():
            D=dict(v=1,tex={},m={})
            for id in ids:
                if id in TEX_AC:D['m'][id]=tex_ac(id,TEX_AC[id]);D['tex'][TEX_AC[id]['tex']]=T[TEX_AC[id]['tex']]
                else:D['m'][id]=low_ac(id,LOW_AC[id])
            write(g,D)
        old=os.path.join(ASSETS,'tat_air.js')
        if os.path.exists(old):os.remove(old)
    else:
        D=dict(v=1,m={})
        for id,cfg in LOW_VEH.items():D['m'][id]=low_veh(id,cfg)
        write('veh',D)
if __name__=='__main__':main()
