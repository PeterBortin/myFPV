#!/usr/bin/env python3
"""Збірка 1149: доробка простих моделей з архіву tater-models (кілька сотень трикутників, плоскі грані) до вигляду, прийнятного в грі.
   · розбір вузла на зв'язні частини (зварювання за позицією, колір — на кут грані);
   · згладжування підрозбиттям: ребро ділиться лише там, де поверхня крива (кут між гранями менший за поріг зламу); нова вершина лягає на криву
     за нормалями (як у PN-трикутників), на зламі — за сусідами вздовж зламу (обід циліндра стає круглішим, край коробки лишається прямим);
   · нормалі за групами згладжування (злам — жорстке ребро), вершини розщеплюються на зламах і межах кольору;
   · UV — проєкція кубом у метрах (під фактуру фарби), вісь — за нормаллю грані;
   · деталі кодом: тіла обертання (колеса, шини, маточини), коробки, циліндри, гусениці з траків, лопаті.
   Усе — трикутники з кольором на кут: (V [n,3], F [m,3], C [m,3,3])."""
import math, numpy as np

# ───────────────────────── частини ─────────────────────────
def split_comps(P,C,I,tol=1e-4):
    """зварити за позицією й розкласти на зв'язні частини → [(V,F,C)]"""
    q=np.round(P/tol).astype(np.int64);u,first,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
    V=P[first];F=inv[I].reshape(-1,3);Cc=C[I].reshape(-1,3,3);ok=(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2]);F=F[ok];Cc=Cc[ok]
    par=np.arange(len(V))
    def find(a):
        while par[a]!=a:
            par[a]=par[par[a]];a=par[a]
        return a
    for a,b,c in F:
        ra=find(a)
        for x in (b,c):
            rx=find(x)
            if rx!=ra:par[rx]=ra
    groups={}
    for fi in range(len(F)):groups.setdefault(find(F[fi,0]),[]).append(fi)
    out=[]
    for fs in groups.values():
        Fc=F[fs];u2,inv2=np.unique(Fc,return_inverse=True);out.append((V[u2].copy(),inv2.reshape(-1,3),Cc[fs].copy()))
    return out
def weld_soup(V,F,C,tol=1e-5):
    q=np.round(np.asarray(V)/tol).astype(np.int64);u,first,inv=np.unique(q,axis=0,return_index=True,return_inverse=True);inv=inv.reshape(-1)
    F2=inv[np.asarray(F)].reshape(-1,3);ok=(F2[:,0]!=F2[:,1])&(F2[:,1]!=F2[:,2])&(F2[:,0]!=F2[:,2]);return np.asarray(V)[first],F2[ok],np.asarray(C)[ok]
def merge(parts):
    """кілька (V,F,C) → одна"""
    Vs=[];Fs=[];Cs=[];o=0
    for V,F,C in parts:
        if len(F)==0:continue
        Vs.append(V);Fs.append(F+o);Cs.append(C);o+=len(V)
    if not Vs:return np.zeros((0,3)),np.zeros((0,3),np.int64),np.zeros((0,3,3))
    return np.concatenate(Vs),np.concatenate(Fs),np.concatenate(Cs)
def bbox(V):return V.min(0),V.max(0)

