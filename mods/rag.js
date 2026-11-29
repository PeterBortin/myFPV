/* ===== 1141: тіла з фізикою — ragdoll (прапорець SALT_FEAT.rag) =====
   Убитий боєць (ворог, свій, цивільний) падає не анімацією, а як тіло: 16 точок — таз, груди, шия, голова, плечі, лікті, зап'ястки, стегна, коліна,
   щиколотки. Тулуб жорсткий, кінцівки — на шарнірах з обмеженнями: коліно й лікоть гнуться в один бік, стегно не заходить далеко назад, шия — у межах.
   Верле, крок 1/90 с, 8 ітерацій зв'язків; земля — та сама сітка, що бачить гравець (saltY); колайдери поруч (через сітку bvh) — сходинки, підвіконня,
   стіни, борти, підлога складу: тіло скочується зі сходів і з підвіконня, лягає на дах, не проходить крізь стіну.
   Імпульс від кулі — у ту частину, куди влучило (у голову сильніше), ноги підгинаються; від вибуху — від центру з підкиданням; тіла, що вже лежать,
   вибух підкидає знову, а постріл у тіло його штовхає. Автомат падає з рук окремо й лягає на бік.
   Одночасно рухається до 8 тіл: заспокоєне (або через 7 с) застигає в позі, найстаріше застигає, коли падає дев'яте. Далі 75 м — колишня анімація падіння.
   Розчленування (gore.js) бере кукси й шматки з поточних кісток — працює з будь-якою позою; розірване тіло з симуляції знімається. */
