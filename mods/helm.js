/* ===== 1142: військовий гелікоптер ЗСУ (прапорець SALT_FEAT.helm) =====
   Модель — зразок користувача (Black Hawk), запечений у assets/h42_air.js. Фарбування — військове, зібране кодом: оливкова основа, плями
   темно-зеленого й бурого, обведення панелей і заклепки, потьоки бруду, вигоряння; за соплами — кіптява (колір вершин). Написів немає;
   на хвостовій балці — маленький синьо-жовтий прапорець. Додано кодом: короткі крила з пілонами й пусковими трубами (по дві ракети з кожного боку).
   1. Патруль: прилітає здалеку, кружляє над районом гравця на 120–170 м над землею й будинками, за кілька хвилин іде.
   2. Ракети повітря-повітря: бачить шахеди, крилаті ракети й ворожого розвідника за ~3 км, розвертається й пускає (до 4 за виліт).
      Ракета: вихід із труби, розгін, наведення з упередженням, димний слід; неконтактний підрив за 6 м. Промах — самоліквідація.
      Збиті ним шахеди не зараховуються в завдання гравця «збий шахеди» (лічильник SH.down не росте).
   3. Висадка десанту: коли у відділенні мало бійців (і лише якщо відділення увімкнене в лобі), борт шукає рівний вільний майданчик за 30–90 м від гравця,
      позначає його зеленим димом, заходить на посадку (зниження, гасіння швидкості, зависання), сідає й висаджує 2–4 бійців ЗСУ через бічні двері;
      гвинти здіймають пил. Поки стоїть — має колайдери. Гравець під бортом — чекає; нема де сісти — іде на друге коло.
   Кулі й вибухи б'ють по борту (коробки фюзеляжу); підбитий падає з димом. Свій — тож на влучання по ньому радіо попереджає. */
const HELM={list:[],aam:[],spawnT:55+Math.random()*30,landT:80+Math.random()*30,landTry:0,mats:null,kit:null,tgd:new WeakMap(),sayT:-99,ffT:-99,
  stat:{spawn:0,aam:0,hit:0,miss:0,shahed:0,cruise:0,rec:0,land:0,troops:0,abort:0,noLZ:0,down:0,scan:0}};