# ───────────────────────── аналіз: ребра, злами, групи згладжування ─────────────────────────
def ekey(a,b):return (a,b) if a<b else (b,a)
class Mesh:
    def __init__(s,V,F,thr=50.,crease=None,minround=8):
        s.V=V;s.F=F;nf=len(F);P=V[F];n=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]);a=np.linalg.norm(n,axis=1);s.fa=a/2;s.fn=n/np.maximum(a,1e-14)[:,None]
        E={}
        for f in range(nf):
            for k in range(3):E.setdefault(ekey(int(F[f,k]),int(F[f,(k+1)%3])),[]).append((f,k))
        s.E=E;cosT=math.cos(math.radians(thr))
        if crease is None:
            cr=set();soft=[]
            for e,L in E.items():
                if len(L)!=2:cr.add(e);continue
                (f0,k0),(f1,k1)=L
                if F[f0,k0]==F[f1,k1]:cr.add(e);continue                       # грані обходять ребро в один бік — обхід не узгоджено
                d=float(np.dot(s.fn[f0],s.fn[f1]))
                if d<cosT:cr.add(e)
                elif d<.99985:soft.append(e)
            if len(soft)<minround:cr.update(soft)                                 # кілька пологих ребер на коробці — це скоси броні, а не кругла поверхня
            crease=cr
        s.cr=crease
        # групи згладжування на кожній вершині: об'єднуємо кути граней через м'які ребра
        par=np.arange(nf*3)
        def find(a):
            while par[a]!=a:
                par[a]=par[par[a]];a=par[a]
            return a
        def ci(f,v):
            for k in range(3):
                if F[f,k]==v:return f*3+k
        for e,L in E.items():
            if e in crease or len(L)!=2:continue
            (f0,_),(f1,_)=L
            for v in e:
                ra=find(ci(f0,v));rb=find(ci(f1,v))
                if ra!=rb:par[rb]=ra
        e1=P[:,[1,2,0]]-P;e2=P[:,[2,0,1]]-P;l1=np.linalg.norm(e1,axis=2);l2=np.linalg.norm(e2,axis=2)
        ang=np.arccos(np.clip((e1*e2).sum(2)/np.maximum(l1*l2,1e-14),-1,1))      # кут грані при кожній вершині
        root=np.array([find(i) for i in range(nf*3)]);acc={}
        for f in range(nf):
            for k in range(3):
                r=root[f*3+k];acc[r]=acc.get(r,0)+s.fn[f]*max(ang[f,k],1e-6)
        gn={r:(v/max(np.linalg.norm(v),1e-12)) for r,v in acc.items()};mind={}
        for f in range(nf):
            for k in range(3):
                r=root[f*3+k];d=float(np.dot(gn[r],s.fn[f]));mind[r]=min(mind.get(r,1.),d)
        s.root=root.reshape(nf,3);s.gn=gn;s.apex={r for r,d in mind.items() if d<math.cos(math.radians(62))}
        cadj={}
        for a,b in crease:cadj.setdefault(a,[]).append(b);cadj.setdefault(b,[]).append(a)
        s.cadj=cadj;s.cosT=cosT
    def corner(s,f,v):
        for k in range(3):
            if s.F[f,k]==v:return k
    def cnormal(s,f,k):
        r=s.root[f,k];return s.fn[f] if r in s.apex else s.gn[r]
    def tangent(s,a,b):
        V=s.V;d=V[b]-V[a];L=np.linalg.norm(d);d1=d/max(L,1e-12);best=None;bd=s.cosT
        for o in s.cadj.get(a,()):
            if o==b:continue
            d0=V[a]-V[o];l0=np.linalg.norm(d0)
            if l0<1e-9:continue
            dt=float(np.dot(d0/l0,d1))
            if dt>bd:bd=dt;best=o
        if best is None:return d
        t=V[b]-V[best];return t/max(np.linalg.norm(t),1e-12)*L
    def midpoint(s,e):
        a,b=e;V=s.V;pa=V[a];pb=V[b];m=(pa+pb)/2;L=s.E[e]
        if e in s.cr:d=(s.tangent(a,b)+s.tangent(b,a))/8                           # tangent(b,a) дивиться від b до a, тож «мінус дотична в b» — це плюс
        else:
            f0,_=L[0];f1,_=L[1];en=s.fn[f0]+s.fn[f1];en/=max(np.linalg.norm(en),1e-12)
            ra=s.root[f0,s.corner(f0,a)];rb=s.root[f0,s.corner(f0,b)];na=en if ra in s.apex else s.gn[ra];nb=en if rb in s.apex else s.gn[rb]
            d=-(float(np.dot(pb-pa,na))*na+float(np.dot(pa-pb,nb))*nb)/8
        dl=np.linalg.norm(d);lim=.2*np.linalg.norm(pb-pa)
        if dl>lim:d=d*(lim/dl)
        return m+d,min(dl,lim)

