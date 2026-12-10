/* ===== 1142: гелікоптери, бетонні блоки, іржаві рештки авто, дерев'яні хати — координатор (прапорці SALT_FEAT.helm, helc, jersey2, wreck2, hut2) =====
   Модулі нижче: військовий гелікоптер ЗСУ — патруль, пуски ракет повітря-повітря, висадка десанту (helm) · цивільний гелікоптер — патруль над містом,
   кружляння над місцем вибуху, уночі прожектор (helc) · бетонні блоки двох типів, зібрані кодом (jersey2) · іржава рештка легковика (wreck2) ·
   дерев'яні хати, зібрані кодом за зразком WoodHouse (hut2).
   Моделі гелікоптерів — зразки користувача, запечені tools/bake42.py у assets/h42_air.js (вантажиться у фоні, як ml2). Рештка авто — WR42D у цьому файлі.
   Усе лише додає: обгортки поверх наявних функцій (з вимкненим прапорцем пропускають виклик далі), будівники ділянок — через g2Add. Збій модуля → saltFeatFail(назва).
   Крок x42Step стоїть у saltLifeStep одразу після x41Step. */
const X42={init:false,t:0,data:null,want:false,err:false,geo:{},ray:false,stat:{load:0,ms:0}};
function x42On(k){return typeof SALT_FEAT==='undefined'||SALT_FEAT[k]!==false;}
function x42Run(k,f){if(!x42On(k))return;try{f();}catch(e){saltFeatFail(k,e);}}
function x42Foot(){return !SALT.droneOnly||!!SALT.mobFoot;}
function x42Busy(){return !!(SALT.fly&&SALT.fly.on)||(typeof DRV!=='undefined'&&!!DRV.on)||(typeof MG!=='undefined'&&!!MG.on);}
/* підписи цілей на прицілі, яких бракувало (ролі ворожих бійців «guard» і «raid» показувались як «undefined») — лише доповнення словника */
try{if(typeof WAR_LBL!=='undefined'){if(!WAR_LBL.guard)WAR_LBL.guard='вартовий';if(!WAR_LBL.raid)WAR_LBL.raid='штурмовик';}}catch(e){}
function x42Night(){return SALT.tod==='night'||SALT.tod==='evening'||SALT.wx==='storm';}
/* дані гелікоптерів: окремий файл, вантажиться у фоні на початку гри */
function h42AddData(D){X42.data=D;X42.stat.load=1;}
function x42Load(){if(X42.data||X42.want||typeof document==='undefined')return;X42.want=true;const s=document.createElement('script');s.src='assets/h42_air.js';s.async=true;s.onerror=()=>{X42.err=true;console.warn('h42: не вантажаться моделі гелікоптерів');};document.head.appendChild(s);}
function x42Init(G){
  if(X42.init)return;X42.init=true;
  if(x42On('helm')||x42On('helc'))x42Load();
  x42Run('helm',()=>helmInit(G));x42Run('helc',()=>helcInit(G));
  if(x42On('helm')||x42On('helc'))try{x42Hooks(G);}catch(e){console.warn('x42 hooks',e);}
}
function x42Step(G,dt){
  if(!X42.init)x42Init(G);if(!(dt>0))return;dt=Math.min(dt,.1);X42.t+=dt;if(G.game&&G.game.state&&G.game.state!=='playing')return;const t0=performance.now();
  if(X42.t>6)x42Warm(G,dt);x42Run('helm',()=>helmStep(G,dt));x42Run('helc',()=>helcStep(G,dt));
  const ms=performance.now()-t0;X42.stat.ms=X42.stat.ms*.95+ms*.05;if(ms>(X42.stat.pk||0))X42.stat.pk=ms;
}
/* ── запечена сітка: позиції Uint16, нормалі Int8, [UV Uint16], [колір Uint8], індекси, групи матеріалів ── */
function x42Bin(s,C){const b=atob(s),n=b.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=b.charCodeAt(i);return new C(u.buffer);}
function x42Geo(T,D){
  const n=D.n,q=x42Bin(D.p,Uint16Array),nq=x42Bin(D.nm,Int8Array),ix=x42Bin(D.ix,D.i32?Uint32Array:Uint16Array),P=new Float32Array(n*3),N=new Float32Array(n*3);
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){P[i*3+k]=D.lo[k]+q[i*3+k]/65535*(D.hi[k]-D.lo[k]);N[i*3+k]=nq[i*3+k]/127;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));
  if(D.uv){const u=x42Bin(D.uv,Uint16Array),U=new Float32Array(n*2);for(let i=0;i<n;i++){U[i*2]=D.ulo[0]+u[i*2]/65535*(D.uhi[0]-D.ulo[0]);U[i*2+1]=D.ulo[1]+u[i*2+1]/65535*(D.uhi[1]-D.ulo[1]);}g.setAttribute('uv',new T.BufferAttribute(U,2));}
  if(D.c){const c=x42Bin(D.c,Uint8Array),C=new Float32Array(n*3);for(let i=0;i<n*3;i++)C[i]=c[i]/255;g.setAttribute('color',new T.BufferAttribute(C,3));}
  g.setIndex(new T.BufferAttribute(ix,1));if(D.g)for(const r of D.g)g.addGroup(r[0],r[1],r[2]);g.computeBoundingSphere();return g;
}
function x42Tex(T,c,rep){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);try{t.colorSpace=T.SRGBColorSpace;}catch(e){}try{t.anisotropy=4;}catch(e){}return t;}
/* зерно (шум) поверх полотна: одним putImageData замість тисяч дрібних прямокутників — швидко */
function x42Grain(x,S,a,seed){const c=document.createElement('canvas');c.width=c.height=S;const q=c.getContext('2d'),im=q.createImageData(S,S),d=im.data,r=x42Rnd(seed||7);
  for(let i=0;i<d.length;i+=4){const v=r()<.55?0:255,k=r();d[i]=d[i+1]=d[i+2]=v;d[i+3]=k<.5?0:(k*a*255)|0;}q.putImageData(im,0,0);x.drawImage(c,0,0);}