const RAG={list:[],max:8,stamp:0,C:null,IM:null,stat:{n:0,frozen:0,woke:0,box:0,skip:0}};
const RAG_REST=[[0,.98,0],[0,1.28,0],[0,1.58,0],[0,1.74,.01],[-.2,1.48,0],[-.2,1.19,0],[-.2,.93,0],[.2,1.48,0],[.2,1.19,0],[.2,.93,0],[-.095,.92,0],[-.095,.48,0],[-.095,.05,0],[.095,.92,0],[.095,.48,0],[.095,.05,0]];
const RAG_R=[.13,.15,.08,.11,.07,.06,.05,.07,.06,.05,.09,.07,.06,.09,.07,.06];
function ragInit(G){
  /* зв'язки: [a,b,мін,макс] */
  const C=[],rd=(a,b)=>{const p=RAG_REST[a],q=RAG_REST[b];return Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);},eq=(a,b)=>{const d=rd(a,b);C.push(a,b,d,d);},rg=(a,b,lo,hi)=>C.push(a,b,lo,hi);
  const T=[0,1,2,4,7,10,13];for(let i=0;i<T.length;i++)for(let j=i+1;j<T.length;j++)eq(T[i],T[j]);
  eq(2,3);rg(1,3,.34,.47);rg(4,3,.22,9);rg(7,3,.22,9);
  eq(4,5);eq(5,6);eq(7,8);eq(8,9);rg(4,6,.14,.55);rg(7,9,.14,.55);rg(5,0,.22,9);rg(8,0,.22,9);rg(6,0,.12,9);rg(9,0,.12,9);rg(5,1,.13,9);rg(8,1,.13,9);
  eq(10,11);eq(11,12);eq(13,14);eq(14,15);rg(10,12,.32,.87);rg(13,15,.32,.87);rg(11,1,.42,9);rg(14,1,.42,9);rg(11,14,.14,9);rg(12,15,.1,9);rg(11,13,.12,9);rg(14,10,.12,9);
  RAG.C=new Float64Array(C);RAG.IM=new Float64Array([.4,.4,.4,.8,.4,1,1.2,.4,1,1.2,.4,1,1.2,.4,1,1.2]);
  if(typeof bloodDamage==='function'&&!bloodDamage.__rg){const o=bloodDamage;bloodDamage=function(b,a,pt,dir){const r=o.apply(this,arguments);
      try{if(r===true&&b&&!b.alive&&SALT_FEAT.rag!==false)b._rgHit={p:pt?{x:pt.x,y:pt.y,z:pt.z}:null,d:dir?{x:dir.x,y:dir.y,z:dir.z}:null,a:a,t:LIFE.t};}catch(e){}return r;};bloodDamage.__rg=1;}
  if(typeof goreHit==='function'&&!goreHit.__rg){const o=goreHit;goreHit=function(b,part,a,pt,dir){const r=o.apply(this,arguments);try{if(b&&b._rg&&pt&&dir)ragPush(b._rg,pt,dir,1.8);}catch(e){}return r;};goreHit.__rg=1;}
}
/* з боту: true — тілом керує цей модуль (поза не чіпається) */
function ragTake(b,dt){
  if(SALT_FEAT.rag===false)return false;let R=b._rg;
  if(R===undefined){R=null;try{R=ragStart(b);}catch(e){R=null;saltFeatFail('rag',e);}b._rg=R;}
  return !!R&&!R.gone;
}
function ragStart(b){
  const G=SALT.G,m=b.m;if(!m||!m.g||!m.legL||!m.armL||!m.hips||b.gib||b.swim||b.carried||b.evac||m.g.visible===false||(b.dead||0)>.4)return null;
  const c=G.camera.position;if(Math.hypot(b.pos.x-c.x,b.pos.z-c.z)>75){RAG.stat.skip++;return null;}
  const act=RAG.list.filter(q=>q.act),mx=SALT.lite?4:RAG.max;if(act.length>=mx)ragFreeze(act[0]);
  const T=G.THREE;m.g.updateMatrixWorld(true);
  const P=new Float64Array(48),Q=new Float64Array(48),v=RAG._v||(RAG._v=new T.Vector3());
  const at=(i,o,x,y,z)=>{v.set(x||0,y||0,z||0);o.localToWorld(v);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z;};
  /* тулуб — у рамці таза, рівна спина (зв'язки одразу виконані); кінцівки — з поточної пози */
  at(0,m.hips);at(1,m.hips,0,.3,0);at(2,m.hips,0,.6,0);at(3,m.hips,0,.76,.01);at(4,m.hips,-.2,.5,0);at(7,m.hips,.2,.5,0);at(10,m.hips,-.095,-.06,0);at(13,m.hips,.095,-.06,0);
  at(5,m.armL.lo);at(6,m.armL.hand);at(8,m.armR.lo);at(9,m.armR.hand);at(11,m.legL.sh);at(12,m.legL.ft);at(14,m.legR.sh);at(15,m.legR.ft);
  const R={b:b,p:P,q:Q,gy:new Float64Array(16),cont:new Uint8Array(16),bx:[],t:0,calm:0,acc:0,h:1/90,act:true,gone:false,rifle:null,F:new T.Vector3(0,0,1)};
  /* швидкість тіла в мить смерті (ikPose рахує її в осях бійця) */
  let vx=0,vz=0;try{const I=m.ik,sy=Math.sin(b.yaw||0),cy=Math.cos(b.yaw||0);if(I&&isFinite(I.vf)){vx=I.vf*sy+I.vs*cy;vz=I.vf*cy-I.vs*sy;}const sp=Math.hypot(vx,vz);if(sp>6){vx*=6/sp;vz*=6/sp;}}catch(e){}
  for(let i=0;i<16;i++){Q[i*3]=P[i*3]-vx*R.h;Q[i*3+1]=P[i*3+1];Q[i*3+2]=P[i*3+2]-vz*R.h;}
  ragFrame(R);const F=R.F,h=R.h,dv=(i,x,y,z)=>{Q[i*3]-=x*h;Q[i*3+1]-=y*h;Q[i*3+2]-=z*h;};
  /* ноги підгинаються, таз осідає */
  dv(11,F.x*.9,-.4,F.z*.9);dv(14,F.x*.9,-.4,F.z*.9);dv(0,-F.x*.3,-.6,-F.z*.3);dv(10,0,-.5,0);dv(13,0,-.5,0);
  const H=b._rgHit;if(H&&H.d&&LIFE.t-H.t<.6)ragPush(R,H.p,H.d,2.3,true);
  const B=b._rgBlast;if(B&&LIFE.t-B.t<.6)ragBlastOne(R,B.x,B.y,B.z,B.rad,B.dmg);
  try{if(m.k)m.k.dead=1;}catch(e){}
  try{ragRifle(R);}catch(e){}
  ragGround(R);ragGather(R);RAG.list.push(R);RAG.stat.n++;return R;
}
/* імпульс у найближчу до точки частину тіла (голова — сильніше), сусідні точки — слабше */
function ragPush(R,p,d,mag,first){
  if(!R||R.gone||!d)return;ragWake(R);const P=R.p,Q=R.q,h=R.h,dl=Math.hypot(d.x,d.y,d.z)||1;let bi=1,bd=1e9;
  if(p)for(let i=0;i<16;i++){const k=i*3,dd=(P[k]-p.x)*(P[k]-p.x)+(P[k+1]-p.y)*(P[k+1]-p.y)+(P[k+2]-p.z)*(P[k+2]-p.z);if(dd<bd){bd=dd;bi=i;}}
  const m=mag*(bi===3?1.45:1),dx=d.x/dl,dy=d.y/dl,dz=d.z/dl,C=RAG.C;
  const add=(i,k)=>{Q[i*3]-=dx*m*k*h;Q[i*3+1]-=dy*m*k*h;Q[i*3+2]-=dz*m*k*h;};add(bi,1);
  for(let j=0;j<C.length;j+=4){if(C[j]===bi)add(C[j+1],.35);else if(C[j+1]===bi)add(C[j],.35);}
  if(first)for(const i of [0,1,2,4,7])add(i,.25);
}
function ragBlastOne(R,x,y,z,rad,dmg){
  const P=R.p,Q=R.q,h=R.h,k0=Math.min(1.4,(dmg||80)/150+.5);
  for(let i=0;i<16;i++){const k=i*3;let dx=P[k]-x,dy=P[k+1]-y+.3,dz=P[k+2]-z;const d=Math.hypot(dx,dy,dz)||.1,s=Math.max(0,Math.min(1,1-d/(rad*1.6)));if(s<=0)continue;
    const sp=Math.min(14,(4+10*s)*k0);dx/=d;dy/=d;dz/=d;Q[k]-=dx*sp*h;Q[k+1]-=(dy*sp+2+4*s)*h;Q[k+2]-=dz*sp*h;}
}
/* вибух: тіла поруч (і ті, що вже застигли) */
function ragBlast(x,y,z,rad,dmg){
  if(SALT_FEAT.rag===false)return;
  for(const R of RAG.list){if(R.gone)continue;const P=R.p;if(Math.hypot(P[0]-x,P[2]-z)>rad*1.5)continue;ragWake(R);ragBlastOne(R,x,y,z,rad,dmg);}
}
function ragWake(R){if(R.act||R.gone)return;const act=RAG.list.filter(q=>q.act),mx=SALT.lite?4:RAG.max;if(act.length>=mx)ragFreeze(act[0]);R.act=true;R.calm=0;R.t=Math.min(R.t,3.5);
  for(let k=0;k<48;k++)R.q[k]=R.p[k];RAG.stat.woke++;}