def refine(V,F,C,thr=50.,eps=.003,crease=None,minround=8):
    """один прохід: ділимо ребра, де крива поверхня відходить від хорди більше за eps; грані — на 2, 3 чи 4 без щілин"""
    M=Mesh(V,F,thr,crease,minround);newV=[v for v in V];mid={}
    for e in M.E:
        m,d=M.midpoint(e)
        if d>eps:mid[e]=len(newV);newV.append(m)
    F2=[];C2=[];cr=set()
    for e in M.cr:
        if e in mid:cr.add(ekey(e[0],mid[e]));cr.add(ekey(e[1],mid[e]))
        else:cr.add(e)
    for f in range(len(F)):
        v=[int(x) for x in F[f]];c=C[f];m=[mid.get(ekey(v[k],v[(k+1)%3])) for k in range(3)];cm=[(c[k]+c[(k+1)%3])/2 for k in range(3)];n=sum(x is not None for x in m)
        def add(a,b,d):F2.append([a[0],b[0],d[0]]);C2.append([a[1],b[1],d[1]])
        P=[(v[k],c[k]) for k in range(3)];Q=[(m[k],cm[k]) for k in range(3)]
        if n==0:add(P[0],P[1],P[2])
        elif n==3:add(P[0],Q[0],Q[2]);add(Q[0],P[1],Q[1]);add(Q[2],Q[1],P[2]);add(Q[0],Q[1],Q[2])
        elif n==1:
            k=[i for i in range(3) if m[i] is not None][0];a=P[k];b=P[(k+1)%3];d=P[(k+2)%3];add(a,Q[k],d);add(Q[k],b,d)
        else:
            k=[i for i in range(3) if m[i] is None][0];a=P[k];b=P[(k+1)%3];d=P[(k+2)%3];mb=Q[(k+1)%3];md=Q[(k+2)%3]   # ребро a–b ціле; поділено b–d і d–a
            add(md,mb,d)
            pa=newV[a[0]];pb=newV[b[0]];pmb=newV[mb[0]];pmd=newV[md[0]]
            if np.linalg.norm(pa-pmb)<=np.linalg.norm(pb-pmd):add(a,b,mb);add(a,mb,md)
            else:add(a,b,md);add(b,mb,md)
    return np.array(newV),np.array(F2,np.int64),np.array(C2),cr,len(mid)
def smooth(V,F,C,thr=50.,eps=(.003,.009),minround=8):
    cr=None;n=0
    for e in eps:
        V,F,C,cr,k=refine(V,F,C,thr,e,cr,minround);n+=k
        if not k:break
    return V,F,C,cr

def finish(V,F,C,crease=None,thr=40.,uvs=2.4,minround=0):
    """нормалі за групами, розщеплення вершин, UV кубом → P, N, U, C, I"""
    M=Mesh(V,F,thr,crease,minround);key={};OP=[];ON=[];OU=[];OC=[];OI=[]
    ax=np.argmax(np.abs(M.fn),axis=1)
    for f in range(len(F)):
        a=int(ax[f])
        for k in range(3):
            v=int(F[f,k]);r=int(M.root[f,k]);ap=r in M.apex;c=np.round(C[f,k],3);kk=(v,(f if ap else r),a,c[0],c[1],c[2]);i=key.get(kk)
            if i is None:
                i=len(OP);key[kk]=i;p=V[v];OP.append(p);ON.append(M.cnormal(f,k));OC.append(C[f,k])
                OU.append([p[2]/uvs,p[1]/uvs] if a==0 else ([p[0]/uvs,p[2]/uvs] if a==1 else [p[0]/uvs,p[1]/uvs]))
            OI.append(i)
    return np.array(OP),np.array(ON),np.array(OU),np.array(OC),np.array(OI,np.int64)