function x42Rnd(seed){let q=(seed|0)%2147483646;if(q<=0)q+=2147483646;return ()=>{q=(q*16807)%2147483647;return q/2147483647;};}

/* ═══ ГЕЛІКОПТЕР: модель, політ, звук, падіння (спільне для helm і helc) ═══ */
/* модель: корпус + несучий гвинт (крутиться навколо осі y у маточині) + хвостовий (навколо осі x) + напівпрозорі диски від лопатей */
function x42HeliModel(G,kind,mats){
  const D=X42.data&&X42.data[kind];if(!D)return null;const T=G.THREE;
  const R=x42Prep(T,kind);
  const g=new T.Group();g.rotation.order='YXZ';g.userData.noMerge=true;
  const body=new T.Mesh(R.body,mats);body.castShadow=true;body.receiveShadow=true;g.add(body);
  const rot=new T.Group();rot.position.fromArray(D.hub);const rm=new T.Mesh(R.rotor,mats);rm.position.set(-D.hub[0],-D.hub[1],-D.hub[2]);rm.castShadow=true;rot.add(rm);g.add(rot);
  const tr=new T.Group();tr.position.fromArray(D.thub);const tm=new T.Mesh(R.tail,mats);tm.position.set(-D.thub[0],-D.thub[1],-D.thub[2]);tr.add(tm);g.add(tr);
  const rr=Math.max(Math.abs(D.rotor.lo[0]),Math.abs(D.rotor.hi[0]),Math.abs(D.rotor.lo[2]),Math.abs(D.rotor.hi[2]));
  const disc=new T.Mesh(R.disc,R.mDisc);disc.scale.setScalar(rr);disc.position.set(D.hub[0],D.hub[1]+.02,D.hub[2]);disc.renderOrder=2;g.add(disc);
  const trr=Math.max(D.tail.hi[1]-D.tail.lo[1],D.tail.hi[2]-D.tail.lo[2])/2;const td=new T.Mesh(R.tdisc,R.mDisc);td.scale.setScalar(trr);td.position.set(D.thub[0]+.03,D.thub[1],D.thub[2]);g.add(td);
  G.scene.add(g);return {g:g,rot:rot,tr:tr,disc:disc,td:td,D:D,kind:kind,rr:rr};
}
/* розмита лопатями площина: м'яке кільце (у центрі прозоро, до кінців лопатей густіше, край розмитий) */
function x42DiscMat(T){if(X42.mDisc)return X42.mDisc;const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.2,'rgba(255,255,255,.04)');g.addColorStop(.78,'rgba(255,255,255,.26)');g.addColorStop(.93,'rgba(255,255,255,.34)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);
  const t=new T.CanvasTexture(c);return X42.mDisc=new T.MeshBasicMaterial({map:t,color:0x1b1d1e,transparent:true,opacity:.55,side:T.DoubleSide,depthWrite:false});}