function ragFreeze(R){if(!R||!R.act)return;R.act=false;RAG.stat.frozen++;}
/* рамка тулуба: F — вперед (з плечей і хребта) */
function ragFrame(R){const P=R.p,ux=P[3]-P[0],uy=P[4]-P[1],uz=P[5]-P[2],ul=Math.hypot(ux,uy,uz)||1,u0=ux/ul,u1=uy/ul,u2=uz/ul;
  let rx=P[21]-P[12],ry=P[22]-P[13],rz=P[23]-P[14];const dr=rx*u0+ry*u1+rz*u2;rx-=u0*dr;ry-=u1*dr;rz-=u2*dr;const rl=Math.hypot(rx,ry,rz)||1;rx/=rl;ry/=rl;rz/=rl;
  R.F.set(ry*u2-rz*u1,rz*u0-rx*u2,rx*u1-ry*u0);}
/* земля під кожною точкою — раз на кадр */
function ragGround(R){const P=R.p,rel=!!SALT.relief;for(let i=0;i<16;i++){const k=i*3;let g;try{g=rel?saltY(P[k],P[k+2]):saltH(P[k],P[k+2]);}catch(e){g=P[k+1]-5;}R.gy[i]=isFinite(g)?g:P[k+1]-5;}}
/* колайдери поруч тіла — раз на кадр, через сітку bvh (або перебором) */
function ragGather(R){
  const G=SALT.G,P=R.p,out=R.bx;out.length=0;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9;
  for(let i=0;i<16;i++){const k=i*3;if(P[k]<x0)x0=P[k];if(P[k]>x1)x1=P[k];if(P[k+1]<y0)y0=P[k+1];if(P[k+1]>y1)y1=P[k+1];if(P[k+2]<z0)z0=P[k+2];if(P[k+2]>z1)z1=P[k+2];}
  x0-=.8;x1+=.8;y0-=.8;y1+=.8;z0-=.8;z1+=.8;const st=++RAG.stamp;
  const add=b=>{if(!b||b._rgS===st)return;b._rgS=st;if(b.bulletOnly||b.playerOnly||b.surface==='enemy'||!b.min||!b.max)return;
    if(b.max.x<x0||b.min.x>x1||b.max.z<z0||b.min.z>z1||b.max.y<y0||b.min.y>y1)return;out.push(b);};
  if(typeof ACC!=='undefined'&&ACC.on&&ACC.m){const cs=ACC.cs;for(let ix=Math.floor(x0/cs);ix<=Math.floor(x1/cs);ix++)for(let iz=Math.floor(z0/cs);iz<=Math.floor(z1/cs);iz++){const l=ACC.m.get((ix+32768)*65536+(iz+32768));if(l)for(let j=0;j<l.length;j++)add(l[j]);}
    if(ACC.big)for(const b of ACC.big)add(b);}
  else for(const b of G.physics.boxes)add(b);
}
function ragCons(R){const P=R.p,C=RAG.C,W=RAG.IM;
  for(let j=0;j<C.length;j+=4){const ia=C[j],ib=C[j+1],a=ia*3,b=ib*3,lo=C[j+2],hi=C[j+3];
    const dx=P[b]-P[a],dy=P[b+1]-P[a+1],dz=P[b+2]-P[a+2],d=Math.sqrt(dx*dx+dy*dy+dz*dz)||1e-6;let t;if(d<lo)t=lo;else if(d>hi)t=hi;else continue;
    const wa=W[ia]/(W[ia]+W[ib]),wb=1-wa,k=(d-t)/d;P[a]+=dx*k*wa;P[a+1]+=dy*k*wa;P[a+2]+=dz*k*wa;P[b]-=dx*k*wb;P[b+1]-=dy*k*wb;P[b+2]-=dz*k*wb;}}