# ───────────────────────── деталі кодом ─────────────────────────
def col3(c):return np.tile(np.asarray(c,float),(3,1))
def quad(Vs,Fs,Cs,a,b,c,d,col):
    Fs.append([a,b,c]);Cs.append(col3(col));Fs.append([a,c,d]);Cs.append(col3(col))
def lathe(prof,seg,axis=2,phase=0.):
    """тіло обертання: prof — [(зсув уздовж осі, радіус, колір)]; axis — номер осі (0 x, 1 y, 2 z). Колір грані — від початку відрізка профілю."""
    n=len(prof);V=[];F=[];C=[];o=[0,1,2];o.remove(axis);u,w=o
    for a,r,_ in prof:
        for j in range(seg):
            t=phase+j/seg*2*math.pi;p=[0,0,0];p[axis]=a;p[u]=r*math.cos(t);p[w]=r*math.sin(t);V.append(p)
    flip=axis!=1                                                             # для осей x і z порядок (u,w) правий; для y — лівий
    for i in range(n-1):
        if abs(prof[i][0]-prof[i+1][0])<1e-9 and abs(prof[i][1]-prof[i+1][1])<1e-9:continue
        c=prof[i][2]
        for j in range(seg):
            a=i*seg+j;b=i*seg+(j+1)%seg;d=(i+1)*seg+j;e=(i+1)*seg+(j+1)%seg
            if prof[i][1]<1e-9:tr=[[a,e,d]] if flip else [[a,d,e]]
            elif prof[i+1][1]<1e-9:tr=[[a,b,d]] if flip else [[a,d,b]]
            else:tr=[[a,b,e],[a,e,d]] if flip else [[a,e,b],[a,d,e]]
            for t in tr:F.append(t);C.append(col3(c))
    V=np.array(V,float);F=np.array(F,np.int64);C=np.array(C)
    # орієнтація: назовні від осі. Перевіряємо на першій грані й за потреби перевертаємо все
    return orient_out(*weld_soup(V,F,C),axis=axis)
def orient_out(V,F,C,axis=None,centre=None):
    """перевернути грані так, щоб сумарний «об'єм» був додатний (нормалі назовні)"""
    P=V[F];c=V.mean(0) if centre is None else np.asarray(centre,float);vol=np.einsum('ij,ij->i',np.cross(P[:,0]-c,P[:,1]-c),P[:,2]-c).sum()
    if vol<0:F=F[:,::-1].copy();C=C[:,::-1].copy()
    return V,F,C
def box(c,s,col,R=None,skip=()):
    """коробка: центр, розміри, колір; R — матриця повороту 3×3; skip — грані, яких не треба ('-x','+y'…)"""
    h=np.asarray(s,float)/2;V=np.array([[x,y,z] for x in (-1,1) for y in (-1,1) for z in (-1,1)],float)*h;F=[];C=[]
    faces={'-x':[0,1,3,2],'+x':[4,6,7,5],'-y':[0,4,5,1],'+y':[2,3,7,6],'-z':[0,2,6,4],'+z':[1,5,7,3]}
    for k,q in faces.items():
        if k in skip:continue
        quad(None,F,C,q[0],q[1],q[2],q[3],col)
    V=(V@np.asarray(R).T if R is not None else V)+np.asarray(c,float);return V,np.array(F,np.int64),np.array(C)
def rot_axis(ax,a):
    ax=np.asarray(ax,float);ax=ax/np.linalg.norm(ax);x,y,z=ax;c=math.cos(a);s=math.sin(a);C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]])
def frame(d):
    """матриця, що переводить вісь z у напрям d"""
    d=np.asarray(d,float);d=d/np.linalg.norm(d);up=np.array([0,1.,0]) if abs(d[1])<.95 else np.array([1.,0,0]);x=np.cross(up,d);x/=np.linalg.norm(x);y=np.cross(d,x);return np.stack([x,y,d],1)