function x42Prep(T,kind){const D=X42.data&&X42.data[kind];if(!D)return null;return X42.geo[kind]||(X42.geo[kind]={body:x42Geo(T,D.body),rotor:x42Geo(T,D.rotor),tail:x42Geo(T,D.tail),
  disc:new T.CircleGeometry(1,40).rotateX(-Math.PI/2),tdisc:new T.CircleGeometry(1,20).rotateY(Math.PI/2),mDisc:x42DiscMat(T)});}
/* поки гелікоптерів ще немає — у тиші розпаковуємо сітки й малюємо текстури, по одному кроку раз на півсекунди (без ривка в момент вильоту) */
function x42Warm(G,dt){
  if(!X42.data||X42.warmDone||(X42.wT=(X42.wT||0)-dt)>0)return;X42.wT=.5;const T=G.THREE,Q=X42.wq||(X42.wq=[()=>x42On('helm')&&helmMats(T),()=>x42On('helm')&&x42Prep(T,'bh'),()=>x42On('helm')&&helmKit(T),()=>x42On('helc')&&x42Prep(T,'bell'),()=>x42On('helc')&&helcMats(T),()=>x42On('helm')&&x42RotorBuf('bh'),()=>x42On('helc')&&x42RotorBuf('bell')].concat(X42.wx||[]));   // X42.wx — прогрів із модулів 1143 (ворожий борт, спалахи, звук літака)
  const f=Q.shift();if(f){const t0=performance.now();try{f();}catch(e){console.warn('x42 warm',e);}(X42.stat.warm||(X42.stat.warm=[])).push(+(performance.now()-t0).toFixed(1));}if(!Q.length)X42.warmDone=true;}
/* стан польоту: позиція, швидкість, курс; тангаж і крен — із прискорення (ніс униз на розгоні, крен у віражі) */
function x42HeliNew(G,kind,mats,pos,yaw,o){
  const M=x42HeliModel(G,kind,mats);if(!M)return null;const T=G.THREE;o=o||{};
  const h=Object.assign({M:M,kind:kind,pos:M.g.position,vel:new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)).multiplyScalar(o.spd||40),yaw:yaw,pitch:0,bank:0,face:yaw,
    st:'in',t:0,hp:o.hp||900,hp0:o.hp||900,dead:false,spin:0,vd:new T.Vector3(),acc:new T.Vector3(),pv:new T.Vector3(),snd:null,ph:Math.random()*6.283,wT:0,boxes:o.boxes||[]},o.extra||{});
  h.pos.copy(pos);M.g.rotation.set(0,yaw,0);return h;
}
/* керування: h.vd — бажана швидкість; amax — горизонтальне прискорення; кут курсу йде за швидкістю, а на зависанні — за h.face */
function x42HeliFly(h,dt,amax,av){
  const v=h.vel,d=h.vd,A=h.acc;A.set(d.x-v.x,0,d.z-v.z);const l=Math.hypot(A.x,A.z),k=l>amax*dt?amax*dt/l:1;A.x*=k;A.z*=k;
  let ay=d.y-v.y;const ym=(av||3)*dt;ay=Math.max(-ym,Math.min(ym,ay));
  h.pv.copy(v);v.x+=A.x;v.z+=A.z;v.y+=ay;h.pos.addScaledVector(v,dt);
  const hs=Math.hypot(v.x,v.z),want=hs>9?Math.atan2(v.x,v.z):h.face;let dy=((want-h.yaw+9.4248)%6.2832)-3.1416;const yr=Math.max(-.55*dt,Math.min(.55*dt,dy*Math.min(1,dt*1.6)));h.yaw+=yr;
  const fx=Math.sin(h.yaw),fz=Math.cos(h.yaw),vf=v.x*fx+v.z*fz,af=(A.x*fx+A.z*fz)/dt,al=(A.x*fz-A.z*fx)/dt;
  const pT=Math.max(-.32,Math.min(.22,-(vf/70)*.13-af/9.8*.55)),bT=Math.max(-.5,Math.min(.5,-(yr/dt)*vf/9.8*.9+al/9.8*.4));
  h.pitch+=(pT-h.pitch)*Math.min(1,dt*1.8);h.bank+=(bT-h.bank)*Math.min(1,dt*2);
  h.M.g.rotation.set(-h.pitch,h.yaw,h.bank);
}
/* висота польоту: земля під бортом і попереду, вищі будинки поруч — плюс запас agl */
function x42Floor(x,z,vx,vz){let g=saltH(x,z);try{const s=Math.hypot(vx,vz);if(s>3){const lx=x+vx/s*120,lz=z+vz/s*120;g=Math.max(g,saltH(lx,lz));}}catch(e){}
  try{if(typeof saltBIdx==='function'&&typeof buildings!=='undefined'){const I=saltBIdx(),wx=x+SALT.ox,wz=z+SALT.oz,i0=Math.floor((wx-60)/40),i1=Math.floor((wx+60)/40),j0=Math.floor((wz-60)/40),j1=Math.floor((wz+60)/40);
      for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const l=I.m.get((i+50000)*131072+(j+50000));if(!l)continue;for(const b of l){const ht=+(b.height||b.h||0);if(ht>0)g=Math.max(g,saltH(b.cx-SALT.ox,b.cz-SALT.oz)+ht);}}}}catch(e){}
  return g;}
