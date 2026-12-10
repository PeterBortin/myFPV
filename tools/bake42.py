#!/usr/bin/env python3
"""Збірка 1142: запікання моделей користувача (гелікоптери й іржава рештка авто) у дані для гри.
   Вихід:  myFPV/assets/h42_air.js  — гелікоптери (вантажиться у фоні, h42AddData)
           tools/out/wr42data.js    — рештка авто (вшивається в main.js як const WR42D)
   Формат частини: n, lo, hi, p (Uint16 xyz), nm (Int8 xyz), [uv (Uint16) + ulo/uhi], [c (Uint8 rgb)], ix (Uint16|Uint32), g [[start,count,mat]...]
   Руками не правити дані — перезапустити: python3 tools/bake42.py"""
import sys, os, json, base64, math, io
import numpy as np
import pyfqmr

SRC = '/mnt/user-data/uploads/New models'
BELL = '/tmp/claude-0/-home-claude/4bcf48df-7541-5d13-be21-22a14f3e77dc/scratchpad/nm/x/bus_mainbody.obj'
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# ───────────────────────── OBJ ─────────────────────────
def load_obj(path):
    V=[];VT=[];F=[];FT=[];M=[];mats=[];mat=None
    with open(path,encoding='utf8',errors='replace') as f:
        for line in f:
            if line.startswith('v '):
                p=line.split();V.append((float(p[1]),float(p[2]),float(p[3])))
            elif line.startswith('vt '):
                p=line.split();VT.append((float(p[1]),float(p[2])))
            elif line.startswith('f '):
                idx=[];tdx=[]
                for q in line.split()[1:]:
                    s=q.split('/');i=int(s[0]);idx.append(i-1 if i>0 else len(V)+i)
                    if len(s)>1 and s[1]:
                        t=int(s[1]);tdx.append(t-1 if t>0 else len(VT)+t)
                    else: tdx.append(-1)
                for k in range(1,len(idx)-1):
                    F.append((idx[0],idx[k],idx[k+1]));FT.append((tdx[0],tdx[k],tdx[k+1]));M.append(mat)
            elif line.startswith('usemtl'):
                mat=line.split(None,1)[1].strip()
                if mat not in mats: mats.append(mat)
            # рядки 'l' (ребра без граней) і 'p' пропускаються — це «зайві лінії» з експорту
    return dict(V=np.array(V,float),F=np.array(F,np.int64),FT=np.array(FT,np.int64),VT=np.array(VT,float) if VT else np.zeros((0,2)),
                M=np.array([mats.index(m) if m in mats else 0 for m in M]),mats=mats)

def components(F,nv):
    parent=np.arange(nv)
    def find(a):
        r=a
        while parent[r]!=r: r=parent[r]
        while parent[a]!=r:
            n=parent[a];parent[a]=r;a=n
        return r
    for a,b,c in F:
        ra=find(a)
        for x in (b,c):
            rx=find(x)
            if rx!=ra: parent[rx]=ra
    return np.array([find(i) for i in range(nv)])

def weld(V,F,eps=1e-5):
    q=np.round(V/eps).astype(np.int64)
    _,first,inv=np.unique(q,axis=0,return_index=True,return_inverse=True)
    inv=inv.reshape(-1)
    return V[first],inv[F]

def drop_degenerate(F):
    ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])
    return F[ok]

def decimate(V,F,target,border=True,aggr=6.0):
    if len(F)<=target: return V,F
    s=pyfqmr.Simplify();s.setMesh(V.astype(np.float64),F.astype(np.int32))
    s.simplify_mesh(target_count=int(target),aggressiveness=aggr,preserve_border=border,verbose=0)
    v,f,_=s.getMesh()
    f=drop_degenerate(np.asarray(f,np.int64))
    return np.asarray(v,float),f

def sub(V,F):
    u,inv=np.unique(F.reshape(-1),return_inverse=True)
    return V[u],inv.reshape(-1,3)

