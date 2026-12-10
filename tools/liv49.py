#!/usr/bin/env python3
"""Збірка 1149: лівреї літаків Tater Flight Sim без написів, бортових номерів і чужих емблем.
   Вхід — атласи з GLB (tools/out/liv/src_*.jpg, їх кладе bake49.py), вихід — tools/out/liv/<id>.png.
   Правило проєкту: на моделях немає написів. Розпізнавальний знак — смуга кольорів прапора на кілі (як на інших своїх бортах).
   Руками атласи не правити — змінити прямокутники тут і перезапустити: python3 tools/liv49.py"""
import os, sys, numpy as np, cv2
from PIL import Image, ImageDraw
HERE=os.path.dirname(os.path.abspath(__file__));OUT=os.path.join(HERE,'out','liv')
UA_B=(31,87,176);UA_Y=(242,197,28)                                   # синій і жовтий прапора (ті самі, що на «Привиді» й гелікоптері)

def load(n):return np.array(Image.open(os.path.join(OUT,'src_'+n+'.jpg')).convert('RGB'))
def save(im,n):Image.fromarray(im).save(os.path.join(OUT,n+'.png'))
def ring_med(im,b,w=6):
    x0,y0,x1,y1=b;H,W=im.shape[:2];X0,Y0,X1,Y1=max(0,x0-w),max(0,y0-w),min(W,x1+w),min(H,y1+w)
    m=np.ones((Y1-Y0,X1-X0),bool);m[y0-Y0:y1-Y0,x0-X0:x1-X0]=False
    return np.median(im[Y0:Y1,X0:X1][m],axis=0)
def ink(im,b,thr=16,grow=3,rad=6,opn=0,bg=None):
    """замалювати «чорнило» в прямокутнику: усе, що відрізняється від тла більше ніж на thr; opn>0 — тонкі лінії (стики панелей) лишити"""
    x0,y0,x1,y1=b;roi=im[y0:y1,x0:x1];c=ring_med(im,b) if bg is None else np.array(bg,float)
    d=np.abs(roi.astype(float)-c).max(axis=2);m=(d>thr).astype(np.uint8)*255
    if opn:m=cv2.morphologyEx(m,cv2.MORPH_OPEN,np.ones((opn,opn),np.uint8))
    if grow:m=cv2.dilate(m,np.ones((grow*2+1,grow*2+1),np.uint8))
    pad=12;H,W=im.shape[:2];X0,Y0,X1,Y1=max(0,x0-pad),max(0,y0-pad),min(W,x1+pad),min(H,y1+pad)
    M=np.zeros((Y1-Y0,X1-X0),np.uint8);M[y0-Y0:y1-Y0,x0-X0:x1-X0]=m
    im[Y0:Y1,X0:X1]=cv2.inpaint(np.ascontiguousarray(im[Y0:Y1,X0:X1]),M,rad,cv2.INPAINT_TELEA);return int((m>0).sum())
def wipe(im,b,rad=9):
    """замалювати весь прямокутник сусіднім тлом (великі знаки)"""
    x0,y0,x1,y1=b;pad=14;H,W=im.shape[:2];X0,Y0,X1,Y1=max(0,x0-pad),max(0,y0-pad),min(W,x1+pad),min(H,y1+pad)
    M=np.zeros((Y1-Y0,X1-X0),np.uint8);M[y0-Y0:y1-Y0,x0-X0:x1-X0]=255
    im[Y0:Y1,X0:X1]=cv2.inpaint(np.ascontiguousarray(im[Y0:Y1,X0:X1]),M,rad,cv2.INPAINT_TELEA)
def wipes(im,boxes,rad=6):
    """кілька прямокутників однією маскою: сусідні знаки не «затягує» один в одного"""
    M=np.zeros(im.shape[:2],np.uint8)
    for x0,y0,x1,y1 in boxes:M[y0:y1,x0:x1]=255
    ys,xs=np.where(M>0);pad=16;H,W=im.shape[:2];X0,Y0,X1,Y1=max(0,xs.min()-pad),max(0,ys.min()-pad),min(W,xs.max()+pad),min(H,ys.max()+pad)
    im[Y0:Y1,X0:X1]=cv2.inpaint(np.ascontiguousarray(im[Y0:Y1,X0:X1]),np.ascontiguousarray(M[Y0:Y1,X0:X1]),rad,cv2.INPAINT_TELEA)
def fill(im,b,c):x0,y0,x1,y1=b;im[y0:y1,x0:x1]=np.array(c,np.uint8)
def grain(im,b,a=5,seed=1):
    """легке зерно, щоб замальоване не було «пластиковим»"""
    x0,y0,x1,y1=b;r=np.random.RandomState(seed);n=r.normal(0,a,(y1-y0,x1-x0,1));im[y0:y1,x0:x1]=np.clip(im[y0:y1,x0:x1].astype(float)+n,0,255).astype(np.uint8)
