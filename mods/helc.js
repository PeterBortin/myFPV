/* ===== 1142: цивільний гелікоптер (прапорець SALT_FEAT.helc) =====
   Модель — зразок користувача (Bell 206), запечений у assets/h42_air.js: біло-синє фарбування, скло, решітки турбіни, щогла; написів немає.
   Патруль: раз на кілька хвилин прилітає здалеку й кружляє над містом довкола гравця на 180–260 м (вище будинків), за кілька хвилин іде.
   Вибух неподалік (крилата ракета, шахед, КАБ, вибух техніки) — за кілька секунд розвертається й кружляє над місцем удару ~45 с, як поліцейський
   чи рятувальний борт. Шахед або ракета поруч — набирає висоту. Аеронавігаційні вогні: червоний ліворуч, зелений праворуч, білий на хвості,
   проблисковий маяк. Уночі (вечір, ніч, гроза) — прожектор: справжнє світло рушія на землі й видимий конус променя; у патрулі промінь водить
   по землі попереду, над місцем удару — тримає на ньому. Звук — синтезований кодом. Кулі й вибухи б'ють по борту; підбитий падає. */
const HELC={list:[],spawnT:35+Math.random()*30,boom:[],spot:null,mats:null,glow:null,sayT:-99,stat:{spawn:0,watch:0,light:0,down:0,climb:0}};
const HELC_BOX=[[-.74,.25,-1.65,.74,2.08,2.9],[-.32,.95,-6,.32,1.85,-1.6],[-.16,.4,-6.55,.16,2.6,-5.55],[-1.02,1.2,-4.8,1.02,1.58,-4.15]];
function helcMats(T){
  if(HELC.mats)return HELC.mats;const S=(o)=>new T.MeshStandardMaterial(o);
  return HELC.mats=[S({color:0xe6e9ec,roughness:.34,metalness:.22}),S({color:0x2a5ea6,roughness:.36,metalness:.24}),S({color:0x0f1922,roughness:.07,metalness:.82}),
    S({color:0x2a2c2e,roughness:.5,metalness:.5}),S({color:0x8a1410,emissive:0xff2a12,emissiveIntensity:1.6,roughness:.4}),S({color:0x8e959b,roughness:.38,metalness:.5}),S({color:0x2e3134,roughness:.4,metalness:.6})];
}
function helcGlow(T){if(HELC.glow)return HELC.glow;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.22,'rgba(255,255,255,.7)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);try{t.colorSpace=T.SRGBColorSpace;}catch(e){}return HELC.glow=t;}
function helcLights(T,h){
  const tx=helcGlow(T),mk=(c,x,y,z)=>{const s=new T.Sprite(new T.SpriteMaterial({map:tx,color:c,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));s.position.set(x,y,z);s.scale.setScalar(.5);h.M.g.add(s);return s;};
  h.nav=[mk(0xff3020,.74,1.1,.3),mk(0x30ff60,-.74,1.1,.3),mk(0xffffff,0,1.2,-6.5)];h.beacon=mk(0xff2010,0,2.3,-.6);
}
function helcMake(G,pos,yaw){
  const T=G.THREE,h=x42HeliNew(G,'bell',helcMats(T),pos,yaw,{hp:260,spd:55,boxes:HELC_BOX});if(!h)return null;h.side='civ';
  h.life=190+Math.random()*110;h.agl=200+Math.random()*50;h.R=420+Math.random()*220;h.dir=Math.random()<.5?1:-1;h.spin=24;const ref=helmRef(G);h.cx=ref.x+(Math.random()-.5)*300;h.cz=ref.z+(Math.random()-.5)*300;h.wDelay=0;h.seen=new Set();
  helcLights(T,h);
  h.onHit=(a,pt,src)=>{if(src==='player'&&X42.t-HELC.sayT>7){HELC.sayT=X42.t;try{warRadio('Це цивільний гелікоптер — не стріляй!',2.4);}catch(e){}}};
  h.onDown=()=>{HELC.stat.down++;try{warRadio('Цивільний гелікоптер падає!',3);}catch(e){}};
  HELC.list.push(h);HELC.stat.spawn++;return h;
}
function helcInit(G){
  try{G.events.on('explosion',e=>{if(!e||!e.pos||SALT_FEAT.helc===false)return;const s=+e.size||1;if(s<2.2)return;HELC.boom.push({x:e.pos.x,y:e.pos.y,z:e.pos.z,t:X42.t,s:s});if(HELC.boom.length>8)HELC.boom.shift();});}catch(e){}
}
function helcStep(G,dt){
  if(!X42.data){if(X42.err)throw new Error('немає даних гелікоптерів');return;}
  const ref=helmRef(G);
  if(!HELC.list.length&&(HELC.spawnT-=dt)<=0){HELC.spawnT=(130+Math.random()*120)*(SALT.lite?1.6:1);const a=Math.random()*6.283,d=1400+Math.random()*200,x=ref.x+Math.cos(a)*d,z=ref.z+Math.sin(a)*d,y=Math.max(saltH(x,z),saltH(ref.x,ref.z))+220;
    helcMake(G,new G.THREE.Vector3(x,y,z),Math.atan2(ref.x-x,ref.z-z));}
  for(let i=HELC.list.length-1;i>=0;i--){const h=HELC.list[i];
    if(h.gone){HELC.list.splice(i,1);continue;}
    if(h.dead){if((h.wreckT-=dt)<=0)x42HeliDrop(G,h);continue;}
    if(h.st==='down'){x42HeliFall(G,h,dt);x42Snd(h,G);helcBeam(G,h,dt,null);continue;}
    helcUpdate(G,h,dt,ref);if(!h.gone){x42HeliSpin(h,dt,24);x42Snd(h,G);helcNav(h);}}
  if(HELC.spot&&!HELC.list.some(h=>!h.gone&&!h.dead))helcBeam(G,null,dt,null);
}
function helcNav(h){const n=x42Night(),k=n?1.6:.55,t=X42.t+h.ph;for(const s of h.nav)s.scale.setScalar(k);const on=(t%1.1)<.13;h.beacon.visible=on;h.beacon.scale.setScalar(on?k*1.6:.01);}
function helcUpdate(G,h,dt,ref){
  h.t+=dt;const p=h.pos,vd=h.vd;let agl=h.agl,spd=38,aim=null;
  if(h.t>h.life&&h.st!=='out'){h.st='out';h.ox=p.x-ref.x;h.oz=p.z-ref.z;const l=Math.hypot(h.ox,h.oz)||1;h.ox/=l;h.oz/=l;}
  /* свіжий вибух поруч — летимо дивитись */
  if(h.st!=='out'&&h.st!=='watch'){for(const b of HELC.boom){if(h.seen.has(b)||X42.t-b.t>30)continue;h.seen.add(b);if(Math.hypot(b.x-p.x,b.z-p.z)<1700&&Math.hypot(b.x-ref.x,b.z-ref.z)<1200){h.watch={x:b.x,y:saltH(b.x,b.z),z:b.z,t:0};h.wDelay=3+Math.random()*3;break;}}
    if(h.watch&&(h.wDelay-=dt)<=0){h.st='watch';h.wcx=h.watch.x;h.wcz=h.watch.z;HELC.stat.watch++;}}
  if(h.st==='out'){vd.set(h.ox*58,0,h.oz*58);agl=260;if(Math.hypot(p.x-ref.x,p.z-ref.z)>2700){x42HeliDrop(G,h);return;}}
  else if(h.st==='watch'){const W=h.watch;W.t+=dt;const dx=p.x-W.x,dz=p.z-W.z,d=Math.hypot(dx,dz)||1,R=190,tx=-dz/d*h.dir,tz=dx/d*h.dir,k=Math.max(-1,Math.min(1,(R-d)/90));spd=d>R*2.2?50:30;
    if(d>R*2.2)vd.set(-dx/d*spd,0,-dz/d*spd);else vd.set((tx+dx/d*k)*spd,0,(tz+dz/d*k)*spd);agl=Math.max(150,h.agl-50);aim={x:W.x,y:W.y,z:W.z};
    if(W.t>45){h.st='patrol';h.watch=null;h.cx=W.x;h.cz=W.z;}}
  else{h.cx+=(ref.x-h.cx)*dt*.02;h.cz+=(ref.z-h.cz)*dt*.02;const dx=p.x-h.cx,dz=p.z-h.cz,d=Math.hypot(dx,dz)||1;if(h.st==='in'&&d<h.R*1.3)h.st='patrol';
    if(h.st==='in'){spd=55;vd.set(-dx/d*spd,0,-dz/d*spd);}else{const tx=-dz/d*h.dir,tz=dx/d*h.dir,k=Math.max(-1,Math.min(1,(h.R-d)/140));vd.set((tx+dx/d*k)*spd,0,(tz+dz/d*k)*spd);}}
  /* загроза в повітрі — вище */
  let thr=false;try{if(typeof SH!=='undefined')for(const s of SH.list)if(!s.dead&&s.pos.distanceTo(p)<320){thr=true;break;}if(!thr&&typeof WAR!=='undefined')for(const m of WAR.msl)if(!m.dead&&m.pos.distanceTo(p)<420){thr=true;break;}}catch(e){}
  if(thr){agl+=70;if(!h.thr){h.thr=true;HELC.stat.climb++;}}else h.thr=false;
  try{if(typeof HELM!=='undefined')for(const m of HELM.list)if(!m.dead&&!m.gone&&Math.hypot(m.pos.x-p.x,m.pos.z-p.z)<160&&Math.abs(m.pos.y-p.y)<55){agl=Math.max(agl,m.pos.y-(h.fl!=null?h.fl:saltH(p.x,p.z))+70);break;}}catch(e){}   // розходимося з військовим бортом по висоті
  const fl=x42FloorC(h,dt);vd.y=Math.max(-5,Math.min(7,(fl+agl-p.y)*.3));
  x42HeliFly(h,dt,4.5,2.6);
  helcBeam(G,h,dt,aim);
}
/* прожектор: одне світло рушія на всю гру (додається один раз — без перекомпіляції матеріалів щоразу) + конус-промінь */
function helcBeam(G,h,dt,aim){
  const T=G.THREE,night=x42Night();
  if(!h||!night||h.st==='down'||h.dead){if(HELC.spot){HELC.spot.L.intensity=0;HELC.spot.cone.visible=false;}return;}
  if(!HELC.spot){const L=new T.SpotLight(0xfff1dc,0,900,.11,.55,2),tg=new T.Object3D();L.target=tg;L.castShadow=false;G.scene.add(L);G.scene.add(tg);
    const c=document.createElement('canvas');c.width=4;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.35,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,4,128);
    const geo=new T.CylinderGeometry(.04,1,1,18,1,true).translate(0,-.5,0).rotateX(-Math.PI/2),m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),color:0xfff0d4,transparent:true,opacity:.2,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
    const cone=new T.Mesh(geo,m);cone.userData.noMerge=true;cone.frustumCulled=false;cone.renderOrder=3;G.scene.add(cone);HELC.spot={L:L,tg:tg,cone:cone,sw:0,aim:new T.Vector3(),src:new T.Vector3()};HELC.stat.light++;}
  const S=HELC.spot,p=h.pos;h.M.g.updateMatrixWorld(true);S.src.set(0,.35,2.3).applyMatrix4(h.M.g.matrixWorld);
  let ax,ay,az;if(aim){ax=aim.x;ay=aim.y;az=aim.z;}
  else{S.sw+=dt;const fx=Math.sin(h.yaw),fz=Math.cos(h.yaw),dd=(p.y-saltH(p.x,p.z))*.9,sx=Math.sin(S.sw*.35)*dd*.6;ax=p.x+fx*dd-fz*sx;az=p.z+fz*dd+fx*sx;ay=saltH(ax,az);}
  S.aim.x+=(ax-S.aim.x)*Math.min(1,dt*2);S.aim.y+=(ay-S.aim.y)*Math.min(1,dt*2);S.aim.z+=(az-S.aim.z)*Math.min(1,dt*2);if(!S.inited){S.aim.set(ax,ay,az);S.inited=true;}
  S.L.position.copy(S.src);S.tg.position.copy(S.aim);S.L.intensity=3.4e5;
  const L=S.src.distanceTo(S.aim),r=L*Math.tan(.11)*1.15;S.cone.visible=true;S.cone.position.copy(S.src);S.cone.scale.set(r,r,L);S.cone.lookAt(S.aim);
}