def cyl(p0,p1,r0,col,r1=None,seg=12,caps=True):
    """циліндр або зрізаний конус між двома точками"""
    p0=np.asarray(p0,float);p1=np.asarray(p1,float);L=np.linalg.norm(p1-p0);r1=r0 if r1 is None else r1
    prof=([(0,0,col)] if caps else [])+[(0,r0,col),(L,r1,col)]+([(L,0,col)] if caps else []);V,F,C=lathe(prof,seg,axis=2);R=frame(p1-p0);return V@R.T+p0,F,C
def xform(part,R=None,t=None,s=None):
    V,F,C=part;V=np.asarray(V,float)
    if s is not None:
        V=V*np.asarray(s,float)
        if np.prod(np.asarray(s,float)*np.ones(3))<0:F=F[:,::-1].copy();C=C[:,::-1].copy()
    if R is not None:V=V@np.asarray(R).T
    if t is not None:V=V+np.asarray(t,float)
    return V,F,C
RUB=(.045,.045,.045);STL=(.33,.34,.33);DRK=(.11,.12,.12);CHR=(.62,.64,.66)
def mirror_prof(pr):
    """симетричний профіль: pr — половина від осі до середини (колір точки — колір відрізка, що з неї виходить)"""
    k=len(pr)-1;return list(pr)+[(-pr[i][0],pr[i][1],pr[i-1][2] if i>0 else pr[0][2]) for i in range(k,-1,-1)]
def lugs_ring(r,h,n,col,axis):
    parts=[]
    for j in range(n):
        t=j/n*2*math.pi
        for sd in (-1,1):
            b=box([sd*h*.52,r+.011,0],[h*.86,.03,2*math.pi*r/n*.46],col,skip=('-y','-x','+x'));b=xform(b,R=rot_axis([0,1,0],sd*.42));b=xform(b,R=rot_axis([1,0,0],t+sd*math.pi/n*.5))
            if axis==2:b=xform(b,R=np.array([[0,0,-1.],[0,1,0],[1,0,0]]))
            parts.append(b)
    return parts
def tyre(r,w,axis=0,rim=.56,lugs=0,col=RUB,hub=(.2,.21,.19),seg=14):
    """колесо з шиною: заокруглені плечі, диск із заглибленням, маточина; lugs — грунтозачепи по колу (позашляхова шина)"""
    h=w/2;rr=r*rim;pr=[(-h*.6,0,hub),(-h*.6,rr*.3,hub),(-h*.42,rr*.36,DRK),(-h*.42,rr*.86,hub),(-h*.76,rr,col),(-h,r*.86,col),(-h*.7,r,col)]
    return merge([lathe(mirror_prof(pr),seg,axis=axis)]+(lugs_ring(r,h,lugs,col,axis) if lugs else []))
def roadwheel(r,w,axis=0,col=(.07,.08,.04),seg=14):
    """опорний коток: гумовий бандаж, диск із заглибленням, маточина"""
    h=w/2;pr=[(-h-.03,0,STL),(-h-.03,r*.22,STL),(-h,r*.3,col),(-h*.84,r*.82,col),(-h,r*.86,RUB),(-h,r,RUB)]
    return lathe(mirror_prof(pr),seg,axis=axis)
def sprocket(r,w,axis=0,teeth=12,col=(.12,.12,.1)):
    h=w/2;parts=[lathe([(-h,0,col),(-h,r*.86,col),(-h*.5,r*.86,col),(-h*.5,r*.5,col),(h*.5,r*.5,col),(h*.5,r*.86,col),(h,r*.86,col),(h,0,col)],16,axis=axis)]
    for j in range(teeth):
        t=j/teeth*2*math.pi
        for sd in (-1,1):
            b=box([sd*h*.75,r*.9,0],[h*.5,r*.22,r*.16],col,skip=('-y',));b=xform(b,R=rot_axis([1,0,0],t))
            if axis==2:b=xform(b,R=np.array([[0,0,-1.],[0,1,0],[1,0,0]]))
            parts.append(b)
    return merge(parts)