def band2(im,b,top,bot,wear=.12,seed=3):
    """двоколірна смуга (верх/низ) із легким вицвітанням — знак сторони"""
    x0,y0,x1,y1=b;h=y1-y0;r=np.random.RandomState(seed)
    for k,c in ((0,top),(1,bot)):
        ya=y0+(h*k)//2;yb=y0+(h*(k+1))//2;blk=np.empty((yb-ya,x1-x0,3),float);blk[:]=c
        n=cv2.GaussianBlur(r.normal(0,1,(yb-ya,x1-x0)).astype(np.float32),(0,0),6)*255*wear;blk+=n[:,:,None];im[ya:yb,x0:x1]=np.clip(blk,0,255).astype(np.uint8)
def poly(im,pts,c,ss=4):
    """згладжений багатокутник"""
    H,W=im.shape[:2];xs=[p[0] for p in pts];ys=[p[1] for p in pts];x0,y0,x1,y1=max(0,int(min(xs))-2),max(0,int(min(ys))-2),min(W,int(max(xs))+3),min(H,int(max(ys))+3)
    m=Image.new('L',((x1-x0)*ss,(y1-y0)*ss),0);ImageDraw.Draw(m).polygon([((p[0]-x0)*ss,(p[1]-y0)*ss) for p in pts],fill=255)
    a=np.array(m.resize((x1-x0,y1-y0),Image.LANCZOS),float)[:,:,None]/255;im[y0:y1,x0:x1]=(im[y0:y1,x0:x1]*(1-a)+np.array(c,float)*a).astype(np.uint8)
def disc(im,cx,cy,r,c,ss=4):
    x0,y0,x1,y1=int(cx-r-2),int(cy-r-2),int(cx+r+3),int(cy+r+3);m=Image.new('L',((x1-x0)*ss,(y1-y0)*ss),0)
    ImageDraw.Draw(m).ellipse([(cx-r-x0)*ss,(cy-r-y0)*ss,(cx+r-x0)*ss,(cy+r-y0)*ss],fill=255)
    a=np.array(m.resize((x1-x0,y1-y0),Image.LANCZOS),float)[:,:,None]/255;im[y0:y1,x0:x1]=(im[y0:y1,x0:x1]*(1-a)+np.array(c,float)*a).astype(np.uint8)

# ───────────────────────── F-16C ─────────────────────────
def f16():
    im=load('f16');n=0
    for b in [(80,140,160,175),(55,180,240,250),(870,140,945,175),(780,180,965,250)]:n+=ink(im,b,thr=14,grow=3)          # «20 OG», «AF 90 772»
    for b in [(40,275,240,380),(790,275,985,380)]:n+=ink(im,b,thr=14,grow=4,rad=8,opn=5)                                    # «SW» (товсті літери; стик панелі крізь них лишається)
    for b in [(280,755,355,945),(1815,755,1890,945)]:n+=ink(im,b,thr=10,grow=4,rad=8,opn=5)                                 # «USAF» на крилах
    for b in [(1300,320,1440,410),(785,780,880,925),(1295,780,1390,925)]:wipe(im,b)                                         # зірки з планками
    for b in [(200,1350,250,1375),(320,1420,370,1445),(415,1415,445,1445),(320,1625,370,1650),(415,1625,445,1655),(200,1695,250,1720),(945,1335,1000,1360),(945,1710,1000,1735)]:n+=ink(im,b,thr=9,grow=2,rad=4)   # дрібні трафарети
    # смуга на верхівці кіля: була червона з чорним кантом → синьо-жовта (знак своїх); сірий блок під нею лишається
    for b in [(0,430,195,470),(830,430,1024,470)]:wipe(im,b,rad=5)
    band2(im,(0,436,190,468),UA_B,UA_Y,seed=5);band2(im,(835,436,1024,468),UA_B,UA_Y,seed=6)
    save(im,'f16');print('f16 ink px',n)