/* шарніри: коліно — вперед від лінії стегно–щиколотка, лікоть — назад, стегно не заходить далеко за площину тулуба */
function ragLimits(R){const P=R.p,F=R.F,fx=F.x,fy=F.y,fz=F.z;
  const fwd=(h,k,a,mn)=>{const mx=(P[h*3]+P[a*3])/2,my=(P[h*3+1]+P[a*3+1])/2,mz=(P[h*3+2]+P[a*3+2])/2,s=(P[k*3]-mx)*fx+(P[k*3+1]-my)*fy+(P[k*3+2]-mz)*fz;if(s<mn){const q=(mn-s)*.6;P[k*3]+=fx*q;P[k*3+1]+=fy*q;P[k*3+2]+=fz*q;}};
  fwd(10,11,12,.02);fwd(13,14,15,.02);
  const back=(s0,e,w)=>{const mx=(P[s0*3]+P[w*3])/2,my=(P[s0*3+1]+P[w*3+1])/2,mz=(P[s0*3+2]+P[w*3+2])/2,s=(P[e*3]-mx)*fx+(P[e*3+1]-my)*fy+(P[e*3+2]-mz)*fz;if(s>.05){const q=(s-.05)*.5;P[e*3]-=fx*q;P[e*3+1]-=fy*q;P[e*3+2]-=fz*q;}};
  back(4,5,6);back(7,8,9);
  const hip=(h,k)=>{const s=(P[k*3]-P[h*3])*fx+(P[k*3+1]-P[h*3+1])*fy+(P[k*3+2]-P[h*3+2])*fz;if(s<-.12){const q=(-.12-s)*.5;P[k*3]+=fx*q;P[k*3+1]+=fy*q;P[k*3+2]+=fz*q;}};
  hip(10,11);hip(13,14);}