# ───────────────────────── нормалі зі зламом, проєкція кубом ─────────────────────────
def build(V,F,G,crease=40.0,box_uv=None,uv=None,colfn=None):
    """V,F — сітка; G — номер матеріалу на грань; box_uv — масштаб (м на 1 повтор) для проєкції кубом або None;
       uv — (UV на кут грані: масив [nf,3,2]) або None; colfn(p,n,mat) -> rgb 0..1.
       Повертає вершини, згруповані за матеріалом (групи), з розщепленням на зламах."""
    nf=len(F)
    P=V[F]                                   # nf,3,3
    fn=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);fa=np.linalg.norm(fn,axis=1);fn=fn/np.maximum(fa,1e-12)[:,None]
    ax=np.argmax(np.abs(fn),axis=1)          # вісь проєкції
    cosT=math.cos(math.radians(crease))
    inc=[[] for _ in range(len(V))]
    for f in range(nf):
        for k in range(3): inc[F[f,k]].append(f)
    # кластер нормалей на вершину
    clus=np.zeros((nf,3),np.int64)
    vnorm={}
    for v in range(len(V)):
        cl=[]                                 # [sumN, members]
        for f in inc[v]:
            n=fn[f];best=-1;bd=-2
            for ci,(s,mem) in enumerate(cl):
                l=np.linalg.norm(s);d=np.dot(s/l,n) if l>0 else 1
                if d>bd: bd=d;best=ci
            if best>=0 and bd>=cosT:
                cl[best][0]+=n*max(fa[f],1e-9);cl[best][1].append(f)
            else:
                cl.append([n*max(fa[f],1e-9),[f]])
        for ci,(s,mem) in enumerate(cl):
            l=np.linalg.norm(s);vnorm[(v,ci)]=s/l if l>0 else np.array([0,1,0.])
            for f in mem:
                for kk in range(3):
                    if F[f,kk]==v: clus[f,kk]=ci
    # вихідні вершини: ключ (v, кластер, вісь, група, [uv])
    order=np.argsort(G,kind='stable')
    key2i={};OP=[];ON=[];OU=[];OC=[];OI=[];groups=[]
    for f in order:
        g=int(G[f])
        if not groups or groups[-1][2]!=g: groups.append([len(OI),0,g])
        for k in range(3):
            v=int(F[f,k]);ci=int(clus[f,k])
            if uv is not None:
                u=uv[f,k];key=(v,ci,g,round(float(u[0]),5),round(float(u[1]),5))
            elif box_uv is not None:
                key=(v,ci,g,int(ax[f]))
            else:
                key=(v,ci,g)
            i=key2i.get(key)
            if i is None:
                i=len(OP);key2i[key]=i;p=V[v];n=vnorm[(v,ci)];OP.append(p);ON.append(n)
                if uv is not None: OU.append(uv[f,k])
                elif box_uv is not None:
                    a=int(ax[f]);s=box_uv
                    if a==0: OU.append((p[2]/s,p[1]/s))
                    elif a==1: OU.append((p[0]/s,p[2]/s))
                    else: OU.append((p[0]/s,p[1]/s))
                if colfn: OC.append(colfn(p,n,g))
            OI.append(i)
        groups[-1][1]+=3
    out=dict(P=np.array(OP),N=np.array(ON),I=np.array(OI,np.int64),groups=groups)
    if OU: out['U']=np.array(OU)
    if OC: out['C']=np.array(OC)
    return out

def b64(a): return base64.b64encode(a.tobytes()).decode('ascii')