/* те саме з кешем на борт (перераховується раз на 0,4 с — будинків у місті багато) */
function x42FloorC(h,dt){if((h.flT=(h.flT||0)-dt)<=0||h.fl==null){h.flT=.4;h.fl=x42Floor(h.pos.x,h.pos.z,h.vel.x,h.vel.z);}return h.fl;}
/* гвинти: несучий і хвостовий крутяться; диски видно лише на швидкому оберті */
function x42HeliSpin(h,dt,w){const M=h.M;h.spin+=(w-h.spin)*Math.min(1,dt*.8);M.rot.rotation.y+=h.spin*dt;M.tr.rotation.x+=h.spin*dt*4.2;const k=Math.min(1,h.spin/12);M.disc.visible=k>.4;M.td.visible=k>.4;}
/* звук: петля, синтезована кодом (ляскіт лопатей із частотою проходу лопаті, гул, свист турбіни); панорама й Доплер */
function x42RotorBuf(kind){
  if(typeof x41Buf!=='function')return null;const bh=kind==='bh';
  return x41Buf('h42rot_'+kind,2,(a,sr,n)=>{
    const bp=bh?17:13,tp=bh?76:58,fS=x41BP(bh?380:560,1.2,sr),fT=x41BP(bh?900:1300,2,sr);let lo=0,lo2=0;
    for(let i=0;i<n;i++){const t=i/sr,ph=(t*bp)%1,k=Math.floor(t*bp)%(bh?4:2),amp=1-.14*k/(bh?3:1),env=Math.exp(-ph*(bh?20:24))*(1-Math.exp(-ph*500)),nz=Math.random()*2-1;
      const slap=x41BPs(fS,nz)*env*amp*3.2,thump=Math.sin(2*Math.PI*(bh?58:72)*ph/bp)*Math.exp(-ph*(bh?9:11))*amp*.85;
      lo+=(nz-lo)*.02;lo2+=(lo-lo2)*.05;const rum=lo2*2.6;
      const tph=(t*tp)%1,buzz=x41BPs(fT,nz)*Math.exp(-tph*9)*.22;
      const wh=(Math.sin(2*Math.PI*(bh?3150:3980)*t)*.5+Math.sin(2*Math.PI*(bh?6300:7960)*t)*.25)*(bh?.018:.04);
      a[i]=slap+thump+rum+buzz+wh;}});
}
function x42SndOn(h,gain,ref){if(h.snd||window.__SALT_PAUSE||typeof x41Play!=='function')return;const b=x42RotorBuf(h.kind);if(!b)return;const q=x41Play(b,{loop:true,gain:0,pos:h.pos,ref:ref||60,roll:1});if(!q)return;
  h.snd={q:q,g0:gain,k:.96+Math.random()*.08};}