function ragGroundP(R){const P=R.p,g=R.gy;for(let i=0;i<16;i++){const k=i*3,y=g[i]+RAG_R[i];if(P[k+1]<y){P[k+1]=y;R.cont[i]=1;}}}
function ragBoxes(R){const P=R.p,Q=R.q,B=R.bx;if(!B.length)return;
  for(let i=0;i<16;i++){const k=i*3,r=RAG_R[i];let x=P[k],y=P[k+1],z=P[k+2];
    for(let j=0;j<B.length;j++){const b=B[j],mn=b.min,mx=b.max;if(x<mn.x-r||x>mx.x+r||y<mn.y-r||y>mx.y+r||z<mn.z-r||z>mx.z+r)continue;
      const top=mx.y+r-y,p0=x-(mn.x-r),p1=(mx.x+r)-x,q0=z-(mn.z-r),q1=(mx.z+r)-z,hm=Math.min(p0,p1,q0,q1);
      if(Q[k+1]>=mx.y+r-.03||top<.16&&top<hm){P[k+1]=y=mx.y+r;R.cont[i]=1;continue;}                                     /* згори — лягає на коробку (сходинка, підвіконня, дах) */
      if(Q[k+1]<=mn.y-r+.03&&y-(mn.y-r)<hm){P[k+1]=y=mn.y-r;continue;}
      if(hm===p0)P[k]=x=mn.x-r;else if(hm===p1)P[k]=x=mx.x+r;else if(hm===q0)P[k+2]=z=mn.z-r;else P[k+2]=z=mx.z+r;RAG.stat.box++;}}}