def pack(m,nd=4):
    P=m['P'];lo=P.min(0);hi=P.max(0);rng=np.maximum(hi-lo,1e-6)
    q=np.round((P-lo)/rng*65535).clip(0,65535).astype('<u2')
    nm=np.round(m['N']*127).clip(-127,127).astype('i1')
    n=len(P)
    d={'n':n,'lo':[round(float(x),nd) for x in lo],'hi':[round(float(x),nd) for x in hi],'p':b64(q),'nm':b64(nm)}
    if 'U' in m:
        U=m['U'];ulo=U.min(0);uhi=U.max(0);ur=np.maximum(uhi-ulo,1e-6)
        d['ulo']=[round(float(x),5) for x in ulo];d['uhi']=[round(float(x),5) for x in uhi]
        d['uv']=b64(np.round((U-ulo)/ur*65535).clip(0,65535).astype('<u2'))
    if 'C' in m:
        d['c']=b64(np.round(np.clip(m['C'],0,1)*255).astype('u1'))
    I=m['I']
    if n<65536: d['ix']=b64(I.astype('<u2'))
    else: d['ix']=b64(I.astype('<u4'));d['i32']=1
    d['g']=[[int(a),int(b),int(c)] for a,b,c in m['groups']]
    d['tris']=int(len(I)//3)
    return d

# ───────────────────────── Black Hawk ─────────────────────────
def bake_bh():
    d=load_obj(SRC+'/Helicopter/Material/helicopter.obj')
    V,F,M,mats=d['V'],d['F'],d['M'],d['mats']
    mi={m:i for i,m in enumerate(mats)}
    lab=components(F,len(V));fl=lab[F[:,0]]
    hub=np.array([0.0,3.77,0.143]);thub=np.array([0.17,3.253,-9.285])
    part=np.zeros(len(F),np.int64)            # 0 корпус, 1 несучий гвинт, 2 хвостовий
    for c in np.unique(fl):
        sel=fl==c;vi=np.unique(F[sel]);lo=V[vi].min(0);hi=V[vi].max(0);ce=(lo+hi)/2;ext=hi-lo
        if lo[1]>=3.6 and math.hypot(ce[0]-hub[0],ce[2]-hub[2])<9.5: part[sel]=1
        elif np.linalg.norm(ce-thub)<0.75 and ext[2]<1.25 and lo[0]>0.05: part[sel]=2
    # матеріали гри: 0 корпус (камуфляж), 1 скло, 2 темне (вихлоп, шини), 3 деталі (диски, дрібниці), 4 лопаті, 5 смуги лопатей
    def gmat(m,p):
        n=mats[m]
        if p>0: return 5 if n=='col_master' else 4
        return {'col_1':0,'col_2':1,'col_master':2,'Material':2,'col_3':3}.get(n,0)
    G=np.array([gmat(M[i],part[i]) for i in range(len(F))])
    # початок: вісь гвинта — x=z=0, низ коліс — y=0
    y0=V[:,1].min();V=V-np.array([hub[0],y0,hub[2]]);hub=hub-np.array([hub[0],y0,hub[2]]);thub=thub-np.array([0.0,y0,0.143])
    # цілі трикутників на матеріал і частину
    TGT={(0,0):10500,(0,1):800,(0,2):1500,(0,3):1400,(1,4):700,(1,5):160,(1,3):500,(1,2):200,(2,4):420,(2,3):300,(2,5):60,(2,2):60}
    out={}
    for p,name in [(0,'body'),(1,'rotor'),(2,'tail')]:
        VV=[];FF=[];GG=[];off=0
        for g in sorted(set(G[part==p])):
            sel=(part==p)&(G==g);sv,sf=sub(V,F[sel]);sv,sf=weld(sv,sf);sf=drop_degenerate(sf)
            t=TGT.get((p,g),max(60,len(sf)//4))
            dv,df=decimate(sv,sf,t,border=True)
            VV.append(dv);FF.append(df+off);GG.append(np.full(len(df),g));off+=len(dv)
            print('  bh',name,'mat',g,len(sf),'->',len(df))
        VV=np.concatenate(VV);FF=np.concatenate(FF);GG=np.concatenate(GG)
        # кіптява за вихлопами (лише корпус): темніше позаду й над соплами, униз до хвостової балки
        def col(pv,n,g):
            if g!=0: return (1,1,1)
            x,y,z=pv;k=1.0
            for sx in (-1,1):
                dx=x*sx-1.55
                if z< -1.5 and dx>-0.9:
                    t=min(1,(-1.5-z)/6.0);w=math.exp(-((y-(2.05-0.25*t))**2)/(0.32+0.25*t)**2)*math.exp(-max(0,abs(dx)-0.15)**2/0.5**2)
                    k-=0.55*w*(1-0.6*t)
            k-=0.18*max(0,(0.9-y))/0.9*(1 if n[1]<0 else 0.4)   # затінений низ
            k=max(0.25,k);return (k,k*0.98,k*0.95)
        m=build(VV,FF,GG,crease=38,box_uv=4.0 if p==0 else None,colfn=col if p==0 else None)
        out[name]=pack(m)
    out['hub']=[round(float(x),4) for x in hub];out['thub']=[round(float(x),4) for x in thub];out['tax']='x'
    return out

# ───────────────────────── Bell 206 ─────────────────────────
def bake_bell():
    d=load_obj(BELL)
    V,F,M,mats=d['V'],d['F'],d['M'],d['mats']
    mi={m:i for i,m in enumerate(mats)}
    hub=np.array([-226.74,195.07,146.06])
    # вісь фюзеляжу — уздовж лопатей несучого гвинта (у моделі лопаті стоять уздовж фюзеляжу)
    bl=np.isin(M,[mi['elysee']]);vb=np.unique(F[bl]);P=V[vb];P=P[P[:,1]>195.0]
    c=P[:,[0,2]].mean(0);U,S,Wt=np.linalg.svd(P[:,[0,2]]-c);ax=Wt[0]
    # знак: ніс там, де скло
    gl=V[np.unique(F[M==mi['glass']])][:,[0,2]].mean(0)
    if np.dot(gl-hub[[0,2]],ax)<0: ax=-ax
    yaw=math.atan2(ax[0],ax[1])               # кут осі від +z
    cs,sn=math.cos(-yaw),math.sin(-yaw)
    X=V[:,0]-hub[0];Z=V[:,2]-hub[2]
    V2=np.stack([X*cs+Z*sn,V[:,1],-X*sn+Z*cs],1)
    S=0.6;y0=V2[:,1].min();V2[:,1]-=y0;V2*=S
    hubL=np.array([0.0,(hub[1]-y0)*S,0.0])
    lab=components(F,len(V2));fl=lab[F[:,0]]
    part=np.zeros(len(F),np.int64)
    rot_m={mi['elysee'],mi['elyseepart'],mi['rotpart']}
    # хвіст: найдальша точка назад
    zt=V2[:,2].min()
    tail_c=None
    for cI in np.unique(fl):
        sel=fl==cI;vi=np.unique(F[sel]);lo=V2[vi].min(0);hi=V2[vi].max(0);ce=(lo+hi)/2;ms=set(M[sel].tolist())
        if ms<=rot_m|{mi['whitestripes']} and lo[1]>hubL[1]-0.75 and math.hypot(ce[0],ce[2])<7: part[sel]=1
        elif ms<=({mi['elysee'],mi['whitestripes'],mi['elyseepart'],mi['rotpart']}) and ce[2]<zt+1.6: part[sel]=2
    tv=np.unique(F[part==2]);tlo=V2[tv].min(0);thi=V2[tv].max(0);thub=(tlo+thi)/2
    # матеріали: 0 біла фарба, 1 синя, 2 скло, 3 темне (вихлоп, решітки, щогла), 4 червоне (вогні), 5 лопаті, 6 маточина
    def gmat(m,p):
        n=mats[m]
        if p>0: return 6 if n in ('elyseepart','rotpart') else 5
        return {'whitepaint':0,'whitestripes':0,'bluepaint':1,'glass':2,'exhausts':3,'empty':3,'rotpart':3,'elyseepart':3,'elysee':0,'redlights':4}.get(n,0)
    G=np.array([gmat(M[i],part[i]) for i in range(len(F))])
    TGT={(0,0):7600,(0,1):3000,(0,2):700,(0,3):1100,(0,4):60,(1,5):520,(1,6):520,(2,5):260,(2,6):80}
    NOB={(0,3),(1,6),(2,5),(2,6)}             # темні решітки, маточина й хвостовий гвинт — без збереження країв (інакше не спрощуються)
    out={}
    for p,name in [(0,'body'),(1,'rotor'),(2,'tail')]:
        VV=[];FF=[];GG=[];off=0
        for g in sorted(set(G[part==p])):
            sel=(part==p)&(G==g);sv,sf=sub(V2,F[sel]);sv,sf=weld(sv,sf,1e-6);sf=drop_degenerate(sf)
            t=TGT.get((p,g),max(60,len(sf)//5))
            dv,df=decimate(sv,sf,t,border=(p,g) not in NOB)
            VV.append(dv);FF.append(df+off);GG.append(np.full(len(df),g));off+=len(dv)
            print('  bell',name,'mat',g,len(sf),'->',len(df))
        VV=np.concatenate(VV);FF=np.concatenate(FF);GG=np.concatenate(GG)
        m=build(VV,FF,GG,crease=40)
        out[name]=pack(m)
    out['hub']=[round(float(x),4) for x in hubL];out['thub']=[round(float(x),4) for x in thub];out['tax']='x'
    print('  bell size',(V2.max(0)-V2.min(0)).round(2),'hub',hubL.round(2),'thub',thub.round(2))
    return out

# ───────────────────────── іржава рештка авто ─────────────────────────
def bake_wreck():
    from PIL import Image
    Image.MAX_IMAGE_PIXELS=None
    car=load_obj(SRC+'/57-exported-images/Rusted Car.obj');seat=load_obj(SRC+'/57-exported-images/Rusted Car Seats.obj')
    S=0.245
    def prep(d,shift):
        V=d['V'].copy()+np.array(shift);F=d['F'];lab=components(F,len(V));fl=lab[F[:,0]]
        u,c=np.unique(fl,return_counts=True);keep=np.isin(fl,u[c>=10])          # дрібне сміття з експорту геть
        F=F[keep];FT=d['FT'][keep]
        uv=d['VT'][FT] if len(d['VT']) else None
        return V,F,uv
    cV,cF,cUV=prep(car,[0,0,0])
    ccz=(car['V'][:,2].min()+car['V'][:,2].max())/2;ccx=(car['V'][:,0].min()+car['V'][:,0].max())/2
    sV,sF,sUV=prep(seat,[0,0,ccz-(seat['V'][:,2].min()+seat['V'][:,2].max())/2])   # сидіння були зсунуті вбік — ставимо по осі кузова
    def tolocal(V):                         # довжина — уздовж z, центр кузова — 0, низ — 0, масштаб
        X=(V[:,0]-ccx)*S;Y=V[:,1]*S;Z=(V[:,2]-ccz)*S
        return np.stack([-Z,Y,X],1)
    cV=tolocal(cV);sV=tolocal(sV)
    # спрощення: текстура іржі — однорідна, тож UV рахуються проєкцією кубом (2 м на повтор), а сітку можна спростити
    def simp(V,F,t):
        v,f=weld(V,F,1e-5);f=drop_degenerate(f);return decimate(v,f,t,border=True)
    bV,bF=simp(cV,cF,4600);sV2,sF2=simp(sV,sF,1500)
    print('  wreck decimate body',len(cF),'->',len(bF),'seats',len(sF),'->',len(sF2))
    m1=build(bV,bF,np.zeros(len(bF),int),crease=48,box_uv=2.0)
    m2=build(sV2,sF2,np.zeros(len(sF2),int),crease=48,box_uv=1.0)
    cV,cF,sV,sF=bV,bF,sV2,sF2
    im=Image.open(SRC+'/57-exported-images/Car Uv.png').convert('RGB').resize((512,512),Image.LANCZOS)
    bio=io.BytesIO();im.save(bio,'JPEG',quality=80);tex='data:image/jpeg;base64,'+base64.b64encode(bio.getvalue()).decode()
    im2=Image.open(SRC+'/57-exported-images/Rusted Car Seats Uv.png').convert('RGB').resize((256,256),Image.LANCZOS)
    bio=io.BytesIO();im2.save(bio,'JPEG',quality=72);tex2='data:image/jpeg;base64,'+base64.b64encode(bio.getvalue()).decode()
    allV=np.concatenate([cV,sV])
    print('  wreck size',(allV.max(0)-allV.min(0)).round(3),'tris',len(cF),len(sF),'tex',len(tex)//1024,'KB',len(tex2)//1024,'KB')
    return {'body':pack(m1),'seats':pack(m2),'tex':tex,'tex2':tex2,'size':[round(float(x),3) for x in (allV.max(0)-allV.min(0))]}

if __name__=='__main__':
    os.makedirs(HERE+'/out',exist_ok=True)
    what=sys.argv[1:] or ['bh','bell','wreck']
    air={}
    if 'bh' in what: print('Black Hawk');air['bh']=bake_bh()
    if 'bell' in what: print('Bell 206');air['bell']=bake_bell()
    if air:
        js='/* збірка 1142: гелікоптери з моделей користувача (Black Hawk — військовий, Bell 206 — цивільний). Згенеровано tools/bake42.py — руками не правити.\n   Вантажиться у фоні (h42.js): h42AddData. Корпус, несучий і хвостовий гвинти — окремі сітки; ніс — +z, вісь гвинта — x=z=0, низ — y=0. */\n'
        js+='h42AddData('+json.dumps(air,separators=(',',':'),ensure_ascii=False)+');\n'
        open(ROOT+'/myFPV/assets/h42_air.js','w').write(js)
        print('h42_air.js',len(js)//1024,'KB')
    if 'wreck' in what:
        print('Wreck');w=bake_wreck()
        js='/* ===== 1142: іржава рештка легковика — зразок користувача (кузов + сидіння, текстура іржі 512 px). Згенеровано tools/bake42.py — руками не правити. */\n'
        js+='const WR42D='+json.dumps(w,separators=(',',':'),ensure_ascii=False)+';\n'
        open(HERE+'/out/wr42data.js','w').write(js)
        print('wr42data.js',len(js)//1024,'KB')