function x42SndOff(h){const s=h.snd;if(!s)return;h.snd=null;try{const c=s.q.g.context;s.q.g.gain.setTargetAtTime(0,c.currentTime,.15);setTimeout(()=>{try{s.q.src.stop();}catch(e){}},800);}catch(e){}}
function x42Snd(h,G){
  const s=h.snd;if(!s){x42SndOn(h,h.kind==='bh'?1.5:1.15,h.kind==='bh'?75:55);return;}
  try{const q=s.q,c=q.g.context,cam=G.camera.position,p=h.pos,dx=p.x-cam.x,dy=p.y-cam.y,dz=p.z-cam.z,d=Math.hypot(dx,dy,dz)||1,vr=(h.vel.x*dx+h.vel.y*dy+h.vel.z*dz)/d,P=q.out;
    if(P&&P.positionX){P.positionX.setTargetAtTime(p.x,c.currentTime,.05);P.positionY.setTargetAtTime(p.y,c.currentTime,.05);P.positionZ.setTargetAtTime(p.z,c.currentTime,.05);}else if(P&&P.setPosition)P.setPosition(p.x,p.y,p.z);
    const dop=Math.max(.8,Math.min(1.25,343/(343+vr))),load=1+Math.min(.08,Math.abs(h.pitch)*.25);
    q.src.playbackRate.setTargetAtTime(s.k*dop*load*Math.min(1,.35+h.spin/16),c.currentTime,.12);
    q.g.gain.setTargetAtTime(window.__SALT_PAUSE?0:s.g0*Math.min(1,h.spin/10),c.currentTime,.25);}catch(e){}
}
/* підбитий борт: димить, крутиться, падає; на землі — вибух і вогнище */
function x42HeliFall(G,h,dt){
  h.vel.y-=7.5*dt;h.vel.x*=1-dt*.2;h.vel.z*=1-dt*.2;h.pos.addScaledVector(h.vel,dt);h.yaw+=dt*(2.2+h.spin*.05);h.bank+=dt*.25;h.M.g.rotation.set(-h.pitch,h.yaw,h.bank);h.spin*=1-dt*.15;
  h.M.rot.rotation.y+=h.spin*dt;h.M.tr.rotation.x+=h.spin*dt*2;
  if((h.smT=(h.smT||0)-dt)<=0){h.smT=.07;try{G.fx.smoke(h.pos.clone().setY(h.pos.y+2),{size:3,life:3.2,rise:.5,count:1,color:0x1e1b18,alpha:.65});if(Math.random()<.3)G.fx.sparks(h.pos.clone().setY(h.pos.y+1.5),new G.THREE.Vector3(0,1,0),6);}catch(e){}}
  const gy=saltH(h.pos.x,h.pos.z);if(h.pos.y>gy+.3)return false;
  h.pos.y=gy;h.dead=true;const p=h.pos.clone();
  try{if(typeof warMslBoom==='function')warMslBoom({kind:'cruise',pos:p.clone(),own:false},false);else{G.fx.explosion(p,4);saltBlast(p,10,200);}}catch(e){}
  try{const MS=SALT.res.misc;if(MS&&MS.burn)h.M.g.traverse(o=>{if(o.isMesh)o.material=MS.burn;});h.M.disc.visible=h.M.td.visible=false;h.M.g.rotation.set(0,h.yaw,.18);h.M.g.position.y=gy-.25;}catch(e){}
  (SALT.smokeAt||(SALT.smokeAt=[])).push({x:p.x,y:p.y+1,z:p.z,ck:null,sz:3,life:6,rise:3,t0:typeof WAR!=='undefined'?WAR.t:0});h.wreckT=70;x42SndOff(h);return true;
}
function x42HeliDrop(G,h){x42SndOff(h);try{G.scene.remove(h.M.g);}catch(e){}if(h.cols)x42Cols(G,h,false);h.gone=true;}
/* колайдери борту, що стоїть на землі: ланцюжок коробок уздовж фюзеляжу (поворот довільний) */
function x42Cols(G,h,on){
  const ph=G.physics;if(!on){if(h.cols)for(const b of h.cols)try{ph.removeBox(b);}catch(e){}h.cols=null;return;}if(h.cols)return;h.cols=[];
  const fx=Math.sin(h.yaw),fz=Math.cos(h.yaw),p=h.pos,L=h.colsDef||[];
  for(const c of L){const x=p.x+fx*c[0],z=p.z+fz*c[0],r=c[1];try{h.cols.push(ph.addBox([x-r,p.y+c[2],z-r],[x+r,p.y+c[3],z+r],{surface:'metal'}));}catch(e){}}
}
/* куля по борту: промінь переводимо в систему борту й перевіряємо його коробки */
function x42Helis(){const L=[];try{if(typeof HELM!=='undefined')for(const h of HELM.list)if(!h.dead&&!h.gone)L.push(h);if(typeof HELC!=='undefined')for(const h of HELC.list)if(!h.dead&&!h.gone)L.push(h);
    if(typeof HELE!=='undefined')for(const h of HELE.list)if(!h.dead&&!h.gone)L.push(h);}catch(e){}return L;}