function ragSub(R){
  const P=R.p,Q=R.q,h=R.h,gd=13*h*h;R.cont.fill(0);
  for(let i=0;i<48;i+=3){const x=P[i],y=P[i+1],z=P[i+2],vx=(x-Q[i])*.996,vy=(y-Q[i+1])*.996,vz=(z-Q[i+2])*.996;Q[i]=x;Q[i+1]=y;Q[i+2]=z;P[i]=x+vx;P[i+1]=y+vy-gd;P[i+2]=z+vz;}
  ragFrame(R);
  for(let it=0;it<8;it++){ragCons(R);if(it&1)ragLimits(R);ragGroundP(R);if(it===3)ragBoxes(R);}
  ragBoxes(R);ragGroundP(R);
  /* тертя й гасіння відскоку там, де точка торкається опори */
  for(let i=0;i<16;i++){if(!R.cont[i])continue;const k=i*3;Q[k]+=(P[k]-Q[k])*.5;Q[k+2]+=(P[k+2]-Q[k+2])*.5;if(P[k+1]-Q[k+1]<0)Q[k+1]=P[k+1];}
}
/* поза кісток із точок: корінь = рамка тулуба, кінцівки — найкоротшим поворотом до напрямку сегмента */
function ragApply(R){
  const b=R.b,m=b.m,T=SALT.G.THREE,P=R.p,W=RAG.w||(RAG.w={u:new T.Vector3(),r:new T.Vector3(),f:new T.Vector3(),mt:new T.Matrix4(),q:new T.Quaternion(),qi:new T.Quaternion(),q2:new T.Quaternion(),v:new T.Vector3(),dn:new T.Vector3(0,-1,0),up:new T.Vector3(0,1,0)});
  W.u.set(P[3]-P[0],P[4]-P[1],P[5]-P[2]).normalize();W.r.set(P[21]-P[12],P[22]-P[13],P[23]-P[14]);W.r.addScaledVector(W.u,-W.r.dot(W.u)).normalize();W.f.crossVectors(W.r,W.u);
  W.mt.makeBasis(W.r,W.u,W.f);W.q.setFromRotationMatrix(W.mt);const g=m.g;g.quaternion.copy(W.q);
  W.v.set(0,.98,0).applyQuaternion(W.q);g.position.set(P[0]-W.v.x,P[1]-W.v.y,P[2]-W.v.z);
  m.hips.position.set(0,.98,0);m.hips.quaternion.identity();m.spine.quaternion.identity();m.chest.quaternion.identity();W.qi.copy(W.q).invert();
  const dir=(a,c,qi)=>W.v.set(P[c*3]-P[a*3],P[c*3+1]-P[a*3+1],P[c*3+2]-P[a*3+2]).normalize().applyQuaternion(qi);
  m.neck.quaternion.setFromUnitVectors(W.up,dir(2,3,W.qi));m.head.quaternion.identity();
  const limb=(up,lo,a,k,c)=>{up.quaternion.setFromUnitVectors(W.dn,dir(a,k,W.qi));W.q2.copy(W.q).multiply(up.quaternion).invert();lo.quaternion.setFromUnitVectors(W.dn,dir(k,c,W.q2));};
  limb(m.armL.up,m.armL.lo,4,5,6);limb(m.armR.up,m.armR.lo,7,8,9);limb(m.legL.th,m.legL.sh,10,11,12);limb(m.legR.th,m.legR.sh,13,14,15);
  m.legL.ft.rotation.set(.35,0,0);m.legR.ft.rotation.set(.35,0,0);m.armL.hand.rotation.set(-.25,0,0);m.armR.hand.rotation.set(-.25,0,0);
  b.pos.set(P[0],R.gy[0],P[2]);
}
function ragStep(G,dt){
  const L=RAG.list;if(!L.length)return;
  for(let i=L.length-1;i>=0;i--){const R=L[i],b=R.b;
    if(!b.m||!b.m.g||!b.m.g.parent||b.gib||b.alive||LIFE.bots.indexOf(b)<0){ragDrop(R);L.splice(i,1);continue;}
    if(R.rifle&&!R.rifle.rest)try{ragRifleStep(R,dt);}catch(e){R.rifle.rest=true;}
    if(!R.act)continue;
    R.t+=dt;ragGround(R);ragGather(R);R.acc+=Math.min(dt,.05);let n=0;while(R.acc>=R.h&&n<5){R.acc-=R.h;ragSub(R);n++;}if(n>=5)R.acc=0;
    let mv=0;for(let k=0;k<48;k++){const d=Math.abs(R.p[k]-R.q[k]);if(d>mv)mv=d;}
    if(!(mv<5)){ragDrop(R);R.gone=true;L.splice(i,1);continue;}                                                          /* розлетілось (NaN) — назад до анімації */
    ragApply(R);
    if(mv<.0016)R.calm+=dt;else R.calm=0;if(R.calm>.45||R.t>7)ragFreeze(R);
  }
}
function ragDrop(R){R.gone=true;if(R.rifle&&R.rifle.o)try{SALT.G.scene.remove(R.rifle.o);}catch(e){}R.rifle=null;}
/* автомат випадає з рук: падає, крутиться, лягає на бік (вісь ствола моделі — +z) */
function ragRifle(R){
  const m=R.b.m,r=m.rifle;if(!r||!r.visible||!r.parent)return;const G=SALT.G,T=G.THREE;r.updateMatrixWorld(true);G.scene.attach(r);
  R.rifle={o:r,v:new T.Vector3((Math.random()-.5)*1.2,.6+Math.random()*.8,(Math.random()-.5)*1.2),w:new T.Vector3((Math.random()-.5)*7,(Math.random()-.5)*3,(Math.random()-.5)*7),rest:false,t:0};
}
function ragRifleStep(R,dt){
  const F=R.rifle,o=F.o,T=SALT.G.THREE;F.t+=dt;F.v.y-=9.8*dt;o.position.addScaledVector(F.v,dt);
  const w=F.w.length();if(w>1e-3){const ax=RAG._ax||(RAG._ax=new T.Vector3()),q=RAG._qq||(RAG._qq=new T.Quaternion());ax.copy(F.w).multiplyScalar(1/w);q.setFromAxisAngle(ax,w*dt);o.quaternion.premultiply(q);}
  let g=SALT.relief?saltY(o.position.x,o.position.z):saltH(o.position.x,o.position.z);
  for(const b of R.bx)if(o.position.x>b.min.x&&o.position.x<b.max.x&&o.position.z>b.min.z&&o.position.z<b.max.z&&b.max.y<=o.position.y+.3&&b.max.y>g)g=b.max.y;
  if(o.position.y<=g+.04||F.t>3){const f=RAG._rf||(RAG._rf=new T.Vector3());f.set(0,0,1).applyQuaternion(o.quaternion);const yaw=Math.atan2(f.x,f.z);
    o.position.y=g+.04;o.rotation.set(0,0,0);o.rotateY(yaw);o.rotateZ(Math.PI/2);F.rest=true;}
}