const HELM_BOX=[[-1.05,.3,-2.6,1.05,2.95,4.05],[-1.9,2.15,-2.2,1.9,2.85,.55],[-.62,.55,-9,.62,1.85,-2.6],[-.22,1,-10.4,.22,3.95,-8.55],[-2.45,2.15,-9.8,2.45,2.6,-8.9]];
const HELM_COLS=[[3.1,1.05,0,2.7],[1.1,1.1,0,2.95],[-.9,1.1,0,2.95],[-3.1,.95,.25,2.4],[-5.4,.65,.5,1.85],[-7.8,.42,.75,1.7]];
/* ── фарбування: камуфляж кодом (полотно 512 px = 4 м, повторюється) ── */
function helmCamo(T,P,seed){
  P=P||['#5b5f3e','#6c5a3d','#343c27','#262a1d'];                                                    // основа, плями 1, плями 2, вкраплення (1143: палітра — параметром, для ворожого борту своя)
  const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),r=x42Rnd(seed||90131);
  x.fillStyle=P[0];x.fillRect(0,0,S,S);
  const blob=(cx,cy,R,el,col)=>{const n=12,P=[];for(let i=0;i<n;i++){const a=i/n*6.2832,k=.6+r()*.55;P.push([Math.cos(a)*R*k*el,Math.sin(a)*R*k/el]);}
    x.fillStyle=col;for(const ox of [-S,0,S])for(const oy of [-S,0,S]){const X=cx+ox,Y=cy+oy;if(X+R*2.6<0||X-R*2.6>S||Y+R*2.6<0||Y-R*2.6>S)continue;
      x.beginPath();const m=(i)=>{const p=P[i%n],q=P[(i+1)%n];return [(p[0]+q[0])/2,(p[1]+q[1])/2];};let s=m(0);x.moveTo(X+s[0],Y+s[1]);
      for(let i=1;i<=n;i++){const p=P[i%n],e=m(i);x.quadraticCurveTo(X+p[0],Y+p[1],X+e[0],Y+e[1]);}x.closePath();x.fill();}};
  for(let i=0;i<15;i++)blob(r()*S,r()*S,38+r()*52,1.15+r()*.75,P[1]);                         // буре
  for(let i=0;i<17;i++)blob(r()*S,r()*S,34+r()*48,1.15+r()*.75,P[2]);                         // темно-зелене
  for(let i=0;i<6;i++)blob(r()*S,r()*S,14+r()*18,1.4,P[3]);                                    // майже чорні вкраплення
  /* вигоряння і зерно фарби */
  for(let i=0;i<9;i++){const gx=r()*S,gy=r()*S,R=60+r()*120,g=x.createRadialGradient(gx,gy,0,gx,gy,R);g.addColorStop(0,'rgba(236,230,205,.07)');g.addColorStop(1,'rgba(236,230,205,0)');x.fillStyle=g;for(const o of [-S,0,S])for(const p of [-S,0,S])x.fillRect(gx-R+o,gy-R+p,R*2,R*2);}
  x42Grain(x,S,.11,4242);
  /* обшивка: горизонтальні шви, вертикальні — уступами, заклепки вздовж швів */
  const ln=(x0,y0,x1,y1)=>{x.strokeStyle='rgba(12,13,8,.34)';x.lineWidth=1;x.beginPath();x.moveTo(x0+.5,y0+.5);x.lineTo(x1+.5,y1+.5);x.stroke();x.strokeStyle='rgba(255,250,228,.07)';x.beginPath();x.moveTo(x0+1.5,y0+1.5);x.lineTo(x1+1.5,y1+1.5);x.stroke();
    const L=Math.hypot(x1-x0,y1-y0),n=Math.floor(L/6);x.fillStyle='rgba(8,8,5,.22)';for(let k=1;k<n;k++){const t=k/n;x.fillRect(x0+(x1-x0)*t+(y1===y0?0:3),y0+(y1-y0)*t+(y1===y0?3:0),1.2,1.2);}};
  const rows=[0];while(rows[rows.length-1]<S-60)rows.push(rows[rows.length-1]+52+((r()*44)|0));
  for(let i=0;i<rows.length;i++){const y0=rows[i],y1=i+1<rows.length?rows[i+1]:S;ln(0,y0,S,y0);let xx=(r()*60)|0;while(xx<S){ln(xx,y0,xx,y1);xx+=48+((r()*70)|0);}}
  for(let i=0;i<10;i++){const px=r()*S,py=r()*S,w=14+r()*22,h=10+r()*16;x.strokeStyle='rgba(12,13,8,.3)';x.strokeRect(px,py,w,h);x.fillStyle='rgba(10,10,6,.28)';for(const q of [[2,2],[w-3,2],[2,h-3],[w-3,h-3]])x.fillRect(px+q[0],py+q[1],1.3,1.3);}   // лючки
  /* потьоки бруду вниз (полотно вгору = світ угору) і подряпини */
  for(let i=0;i<150;i++){const sx=r()*S,sy=r()*S,L=18+r()*80,w=1+r()*2.2,g=x.createLinearGradient(0,sy,0,sy+L);g.addColorStop(0,'rgba(24,21,14,'+(.12+r()*.14)+')');g.addColorStop(1,'rgba(24,21,14,0)');x.fillStyle=g;for(const o of [0,-S])x.fillRect(sx,sy+o,w,L);if(sy+L>S)x.fillRect(sx,sy-S,w,L);}
  for(let i=0;i<90;i++){const sx=r()*S,sy=r()*S,a=r()*6.283,L=4+r()*16;x.strokeStyle='rgba(205,198,170,'+(.08+r()*.1)+')';x.lineWidth=.8;x.beginPath();x.moveTo(sx,sy);x.lineTo(sx+Math.cos(a)*L,sy+Math.sin(a)*L);x.stroke();}
  return x42Tex(T,c);
}
function helmMats(T){
  if(HELM.mats)return HELM.mats;const S=(o)=>new T.MeshStandardMaterial(o);
  return HELM.mats=[S({map:helmCamo(T),vertexColors:true,roughness:.78,metalness:.14}),S({color:0x0e1519,roughness:.1,metalness:.78}),S({color:0x1c1d1b,roughness:.62,metalness:.4}),
    S({color:0x3b402f,roughness:.58,metalness:.32}),S({color:0x24272a,roughness:.55,metalness:.3}),S({color:0x323538,roughness:.42,metalness:.58}),S({color:0x4a4f34,roughness:.7,metalness:.2})];
}
/* крила, пілони, пускові труби, прапорець — спільні сітки */
function helmKit(T){
  if(HELM.kit)return HELM.kit;const K={},ol=new T.MeshStandardMaterial({color:0x474c32,roughness:.72,metalness:.22}),tb=new T.MeshStandardMaterial({color:0x4f543a,roughness:.6,metalness:.3}),cap=new T.MeshStandardMaterial({color:0x17181a,roughness:.5,metalness:.4});
  K.wing=new T.BoxGeometry(1.7,.07,.62);K.pyl=new T.BoxGeometry(.09,.26,.5);K.tube=new T.CylinderGeometry(.062,.062,1.5,10).rotateX(Math.PI/2);K.cap=new T.CircleGeometry(.062,10);
  const fc=document.createElement('canvas');fc.width=48;fc.height=32;const f=fc.getContext('2d');f.fillStyle='#1f57b0';f.fillRect(0,0,48,16);f.fillStyle='#f2c51c';f.fillRect(0,16,48,16);   // прапор без жодного напису
  K.flag=new T.PlaneGeometry(.5,.33);K.mFlag=new T.MeshStandardMaterial({map:x42Tex(T,fc),roughness:.7,metalness:.05});K.ol=ol;K.tb=tb;K.mCap=cap;
  /* ракета: корпус, головна частина, стабілізатори; факел */
  K.mBody=new T.MeshStandardMaterial({color:0xd8d6cc,roughness:.5,metalness:.2});K.mBand=new T.MeshStandardMaterial({color:0x5b5f3e,roughness:.6});
  K.mb=new T.CylinderGeometry(.045,.045,1.35,8).rotateX(Math.PI/2);K.mn=new T.ConeGeometry(.045,.18,8).rotateX(Math.PI/2).translate(0,0,.765);K.mf=new T.BoxGeometry(.2,.012,.12);
  K.fl=new T.ConeGeometry(.07,.7,8).rotateX(-Math.PI/2).translate(0,0,-1.02);K.mFl=new T.MeshBasicMaterial({color:0xffc070,transparent:true,opacity:.75,blending:T.AdditiveBlending,depthWrite:false});
  return HELM.kit=K;
}
function helmDress(T,h){
  const K=helmKit(T),g=h.M.g;h.tubes=[];
  for(const s of [-1,1]){const w=new T.Mesh(K.wing,K.ol);w.position.set(s*1.85,2.04,-.32);w.rotation.z=s*.1;w.castShadow=true;g.add(w);
    const p=new T.Mesh(K.pyl,K.ol);p.position.set(s*2.5,1.82,-.3);g.add(p);
    for(const o of [-.115,.115]){const t=new T.Mesh(K.tube,K.tb);t.position.set(s*2.5+o,1.62,-.25);t.castShadow=true;g.add(t);const c=new T.Mesh(K.cap,K.mCap);c.position.set(s*2.5+o,1.62,.505);g.add(c);h.tubes.push([s*2.5+o,1.62,.55]);}}
  for(const s of [-1,1]){const f=new T.Mesh(K.flag,K.mFlag);f.position.set(s*.806,1.14,-5.3);f.rotation.y=s*Math.PI/2;g.add(f);}
}
function helmMake(G,pos,yaw,o){
  const T=G.THREE,h=x42HeliNew(G,'bh',helmMats(T),pos,yaw,{hp:520,spd:60,boxes:HELM_BOX,extra:o});if(!h)return null;h.side='own';h.agm=4;h.nar=2;
  helmDress(T,h);h.colsDef=HELM_COLS;h.ammo=4;h.cd=6;h.scanT=1;h.life=210+Math.random()*80;h.agl=125+Math.random()*40;h.R=380+Math.random()*150;h.dir=Math.random()<.5?1:-1;h.spin=20;
  const ref=typeof warRef==='function'?warRef():G.player.pos;h.cx=ref.x+(Math.random()-.5)*200;h.cz=ref.z+(Math.random()-.5)*200;
  h.onHit=(a,pt,src)=>{if(src==='player'&&X42.t-HELM.ffT>7){HELM.ffT=X42.t;try{warRadio('Не стріляй — це наш борт!',2.4);}catch(e){}}};
  h.onDown=()=>{HELM.stat.down++;try{warRadio('Наш гелікоптер підбито!',3);}catch(e){}if(h.land){h.land=null;}};
  HELM.list.push(h);HELM.stat.spawn++;return h;
}
function helmInit(G){}
function helmRef(G){return typeof warRef==='function'?warRef():G.player.pos;}
function helmSay(t,s,force){if(!force&&X42.t-HELM.sayT<10)return;HELM.sayT=X42.t;try{warRadio(t,s||3);}catch(e){}}
function helmStep(G,dt){
  if(!X42.data){if(X42.err)throw new Error('немає даних гелікоптерів');return;}
  const ref=helmRef(G);
  /* виліт патруля */
  if(!HELM.list.length&&(HELM.spawnT-=dt)<=0&&typeof WAR!=='undefined'&&SALT_FEAT.war!==false){
    HELM.spawnT=(150+Math.random()*110)*(SALT.lite?1.4:1);const a=Math.random()*6.283,d=1500+Math.random()*300,x=ref.x+Math.cos(a)*d,z=ref.z+Math.sin(a)*d,y=Math.max(saltH(x,z),saltH(ref.x,ref.z))+150;
    if(helmMake(G,new G.THREE.Vector3(x,y,z),Math.atan2(ref.x-x,ref.z-z)))helmSay('Наша вертушка в районі — прикриває від шахедів.',3.2,true);}
  helmLandCheck(G,dt,ref);
  for(let i=HELM.list.length-1;i>=0;i--){const h=HELM.list[i];
    if(h.gone){HELM.list.splice(i,1);continue;}
    if(h.dead){if((h.wreckT-=dt)<=0)x42HeliDrop(G,h);continue;}
    if(h.st==='down'){if(h.land)h.land=null;x42HeliFall(G,h,dt);x42Snd(h,G);continue;}
    helmUpdate(G,h,dt,ref);if(!h.gone){x42HeliSpin(h,dt,h.land&&h.land.st==='ground'?17:20);x42Snd(h,G);}}
  aamStep(G,dt);
}
/* ── політ: прихід, патруль, атака, відхід; висадка має свої фази ── */
function helmUpdate(G,h,dt,ref){
  h.t+=dt;const p=h.pos,vd=h.vd,T=G.THREE;
  if(h.land){helmLandFly(G,h,dt);return;}
  if(h.t>h.life&&h.st!=='out'){h.st='out';h.ox=p.x-ref.x;h.oz=p.z-ref.z;const l=Math.hypot(h.ox,h.oz)||1;h.ox/=l;h.oz/=l;}
  let spd=46,agl=h.agl;
  if(h.st==='out'){vd.set(h.ox*64,0,h.oz*64);agl=190;if(Math.hypot(p.x-ref.x,p.z-ref.z)>2700){x42HeliDrop(G,h);return;}}
  else{
    h.cx+=(ref.x-h.cx)*dt*.03;h.cz+=(ref.z-h.cz)*dt*.03;const dx=p.x-h.cx,dz=p.z-h.cz,d=Math.hypot(dx,dz)||1;
    if(h.st==='in'&&d<h.R*1.3)h.st='patrol';
    if(h.st==='in'){vd.set(-dx/d*62,0,-dz/d*62);}
    else{const tx=-dz/d*h.dir,tz=dx/d*h.dir,k=Math.max(-1,Math.min(1,(h.R-d)/120));vd.set((tx+dx/d*k)*spd,0,(tz+dz/d*k)*spd);}
    /* атака: розвернутись до цілі */
    if((h.scanT-=dt)<=0){h.scanT=.4;h.tg=h.ammo>0?helmScan(G,h):null;HELM.stat.scan++;}
    if(h.tg&&h.tg.alive()){const tp=h.tg.pos(),bx=tp.x-p.x,bz=tp.z-p.z,bd=Math.hypot(bx,bz)||1,dist=Math.hypot(bx,tp.y-p.y,bz);
      const off=Math.abs(((Math.atan2(bx,bz)-h.yaw+9.4248)%6.2832)-3.1416);
      if(off>.9||dist>2400)vd.set(bx/bd*52,0,bz/bd*52);
      h.cd-=dt;if(h.cd<=0&&dist<2600&&off<1.3&&h.ammo>0){helmFire(G,h,h.tg);h.cd=2.2;h.tg=null;}}
    else{h.cd=Math.max(h.cd-dt,.6);if(typeof helxAG==='function'&&x43On('helx'))try{helxAG(G,h,dt,vd);}catch(e){saltFeatFail('helx',e);}}   /* 1143: ракети повітря-земля */
    if(h.ammo<=0&&!(h.agm>0&&typeof helxAG==='function'&&x43On('helx'))&&h.st!=='out'&&!h.said0){h.said0=true;helmSay('Борт відстрілявся, іде на перезарядку.',3);h.life=Math.min(h.life,h.t+20);}}
  const fl=x42FloorC(h,dt);vd.y=Math.max(-6,Math.min(8,(fl+agl-p.y)*.35));
  x42HeliFly(h,dt,5.5,3);
}
/* ── цілі: шахеди, крилаті ракети, ворожий розвідник ── */
function helmTarget(kind,o){
  if(kind==='sh')return {kind:kind,ref:o,pos:()=>o.pos,vel:()=>HELM._v.copy(o.dir).multiplyScalar(o.spd||0),alive:()=>!o.dead&&o.mode!=='fall'&&SH.list.indexOf(o)>=0};
  if(kind==='msl')return {kind:kind,ref:o,pos:()=>o.pos,vel:()=>HELM._v.copy(o.dir).multiplyScalar(o.spd||0),alive:()=>!o.dead&&o.hp>0};
  return {kind:kind,ref:o,pos:()=>o.g.position,vel:()=>HELM._v.set(o.vx||0,0,o.vz||0),alive:()=>!o.down&&typeof ML2!=='undefined'&&ML2.air.rec===o};
}
function helmScan(G,h){
  HELM._v=HELM._v||new G.THREE.Vector3();const p=h.pos;let best=null,bd=3200;
  const look=(kind,o,q)=>{if(HELM.tgd.has(o))return;const d=p.distanceTo(q);if(d<bd){bd=d;best=[kind,o];}};
  try{if(typeof SH!=='undefined')for(const s of SH.list)if(!s.dead&&s.mode!=='fall')look('sh',s,s.pos);}catch(e){}
  try{if(typeof WAR!=='undefined')for(const m of WAR.msl)if(m.kind==='cruise'&&!m.own&&!m.dead&&m.hp>0&&m.hp<1e8)look('msl',m,m.pos);}catch(e){}
  try{if(typeof ML2!=='undefined'&&ML2.air&&ML2.air.rec&&!ML2.air.rec.down)look('rec',ML2.air.rec,ML2.air.rec.g.position);}catch(e){}
  let bx=null;for(const f of HELM.tsrc||[])try{for(const t of f(h)||[]){if(!t||HELM.tgd.has(t.ref)||!t.alive())continue;const d=p.distanceTo(t.pos());if(d<bd){bd=d;bx=t;best=null;}}}catch(e){}   /* 1143: цілі інших модулів (ворожий гелікоптер, літак) */
  if(bx)return bx;
  return best?helmTarget(best[0],best[1]):null;
}
function helmFire(G,h,tg){
  const T=G.THREE,K=helmKit(T),i=4-h.ammo;h.ammo--;const tb=h.tubes[[0,3,1,2][i]%h.tubes.length];h.M.g.updateMatrixWorld(true);
  const p=new T.Vector3(tb[0],tb[1],tb[2]).applyMatrix4(h.M.g.matrixWorld),fw=new T.Vector3(0,0,1).transformDirection(h.M.g.matrixWorld);
  const g=new T.Group();g.add(new T.Mesh(K.mb,K.mBody));g.add(new T.Mesh(K.mn,K.mBand));for(let k=0;k<4;k++){const f=new T.Mesh(K.mf,K.mBand);f.position.z=-.58;f.rotation.z=k*Math.PI/2;f.position.x=Math.cos(k*Math.PI/2)*.08;f.position.y=Math.sin(k*Math.PI/2)*.08;g.add(f);}
  const fl=new T.Mesh(K.fl,K.mFl);fl.visible=false;g.add(fl);g.position.copy(p);g.userData.noMerge=true;G.scene.add(g);
  const m={g:g,fl:fl,pos:g.position,vel:h.vel.clone().addScaledVector(fw,22).add(new T.Vector3(0,-3,0)),t:0,tg:tg,smT:0,miss:Math.random()<.12,from:h,u:new T.Vector3(),q:new T.Vector3()};
  HELM.aam.push(m);HELM.tgd.set(tg.ref,m);HELM.stat.aam++;
  try{if(typeof warFar==='function')warFar(null,'launch',p.clone(),1.1,1.35);}catch(e){}
  helmSay(tg.say||(tg.kind==='sh'?(Math.random()<.5?'Борт ЗСУ: пуск по шахеду.':'Вертушка працює по шахеду — пуск!'):tg.kind==='msl'?'Борт: пуск по крилатій ракеті.':'Борт: бачу розвідника, пуск.'),2.6);
}
/* ── ракета повітря-повітря ── */
/* димний слід: стрічка, повернута до камери; точки кожні 2,5 м, з віком ширшає й тане (4,5 с); лишається й після ракети */
const AAM_TR={list:[],mat:null};
function aamTrailAdd(G,m){
  let tr=m.tr;if(!tr){const T=G.THREE,N=700;if(!AAM_TR.mat)AAM_TR.mat=new T.MeshLambertMaterial({color:0xdcd8cf,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
    const g=new T.BufferGeometry(),P=new Float32Array(N*2*3),C=new Float32Array(N*2*4),Nn=new Float32Array(N*2*3),I=[];for(let i=0;i<N-1;i++){const a=i*2;I.push(a,a+1,a+2,a+1,a+3,a+2);}
    g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('color',new T.BufferAttribute(C,4));g.setAttribute('normal',new T.BufferAttribute(Nn,3));g.setIndex(I);g.setDrawRange(0,0);
    const ms=new T.Mesh(g,AAM_TR.mat);ms.frustumCulled=false;ms.userData.noMerge=true;ms.renderOrder=4;G.scene.add(ms);tr=m.tr={pts:[],g:g,ms:ms,N:N,live:true};AAM_TR.list.push(tr);}
  const p=m.pos,L=tr.pts[tr.pts.length-1];if(L&&Math.hypot(p.x-L[0],p.y-L[1],p.z-L[2])<2.5)return;
  if(L){const d=Math.hypot(p.x-L[0],p.y-L[1],p.z-L[2]),n=Math.min(12,Math.floor(d/2.5));for(let k=1;k<n;k++){const f=k/n;tr.pts.push([L[0]+(p.x-L[0])*f,L[1]+(p.y-L[1])*f,L[2]+(p.z-L[2])*f,X42.t-(1-f)*.016]);}}
  tr.pts.push([p.x,p.y,p.z,X42.t]);if(tr.pts.length>tr.N)tr.pts.splice(0,tr.pts.length-tr.N);
}
function aamTrails(G){
  const cam=G.camera.position,now=X42.t;
  for(let i=AAM_TR.list.length-1;i>=0;i--){const tr=AAM_TR.list[i],Q=tr.pts;while(Q.length&&now-Q[0][3]>4.5)Q.shift();
    if(!Q.length){if(!tr.live){G.scene.remove(tr.ms);tr.g.dispose();AAM_TR.list.splice(i,1);}else tr.g.setDrawRange(0,0);continue;}
    const P=tr.g.attributes.position.array,C=tr.g.attributes.color.array,Nn=tr.g.attributes.normal.array,n=Q.length;
    for(let k=0;k<n;k++){const q=Q[k],a=Q[Math.max(0,k-1)],b=Q[Math.min(n-1,k+1)];let tx=b[0]-a[0],ty=b[1]-a[1],tz=b[2]-a[2];const vx=cam.x-q[0],vy=cam.y-q[1],vz=cam.z-q[2];
      let sx=ty*vz-tz*vy,sy=tz*vx-tx*vz,sz=tx*vy-ty*vx;const sl=Math.hypot(sx,sy,sz)||1,age=now-q[3],w=(.32+age*.95)/2,al=Math.pow(Math.max(0,1-age/4.5),1.4)*.62*Math.min(1,k/3+.2);sx*=w/sl;sy*=w/sl;sz*=w/sl;
      const o=k*6;P[o]=q[0]+sx;P[o+1]=q[1]+sy;P[o+2]=q[2]+sz;P[o+3]=q[0]-sx;P[o+4]=q[1]-sy;P[o+5]=q[2]-sz;const vl=Math.hypot(vx,vy,vz)||1;for(const j of [0,3]){Nn[o+j]=vx/vl;Nn[o+j+1]=vy/vl;Nn[o+j+2]=vz/vl;}
      const c=k*8,sh=.82+Math.min(.18,age*.05);C[c]=C[c+4]=sh;C[c+1]=C[c+5]=sh;C[c+2]=C[c+6]=sh;C[c+3]=C[c+7]=al;}
    tr.g.attributes.position.needsUpdate=true;tr.g.attributes.color.needsUpdate=true;tr.g.attributes.normal.needsUpdate=true;tr.g.setDrawRange(0,Math.max(0,(n-1)*6));}
}
function aamStep(G,dt){
  const T=G.THREE;try{if(G.time&&G.time.frame!=null){if(HELM._af===G.time.frame)return;HELM._af=G.time.frame;}}catch(e){}aamTrails(G);
  for(let i=HELM.aam.length-1;i>=0;i--){const m=HELM.aam[i],p=m.pos;m.t+=dt;const prev=m.q.copy(p);let tp=null;
    const live=m.tg&&m.tg.alive();
    if(m.t<.25){m.vel.y-=9.8*dt;}
    else{const spd=m.vel.length()||1,u=m.u.copy(m.vel).multiplyScalar(1/spd);let ns=spd+((m.t<2.7?265:0)-.00011*spd*spd)*dt;ns=Math.min(690,Math.max(60,ns));
      if(live&&!m.lost){tp=m.tg.pos();const tv=m.tg.vel(),dist=p.distanceTo(tp),tgo=dist/Math.max(ns,240);const ax=tp.x+tv.x*tgo-p.x,ay=tp.y+tv.y*tgo-p.y,az=tp.z+tv.z*tgo-p.z,al=Math.hypot(ax,ay,az)||1;
        const dx=ax/al,dy=ay/al,dz=az/al,dot=Math.max(-1,Math.min(1,u.x*dx+u.y*dy+u.z*dz)),ang=Math.acos(dot),wm=Math.min(4,300/Math.max(ns,60))*dt;
        if(ang>1e-4){const k=Math.min(1,wm/ang);u.x+=(dx-u.x)*k;u.y+=(dy-u.y)*k;u.z+=(dz-u.z)*k;u.normalize();}}
      m.vel.copy(u).multiplyScalar(ns);m.fl.visible=m.t<2.7;if(m.fl.visible){const s=.8+Math.random()*.5;m.fl.scale.set(s,s,.8+Math.random()*.6);}}
    p.addScaledVector(m.vel,dt);if(m.vel.lengthSq()>1)m.g.lookAt(p.x+m.vel.x,p.y+m.vel.y,p.z+m.vel.z);
    if(m.t>.25){aamTrailAdd(G,m);if(m.t<1.2&&(m.smT-=dt)<=0){m.smT=.06;try{G.fx.smoke(p.clone().addScaledVector(m.u,-.9),{size:1+Math.random()*.6,life:2.4+Math.random(),rise:.15,count:1,color:0xe9e5dc,alpha:.45});}catch(e){}}}
    /* неконтактний підрив: найближча точка відрізка кроку до цілі */
    if(live&&tp&&!m.miss&&m.t>.4){const sx=p.x-prev.x,sy=p.y-prev.y,sz=p.z-prev.z,L2=sx*sx+sy*sy+sz*sz||1;let k=((tp.x-prev.x)*sx+(tp.y-prev.y)*sy+(tp.z-prev.z)*sz)/L2;k=Math.max(0,Math.min(1,k));
      const cx=prev.x+sx*k,cy=prev.y+sy*k,cz=prev.z+sz*k;if(Math.hypot(tp.x-cx,tp.y-cy,tp.z-cz)<6){p.set(cx,cy,cz);aamHit(G,m);HELM.aam.splice(i,1);continue;}}
    if(m.miss&&live&&tp&&p.distanceTo(tp)<40)m.lost=true;
    if(live&&tp&&!m.dc&&m.tg.decoy&&p.distanceTo(tp)<280){m.dc=1;try{if(m.tg.decoy(m)){m.lost=true;m.miss=true;}}catch(e){}}   /* 1143: теплові пастки відводять ракету */
    if(!live&&m.t>.6&&!m.lostT)m.lostT=m.t;
    if(m.t>8.5||(m.lostT&&m.t-m.lostT>.7)||p.y<saltH(p.x,p.z)+1){aamPop(G,m);HELM.aam.splice(i,1);continue;}
  }
}
function aamEnd(G,m){try{G.scene.remove(m.g);}catch(e){}if(m.tg)HELM.tgd.delete(m.tg.ref);if(m.tr)m.tr.live=false;}
function aamPop(G,m){aamEnd(G,m);HELM.stat.miss++;const p=m.pos.clone();try{G.fx.explosion(p,1.3);if(typeof warFar==='function')warFar('explosion',null,p,.6,1.35);}catch(e){}if((m.miss||m.lost)&&m.from&&m.from.side==='own')helmSay('Борт: промах, перезаходжу.',2.4);}
function aamHit(G,m){
  aamEnd(G,m);HELM.stat.hit++;const tg=m.tg,o=tg.ref,at=m.pos.clone();
  try{G.fx.sparks(at,m.u.clone().negate(),12);}catch(e){}
  if(tg.hit){try{G.fx.explosion(at,1.7);if(typeof warFar==='function')warFar('explosion',null,at,.9,1.2);tg.hit(at,m);}catch(e){}return;}   /* 1143: ціль сама знає, що з нею стається */
  if(tg.kind==='sh'){HELM.stat.shahed++;try{SH.stat.heli=(SH.stat.heli||0)+1;shBoom(o,o.pos,true);}catch(e){o.hp=0;o.how='blast';}if(Math.random()<.6)helmSay(Math.random()<.5?'Борт: ціль уражено.':'Є влучання — мінус шахед.',2.4);}
  else if(tg.kind==='msl'){HELM.stat.cruise++;o.hp=0;}
  else{HELM.stat.rec++;try{if(o.e&&!o.e.dead)saltDestKill(o.e,at);}catch(e){}o.down=true;try{G.fx.explosion(at,1.6);}catch(e){}helmSay('Борт: розвідника збито.',2.4);}
}
/* ── висадка десанту ── */
function helmZsu(){let n=0;try{for(const b of LIFE.bots)if(b.alive&&b.side==='zsu'&&!b.fixed)n++;}catch(e){}return n;}
function helmLandCheck(G,dt,ref){
  if((HELM.landT-=dt)>0)return;HELM.landT=25;
  if(!x42Foot()||SALT.droneOnly||!LIFE.squad||x42Busy()||!G.player.alive||typeof WAR==='undefined')return;
  const n=Math.min(4,6-helmZsu());if(n<2){HELM.landT=40;return;}
  if(HELM.list.some(h=>h.land))return;
  const lz=helmLZ(G,G.player.pos);if(!lz){HELM.stat.noLZ++;if(++HELM.landTry>3){HELM.landTry=0;HELM.landT=120;}return;}
  HELM.landTry=0;HELM.landT=210+Math.random()*120;
  let h=HELM.list.find(q=>!q.dead&&q.st!=='down'&&q.st!=='out'&&!q.gone);
  if(!h){const a=Math.random()*6.283,d=1400,x=lz.x+Math.cos(a)*d,z=lz.z+Math.sin(a)*d,y=Math.max(saltH(x,z),lz.y)+130;h=helmMake(G,new G.THREE.Vector3(x,y,z),Math.atan2(lz.x-x,lz.z-z));if(!h)return;}
  const pp=G.player.pos,qd=Math.hypot(pp.x-lz.x,pp.z-lz.z)||1,mx=lz.x+(pp.x-lz.x)/qd*11,mz=lz.z+(pp.z-lz.z)/qd*11;
  h.land={x:lz.x,z:lz.z,y:lz.y,n:n,st:'go',t:0,wait:0,k:0,smT:0,mx:mx,mz:mz,my:saltH(mx,mz),yaw:Math.atan2(lz.x-h.pos.x,lz.z-h.pos.z)};h.life=Math.max(h.life,h.t+150);
  HELM.stat.land++;helmSay('Вертушка з поповненням іде до вас — сідаємо поруч, позначу майданчик димом.',3.6,true);
}
/* рівний вільний майданчик: без будинків, дерев, предметів і води в колі 10 м, ухил ≤ 1,1 м */
function helmLZ(G,pp){
  const T=G.THREE,o=new T.Vector3(),dn=new T.Vector3(0,-1,0);
  for(let k=0;k<70;k++){const a=Math.random()*6.283,r=30+Math.random()*(k<35?50:110),x=pp.x+Math.cos(a)*r,z=pp.z+Math.sin(a)*r,c=landAt(SALT.ox+x,SALT.oz+z);
    if(c<0||c===2||c===6||c===7||c===8||c===9)continue;
    try{if(!saltFree(x,z,11)||saltInBld(x,z))continue;if(typeof g2RoadDist==='function'&&g2RoadDist(x,z).d<2)continue;if(typeof saltDemAt==='function'&&!saltDemAt(x,z))continue;}catch(e){continue;}
    const h0=saltH(x,z);let ok=true;for(let q=0;q<8&&ok;q++){const qx=x+Math.cos(q*.785)*9.5,qz=z+Math.sin(q*.785)*9.5;if(Math.abs(saltH(qx,qz)-h0)>1.1||landAt(SALT.ox+qx,SALT.oz+qz)===6)ok=false;}
    if(!ok)continue;
    try{const cs=VEIL.cs;for(let i=-1;i<=1&&ok;i++)for(let j=-1;j<=1&&ok;j++){const l=VEIL.m.get((Math.floor(x/cs)+i+32768)*65536+(Math.floor(z/cs)+j+32768));if(l)for(const v of l)if(Math.hypot(v.x-x,v.z-z)<v.r+10){ok=false;break;}}}catch(e){}
    if(!ok)continue;
    try{for(let q=0;q<9&&ok;q++){const qx=x+(q?Math.cos(q*.785)*7:0),qz=z+(q?Math.sin(q*.785)*7:0),gy=saltH(qx,qz);o.set(qx,gy+25,qz);const hh=G.physics.raycast(o,dn,30);if(hh&&hh.point&&hh.point.y>gy+.55)ok=false;}}catch(e){}
    if(ok)return {x:x,z:z,y:h0};}
  return null;
}
function helmLandFly(G,h,dt){
  const L=h.land,p=h.pos,vd=h.vd,P=G.player;L.t+=dt;const dx=L.x-p.x,dz=L.z-p.z,d=Math.hypot(dx,dz)||1,agl=p.y-L.y;
  /* зелений дим на майданчику, поки борт заходить */
  if(L.st!=='go'&&L.st!=='lift'&&(L.smT-=dt)<=0&&L.k<1){L.smT=.22;try{G.fx.smoke(new G.THREE.Vector3(L.mx,L.my+.3,L.mz),{size:2.2,life:5,rise:1.1,count:1,color:0x74c25c,alpha:.55});}catch(e){}}
  /* пил від гвинта */
  if(agl<26&&(L.dT=(L.dT||0)-dt)<=0){L.dT=.05;const a=Math.random()*6.283,r=4+Math.random()*8,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r,c=landAt(SALT.ox+x,SALT.oz+z);
    try{G.fx.smoke(new G.THREE.Vector3(x,saltH(x,z)+.4,z),{size:2.4+Math.random()*2.2,life:1.5+Math.random(),rise:.5,count:1,color:c===1||c===0?0xa49a7c:c===3||c===4?0x9b968d:0x8f8a72,alpha:.34*(1-agl/26)});}catch(e){}}
  if(L.st==='go'){vd.set(dx/d*60,0,dz/d*60);const fl=x42FloorC(h,dt);vd.y=Math.max(-6,Math.min(8,(Math.max(fl,L.y)+110-p.y)*.35));if(d<700){L.st='appr';L.yaw=Math.atan2(dx,dz);}}
  else if(L.st==='appr'){const s=Math.max(3,Math.min(55,d*.11));vd.set(dx/d*s,0,dz/d*s);const ty=L.y+2.5+Math.min(110,d*.16);vd.y=Math.max(-7,Math.min(6,(ty-p.y)*.6));h.face=L.yaw;
    if(d<18&&Math.hypot(h.vel.x,h.vel.z)<8)L.st='hover';}
  else if(L.st==='hover'){h.face=L.yaw;vd.set(Math.max(-4,Math.min(4,dx*.8)),0,Math.max(-4,Math.min(4,dz*.8)));
    const pd=Math.hypot(P.pos.x-L.x,P.pos.z-L.z);
    if(pd<8&&agl>4){vd.y=(L.y+9-p.y)*.8;L.wait+=dt;if(L.wait>12){L.st='lift';HELM.stat.abort++;helmSay('Майданчик зайнятий — іду на друге коло.',3);}}
    else{vd.y=-Math.max(.5,Math.min(3.5,agl*.7));if(agl<.12&&d<1.5){p.y=L.y;h.vel.set(0,0,0);vd.set(0,0,0);L.st='ground';L.t=0;x42Cols(G,h,true);}}}
  else if(L.st==='ground'){vd.set(0,0,0);h.vel.set(0,0,0);p.y=L.y;
    if(L.t>1.2&&L.k<L.n&&L.t>1.2+L.k*.6){const s=L.k%2?1:-1,fx=Math.sin(h.yaw),fz=Math.cos(h.yaw),rx=-fz,rz=fx,lz=.6+((L.k/2)|0)*.7,x=p.x+fx*lz+rx*s*2.2,z=p.z+fz*lz+rz*s*2.2;
      try{const b=saltBotMake(G,'zsu',x,z);b.yaw=h.yaw+s*Math.PI/2;HELM.stat.troops++;}catch(e){}L.k++;
      if(L.k===L.n)helmSay(L.n===4?'Десант на землі — четверо бійців до вас!':'Десант на землі: '+L.n+' бійці до вас.',3.2,true);}
    if(L.k>=L.n&&L.t>1.2+L.n*.6+2.5){L.st='lift';x42Cols(G,h,false);}}
  else if(L.st==='lift'){x42Cols(G,h,false);vd.set(0,4,0);if(agl>24){h.land=null;h.st='patrol';h.cx=p.x;h.cz=p.z;helmSay('Борт пішов.',2);return;}}
  x42HeliFly(h,dt,L.st==='hover'||L.st==='ground'?3:5,L.st==='hover'?4:3);
  if(L.st==='ground'){h.pitch*=.9;h.bank*=.9;h.M.g.rotation.set(-h.pitch,h.yaw,h.bank);}
}