/* 1143: відстань від точки до корпусу борту (до найближчої з його коробок, у системі борту) — вибух ракети в хвіст рахується як влучання, а не «за 9 м від центру» */
function x42BoxDist(h,pt){const T=SALT.G.THREE,M=X42._mi||(X42._mi=new T.Matrix4()),v=X42._bv||(X42._bv=new T.Vector3());h.M.g.updateMatrixWorld(true);M.copy(h.M.g.matrixWorld).invert();v.copy(pt).applyMatrix4(M);let m=1e9;
  for(const b of h.boxes){const dx=Math.max(b[0]-v.x,0,v.x-b[3]),dy=Math.max(b[1]-v.y,0,v.y-b[4]),dz=Math.max(b[2]-v.z,0,v.z-b[5]),d=Math.hypot(dx,dy,dz);if(d<m)m=d;}return m;}
function x42Hooks(G){
  if(X42.ray)return;X42.ray=true;const T=G.THREE,Mi=new T.Matrix4(),o2=new T.Vector3(),d2=new T.Vector3();
  const box=(o,d,b,lim)=>{let t0=0,t1=lim;for(let k=0;k<3;k++){const ok=k===0?'x':k===1?'y':'z',iv=1/(d[ok]||1e-9);let a=(b[k]-o[ok])*iv,c=(b[k+3]-o[ok])*iv;if(a>c){const q=a;a=c;c=q;}t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1)return -1;}return t0;};
  const er=G.enemies.raycast.bind(G.enemies);
  G.enemies.raycast=(o,d,max)=>{let hit=er(o,d,max);const L=x42Helis();if(!L.length)return hit;let lim=hit?hit.dist:(max||300);
    for(const h of L){if(!h.boxes.length)continue;const p=h.pos,dx=p.x-o.x,dy=p.y-o.y,dz=p.z-o.z,tc=dx*d.x+dy*d.y+dz*d.z;if(tc<-14||tc>lim+14)continue;const qx=dx-d.x*tc,qy=dy-d.y*tc,qz=dz-d.z*tc;if(qx*qx+qy*qy+qz*qz>196)continue;
      h.M.g.updateMatrixWorld(true);Mi.copy(h.M.g.matrixWorld).invert();o2.copy(o).applyMatrix4(Mi);d2.copy(d).transformDirection(Mi);
      for(const b of h.boxes){const t=box(o2,d2,b,lim);if(t>0&&t<lim){lim=t;hit={enemy:h.px||(h.px=x42Proxy(h)),point:new T.Vector3(o.x+d.x*t,o.y+d.y*t,o.z+d.z*t),dist:t,part:'body',normal:d.clone().negate()};}}}
    return hit;};
  if(typeof saltBlast==='function'){const ob=saltBlast;saltBlast=function(at,rad,dmg){const r=ob.apply(this,arguments);try{for(const h of x42Helis()){if(h.pos.distanceTo(at)>(rad||5)+14)continue;const dd=x42BoxDist(h,at);if(dd<(rad||5)+1)x42Hit(h,(dmg||60)*(1-dd/((rad||5)+1)),at);}}catch(e){}return r;};}
}
function x42Proxy(h){const p={alive:true,pos:h.pos,type:'vehicle',damage(a,pt){x42Hit(h,a,pt,'player');if(h.st==='down'||h.dead){p.alive=false;return true;}return false;}};return p;}
function x42Hit(h,a,pt,src){
  if(h.dead||h.st==='down'||!(a>0))return;h.hp-=a;h.hitT=X42.t;
  if(h.onHit)try{h.onHit(a,pt,src);}catch(e){}
  if(h.hp<=0){h.st='down';h.smT=0;if(h.cols)x42Cols(SALT.G,h,false);try{SALT.G.fx.explosion(h.pos.clone().setY(h.pos.y+2),2.4);}catch(e){}if(h.onDown)try{h.onDown();}catch(e){}}
}