def hull2d(P):
    """опукла оболонка точок площини (обхід проти годинникової стрілки)"""
    P=sorted(set((round(float(x),5),round(float(y),5)) for x,y in P))
    def cross(o,a,b):return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])
    lo=[]
    for p in P:
        while len(lo)>=2 and cross(lo[-2],lo[-1],p)<=0:lo.pop()
        lo.append(p)
    up=[]
    for p in reversed(P):
        while len(up)>=2 and cross(up[-2],up[-1],p)<=0:up.pop()
        up.append(p)
    return lo[:-1]+up[:-1]
def track(circles,xc,w,pitch=.17,th=.045,col=(.085,.08,.07),sag=.0):
    """гусениця з окремих траків довкола кіл (зірочка, лінивець, котки): circles — [(u, y, r)] у площині борту (u — уздовж машини); xc — зсув упоперек.
       Повертає трикутники в координатах (u, y, поперек) → викликач сам розкладає по осях."""
    pts=[]
    for u,y,r in circles:
        for k in range(40):
            t=k/40*2*math.pi;pts.append((u+(r+th)*math.cos(t),y+(r+th)*math.sin(t)))
    H=hull2d(pts);n=len(H);seg=[];tot=0
    for i in range(n):
        a=np.array(H[i]);b=np.array(H[(i+1)%n]);l=np.linalg.norm(b-a);seg.append((a,b,l,tot));tot+=l
    nl=max(8,int(round(tot/pitch)));step=tot/nl;parts=[];k=0
    for j in range(nl):
        s=(j+.5)*step
        while k+1<n and seg[k][3]+seg[k][2]<s:k+=1
        a,b,l,s0=seg[k];t=(b-a)/max(l,1e-9);p=a+t*(s-s0);nrm=np.array([t[1],-t[0]])                      # назовні від оболонки (обхід проти годинникової)
        R=np.array([[t[0],nrm[0],0],[t[1],nrm[1],0],[0,0,-1.]])                                    # стовпці: уздовж, назовні, поперек (правий базис)
        lk=box([0,-th/2,0],[step*.88,th,w],col,skip=('-x','+x'));rb=box([0,.015,0],[step*.3,.03,w*.92],(col[0]*.8,col[1]*.8,col[2]*.8),skip=('-y','-z','+z'))
        for q in (lk,rb):parts.append(xform(q,R=R,t=[p[0],p[1],xc]))
    return merge(parts)
def blade(R0,R1,chord,col,th=.1,twist=.12,droop=0.,n=6,tip=(.75,.6,.1)):
    """лопать уздовж +x від R0 до R1: шестикутний профіль, легка закрутка й провис; кінець — контрастний (жовтий) — як на справжніх"""
    V=[];F=[];C=[];prof=[(-.5,0),(-.2,.5),(.25,.42),(.5,0),(.25,-.36),(-.2,-.5)]
    for i in range(n+1):
        t=i/n;x=R0+(R1-R0)*t;a=twist*(1-t)-.02;y=-droop*t*t
        for cx,cy in prof:
            px=cx*chord;py=cy*th;V.append([x,y+py*math.cos(a)+px*math.sin(a),px*math.cos(a)-py*math.sin(a)])
    m=len(prof)
    for i in range(n):
        c=tip if i==n-1 else col
        for j in range(m):
            a=i*m+j;b=i*m+(j+1)%m;d=(i+1)*m+j;e=(i+1)*m+(j+1)%m;F.append([a,d,e]);C.append(col3(c));F.append([a,e,b]);C.append(col3(c))
    for j in range(1,m-1):
        F.append([0,j,j+1]);C.append(col3(col));F.append([n*m,n*m+j+1,n*m+j]);C.append(col3(tip))
    return orient_out(np.array(V,float),np.array(F,np.int64),np.array(C))