# ───────────────────────── A-10C ─────────────────────────
def a10():
    im=load('a10');n=0
    for b in [(85,250,205,385),(310,250,430,385),(597,250,717,385),(822,250,942,385)]:n+=ink(im,b,thr=40,grow=4,rad=8,opn=5)       # «FT» (товсті чорні літери; камуфляжні плями під ними лишаються)
    for b in [(78,402,215,462),(294,402,431,462),(591,402,728,462),(805,402,942,462)]:n+=ink(im,b,thr=30,grow=3,rad=6)               # «AF 80 281»
    for b in [(1230,285,1665,355),(606,606,775,710),(1630,862,1800,967)]:wipe(im,b,rad=9)                                          # зірки з планками
    n+=ink(im,(1045,304,1190,332),thr=12,grow=3)                                                                                   # «DANGER»
    wipes(im,[(304,1328,380,1388),(252,1360,284,1390)]);wipes(im,[(304,1682,380,1744),(252,1682,284,1712)])                            # чужа емблема, «RESCUE», стрілки
    for b in [(1074,1458,1127,1480),(1074,1592,1127,1614)]:wipe(im,b,rad=5)                                                        # «NO STEP»
    # смуги на верхівках кілів: були жовто-чорні → синьо-жовті (знак своїх)
    for k,b in enumerate([(85,466,244,496),(268,466,427,496),(597,466,756,496),(780,466,939,496)]):wipe(im,(b[0]-4,b[1]-4,b[2]+4,b[3]+4),rad=5);band2(im,b,UA_B,UA_Y,seed=11+k)
    save(im,'a10');print('a10 ink px',n)

# ───────────────────────── Boeing 747-400 ─────────────────────────
def b747():
    im=load('b747')
    for b in [(325,665,740,700),(325,836,740,873),(1715,698,1812,724),(1715,814,1812,840),(222,676,274,698),(220,838,272,860)]:
        c=ring_med(im,b,4);fill(im,b,c);grain(im,b,1.2,seed=b[0])                                                                  # назва, реєстрація, чужа емблема → чисте біле
    for b in [(105,610,168,630),(105,906,168,926)]:ink(im,b,thr=40,grow=2,rad=4)                                                    # реєстрація на межі білого й сірого
    # кіль: коло з чужою емблемою → синє тло й проста емблема без літер (золоте кільце, біла «галочка»-крило)
    blue=np.median(im[250:300,1080:1200].reshape(-1,3),axis=0);gold=(212,165,49)
    for cx in (1366,1880):
        cy=360;fill(im,(cx-132,cy-126,min(2048,cx+150),cy+126),blue);disc(im,cx,cy,98,gold);disc(im,cx,cy,86,blue)
        for sg in (-1,1):poly(im,[(cx,cy+30),(cx+sg*58,cy-34),(cx+sg*66,cy-18),(cx+sg*12,cy+50),(cx,cy+44)],(240,238,230))
        poly(im,[(cx-8,cy+26),(cx+8,cy+26),(cx,cy-46)],gold)
    save(im,'b747');print('b747 ok')

# ───────────────────────── Cessna 172RG ─────────────────────────
def herm(x,x0,x1,y0,y1,m0,m1):
    t=(x-x0)/(x1-x0);h=x1-x0;return (2*t**3-3*t**2+1)*y0+(t**3-2*t**2+t)*h*m0+(-2*t**3+3*t**2)*y1+(t**3-t**2)*h*m1
def c172():
    # атлас «лежить» на боці — правимо повернутим (ніс ліворуч), потім повертаємо назад
    im=np.array(Image.open(os.path.join(OUT,'src_c172.jpg')).convert('RGB').rotate(90,expand=True));W=np.array([242,243,238],float)
    for b in [(990,120,1402,482),(938,262,992,338),(990,542,1402,904),(938,686,992,762),(1150,440,1402,590),          # чужа емблема з «хвостами швидкості»
              (1425,228,1712,425),(1425,600,1712,796)]:fill(im,b,W);grain(im,b,1,seed=b[1])                            # реєстрація й назва
    # смуги (синя й золота) обривались на емблемі — з'єднуємо з «хвилею» на кілі плавною кривою
    navy=(26,41,80);gold=(196,150,52);x0,x1=925,1415
    E=[(273,138,-.16,-.32),(302,193,-.12,-.2),(309,206,-.12,-.2),(317,221,-.12,-.16)]                                # краї: синя верх/низ, золота верх/низ (y при x0, y при x1, нахили)
    xs=np.arange(x0-3,x1+4,2.0)
    for mir in (0,1):
        f=lambda y:(1023-y) if mir else y
        for (ea,eb,c) in ((E[0],E[1],navy),(E[2],E[3],gold)):
            top=[(x,f(herm(min(max(x,x0),x1),x0,x1,*ea))) for x in xs];bot=[(x,f(herm(min(max(x,x0),x1),x0,x1,*eb))) for x in xs]
            poly(im,top+bot[::-1],c)
    out=np.array(Image.fromarray(im).rotate(-90,expand=True));save(out,'c172')
    f=load('c172fin');wipes(f,[(662,36,812,108)],rad=5)                                                               # чужа емблема на кілі
    # золота й синя смуги крізь замальоване місце — відновити (пряма між кінцями)
    save(f,'c172fin');print('c172 ok')

if __name__=='__main__':
    which=sys.argv[1:] or ['f16','a10','b747','c172']
    for w in which:globals()[w]()
