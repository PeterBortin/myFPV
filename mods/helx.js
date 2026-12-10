/* ===== 1143: гелікоптери — уся зброя гравця, вогонь із землі, теплові пастки, ракети «повітря-земля» (прапорець SALT_FEAT.helx) =====
   1. Зброя гравця. Кулі й кулемет техніки влучали й раніше; тепер вибух рахується від корпусу борту (РПГ чи підствольник у хвіст — це влучання,
      а не «9 м від центру»), таран FPV чи крила збиває борт, міцність менша: військовий 520 (було 1500), цивільний 260 (було 700).
   2. Вогонь із землі. По нашому борту стріляє ворог, якому його видно: піхота (до 330 м), кулемети на техніці (до 650 м), зенітна самохідка
      (до 1400 м, зелені траси й розриви поруч). По ворожому борту так само б'ють наші бійці й кулемет нашої машини. Влучання — за ймовірністю
      від відстані; борт під вогнем змінює район і набирає висоту, підбитий (менше 35 %) димить і йде з бою, під час заходу на посадку — відмовляється сідати.
   3. ПЗРК. Раз на 45–85 с відділення, що бачить чужий борт, пускає ракету з плеча. Борт відстрілює теплові пастки (яскраві вогні з димом) і
      різко міняє курс; пастки відводять ракету у ~60 % пусків. Влучання не збиває одразу, але борт після нього виходить із бою.
   4. Ракети «повітря-земля» нашого гелікоптера: 4 керовані й 2 залпи по 6 некерованих за виліт.
      · сам: ворожа техніка, колони, пускові, кулеметні гнізда, катери — у зоні патруля й не далі ~1,1 км від гравця;
      · за захватом гравця: ціль у захваті (техніка, пускова чи піхота) іде першою, борт підтверджує по радіо;
      · керована — по техніці (пряме влучання), некеровані — по піхоті й гніздах (залп із розкидом). Не стріляє, якщо за 28 м від цілі є свої.
   Лише додає: обгортка saltFlyTouch, виклики з helmUpdate (helxAG) і крок у x43Step. Вимкнути: ?off=helx. */
const HELX={fl:[],fq:[],rk:[],q:[],gT:0,mT:{own:38,enemy:44},shT:new WeakMap(),claim:new WeakMap(),sayT:-99,tex:null,
  stat:{ram:0,gfire:0,ghit:0,aa:0,flare:0,manpad:0,decoy:0,agm:0,nar:0,agHit:0,lock:0,auto:0,evade:0,retreat:0,abort:0}};
const HELX_SOFT={inf:1,sniper:1,opr:1,gunner:1,roof:1,guard:1,raid:1,dshk:1,boat:1,hound:1,nrk:1};
const HELX_AIR={msl:1,shahed:1,drone:1,heli:1,jet:1};
function helxSay(t,s,force){if(!force&&X43.t-HELX.sayT<9)return;HELX.sayT=X43.t;try{warRadio(t,s||3);}catch(e){}}
function helxGlow(T){if(HELX.tex)return HELX.tex;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,244,214,.9)');g.addColorStop(.5,'rgba(255,190,110,.35)');g.addColorStop(1,'rgba(255,150,60,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  const t=new T.CanvasTexture(c);try{t.colorSpace=T.SRGBColorSpace;}catch(e){}return HELX.tex=t;}
function helxAlive(ref){if(!ref)return false;if(ref.alive!==undefined)return !!ref.alive;if(ref.e)return !ref.e.dead;if(ref.dead!==undefined)return !ref.dead;return true;}
/* свої поруч із точкою — туди не стріляємо */
function helxSafe(G,x,z,r){const P=G.player.pos;if(Math.hypot(P.x-x,P.z-z)<r)return false;try{for(const b of LIFE.bots)if(b.alive&&b.side==='zsu'&&Math.hypot(b.pos.x-x,b.pos.z-z)<r)return false;
    if(typeof DRV!=='undefined')for(const c of DRV.list)if(c.own&&!c.e.dead&&Math.hypot(c.x-x,c.z-z)<r)return false;
    if(typeof HELM!=='undefined')for(const h of HELM.list)if(h.land&&Math.hypot(h.pos.x-x,h.pos.z-z)<r+10)return false;}catch(e){}return true;}
/* вибух боєприпасу з повітря: src 'own' | 'enemy' */
function helxBoom(G,p,r,d,src,size){
  try{G.fx.explosion(p,size||2);if(typeof warFar==='function')warFar(size>2.2?'explosion_big':'explosion',null,p,size>2.2?1.2:1,1.05);}catch(e){}
  try{G.combat.explode(p,r,d,src==='own'?'player':'enemy');}catch(e){try{saltBlast(p,r,d);}catch(_){}}
  if(src==='enemy'){try{for(const b of LIFE.bots){if(!b.alive||b.side!=='zsu')continue;const q=b.pos.distanceTo(p);if(q<r)b.damage(d*(1-q/r)*.8,p,null,'body');}}catch(e){}
    try{if(typeof DRV!=='undefined'&&DRV.on)drvHit(p,r,d);}catch(e){}}
  try{if(p.y-saltH(p.x,p.z)<1.2&&size>=2.4&&typeof warCrater==='function')warCrater(p,1.5);}catch(e){}
}
/* ── теплові пастки ── */
function helxFlares(G,h,n){h.flareT=X43.t+4.6;for(let i=0;i<n;i++)HELX.fq.push({h:h,t:X43.t+.15+i*.13,sd:i%2?1:-1});HELX.stat.flare++;}
function helxFlareStep(G,dt){
  const T=G.THREE;
  for(let i=HELX.fq.length-1;i>=0;i--){const q=HELX.fq[i];if(q.t>X43.t)continue;HELX.fq.splice(i,1);const h=q.h;if(!h||h.gone)continue;
    const fx=Math.sin(h.yaw),fz=Math.cos(h.yaw),rx=fz,rz=-fx,s=new T.Sprite(new T.SpriteMaterial({map:helxGlow(T),color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));
    s.scale.setScalar(2.6);s.position.set(h.pos.x-fx*2,h.pos.y+1.2,h.pos.z-fz*2);s.userData.noMerge=true;G.scene.add(s);
    HELX.fl.push({s:s,v:new T.Vector3(h.vel.x*.55+rx*q.sd*(9+Math.random()*7)-fx*4,-3-Math.random()*3,h.vel.z*.55+rz*q.sd*(9+Math.random()*7)-fz*4),t:0,life:3+Math.random()*.8,sm:0});}
  for(let i=HELX.fl.length-1;i>=0;i--){const f=HELX.fl[i];f.t+=dt;f.v.y-=5.5*dt;f.v.x*=1-dt*.7;f.v.z*=1-dt*.7;f.s.position.addScaledVector(f.v,dt);
    const k=f.t>f.life-.8?Math.max(0,(f.life-f.t)/.8):1;f.s.material.opacity=k;f.s.scale.setScalar((2.2+Math.random()*1.2)*(.5+.5*k));
    if((f.sm-=dt)<=0){f.sm=.1;try{G.fx.smoke(f.s.position.clone(),{size:.8,life:1.8,rise:.2,count:1,color:0xf2eee6,alpha:.32});}catch(e){}}
    if(f.t>=f.life||f.s.position.y<saltH(f.s.position.x,f.s.position.z)+.3){G.scene.remove(f.s);try{f.s.material.dispose();}catch(e){}HELX.fl.splice(i,1);}}
}
/* борт як ціль для ракети (ПЗРК, «повітря-повітря») */
function helxHeliTarget(h,say){const v=new SALT.G.THREE.Vector3();return {kind:'heli',ref:h,say:say,pos:()=>v.set(h.pos.x,h.pos.y+1.8,h.pos.z),vel:()=>h.vel,alive:()=>!h.dead&&!h.gone&&h.st!=='down',
  decoy:()=>{if(h.flareT>X43.t&&Math.random()<.62){HELX.stat.decoy++;return true;}return false;},
  hit:(at)=>{x42Hit(h,h.side==='own'?240:460,at);if(h.side==='enemy')helxSay('Є влучання у ворожий гелікоптер!',2.6,true);else if(h.side==='own')helxSay('У наш борт влучили!',2.6,true);}};}
/* ракета з довільної точки (ПЗРК із землі, літак): летить і наводиться тим самим кодом, що й ракети гелікоптера */
function helxLaunch(G,p,v0,tg,from,miss){
  const T=G.THREE,K=helmKit(T),g=new T.Group();g.add(new T.Mesh(K.mb,K.mBody));g.add(new T.Mesh(K.mn,K.mBand));const fl=new T.Mesh(K.fl,K.mFl);fl.visible=false;g.add(fl);g.position.copy(p);g.userData.noMerge=true;G.scene.add(g);
  const m={g:g,fl:fl,pos:g.position,vel:v0.clone(),t:.26,tg:tg,smT:0,miss:miss==null?Math.random()<.1:miss,from:from||null,u:new T.Vector3(),q:new T.Vector3()};
  HELM.aam.push(m);if(tg.ref)HELM.tgd.set(tg.ref,m);try{if(typeof warFar==='function')warFar(null,'launch',p.clone(),1,1.3);}catch(e){}return m;
}
/* ── вогонь із землі ── */
function helxShooters(G,h){
  const S=[],hp=h.pos,add=(k,ref,x,y,z,R)=>{const d=Math.hypot(x-hp.x,y-hp.y,z-hp.z);if(d<R)S.push({k:k,ref:ref,x:x,y:y,z:z,d:d});};
  if(h.side==='own'){
    for(const b of LIFE.bots)if(b.alive&&b.side==='enemy'&&!b.wounded&&!b.tgt)add('inf',b,b.pos.x,b.pos.y+1.5,b.pos.z,330);
    try{for(const v of WAR.veh){if(v.e.dead||v.crash)continue;const gp=v.g.position,aa=v.mk==='zsu',mg=aa||v.kind==='pickup'||v.kind==='apc'||v.kind==='mrap'||(v.mk&&ML.V[v.mk]&&ML.V[v.mk].gun);if(mg)add(aa?'aa':'mg',v,gp.x,gp.y+2.2,gp.z,aa?1400:650);}}catch(e){}
  }else if(h.side==='enemy'){
    for(const b of LIFE.bots)if(b.alive&&b.side==='zsu'&&!b.wounded&&!b.inCar)add('inf',b,b.pos.x,b.pos.y+1.5,b.pos.z,330);
    try{if(typeof DRV!=='undefined')for(const c of DRV.list)if(c.own&&!c.e.dead&&c!==DRV.cur)add('mg',c,c.x,c.g.position.y+2.2,c.z,600);}catch(e){}
  }
  S.sort((a,b)=>a.d-b.d);return S.slice(0,5);
}
function helxGround(G){
  const T=G.THREE,now=X43.t,o=HELX._o||(HELX._o=new T.Vector3()),t=HELX._t||(HELX._t=new T.Vector3()),e=HELX._e||(HELX._e=new T.Vector3());
  for(const h of x42Helis()){if(h.side==='civ'||!h.side||h.st==='down')continue;const S=helxShooters(G,h);if(!S.length)continue;
    for(const s of S){if((HELX.shT.get(s.ref)||0)>now)continue;o.set(s.x,s.y,s.z);t.set(h.pos.x,h.pos.y+1.8,h.pos.z);
      let los=true;try{los=G.physics.lineOfSight(o,t)&&!(typeof veilCut==='function'&&veilCut(o,t)>2.5);}catch(_){}
      if(!los){HELX.shT.set(s.ref,now+.8);continue;}
      const aa=s.k==='aa',mg=s.k==='mg',own=h.side==='enemy';HELX.shT.set(s.ref,now+(aa?1.5+Math.random():mg?.5+Math.random()*.5:1+Math.random()*1.5));
      const p=(aa?Math.max(.12,Math.min(.55,.62-s.d/2200)):mg?Math.max(.05,Math.min(.38,.44-s.d/1100)):Math.max(.03,Math.min(.26,.3-s.d/700)))*(h.land&&!aa?.5:1),dmg=aa?70:mg?22:9,hit=Math.random()<p;   // на заході на посадку бортові стрільці тиснуть піхоту: стрілецька зброя влучає вдвічі рідше
      
      HELX.stat.gfire++;if(aa)HELX.stat.aa++;
      const n=aa?5:mg?2:1,col=own?0xffd27a:aa?0x9dff7a:0xff8a5a;
      for(let k=0;k<n;k++){const sp=hit&&k===0?1.5:7+s.d*.02;e.set(t.x+(Math.random()-.5)*sp*2,t.y+(Math.random()-.5)*sp,t.z+(Math.random()-.5)*sp*2);if(!(hit&&k===0)){e.sub(o).multiplyScalar(1.25).add(o);}
        try{G.fx.tracer(o.clone(),e.clone(),{color:col,speed:aa?700:520,width:aa?.06:.035});}catch(_){}}
      try{if(aa){sfx('mg',o,1.5,.62);if(Math.random()<.6)G.fx.explosion(t.clone().add(e.set((Math.random()-.5)*22,(Math.random()-.5)*12,(Math.random()-.5)*22)),.55);}else sfx(mg?'mg':'rifle',o,mg?1.2:.9,mg?.9:1);}catch(_){}
      try{G.fx.muzzleFlash(o,t.clone().sub(o).normalize(),{scale:aa?1.6:mg?1:.7});}catch(_){}
      h.fireT=now;h.thr={x:s.x,z:s.z,aa:aa};
      if(hit){HELX.stat.ghit++;x42Hit(h,dmg,t,own?'own':'enemy');try{G.fx.sparks(t.clone(),o.clone().sub(t).normalize(),aa?10:4);}catch(_){}}}
    helxEvade(G,h);}
}
/* борт під вогнем: інший район і вище; підбитий — геть; на заході на посадку — відмова */
function helxEvade(G,h){
  const now=X43.t;if(!(now-(h.fireT||-99)<2.5))return;
  if(h.side==='own'){
    if(h.land&&h.land.st!=='ground'&&h.land.st!=='lift'&&h.hp<h.hp0*.5){                    // посадку зриває лише серйозна шкода (половина міцності), а не перша черга з землі
      h.land.st='lift';HELX.stat.abort++;helxSay('Майданчик під вогнем — борт відходить!',3,true);}
    if(!h.land&&now-(h.evT||-99)>7&&h.thr){h.evT=now;const dx=h.pos.x-h.thr.x,dz=h.pos.z-h.thr.z,l=Math.hypot(dx,dz)||1,k=h.thr.aa?520:260;h.cx=h.pos.x+dx/l*k;h.cz=h.pos.z+dz/l*k;if(h.agl0==null)h.agl0=h.agl;h.agl=Math.min(h.agl0+90,h.agl+45);HELX.stat.evade++;
      helxSay(h.thr.aa?'Борт: по мені працює зенітка, відходжу!':'Борт під вогнем із землі — міняю район.',3);}
  }
}
/* ── ПЗРК ── */
function helxManpad(G,dt){
  const T=G.THREE;
  for(const h of x42Helis()){const side=h.side;if(side!=='own'&&side!=='enemy')continue;if(h.st==='down'||(h.land&&h.land.st!=='go'))continue;                 // по борту, що вже сідає чи стоїть (низько, на тлі землі), ПЗРК не пускають — працює лише стрілецька зброя
    
    if((HELX.mT[side]-=dt)>0)continue;HELX.mT[side]=45+Math.random()*40;const foe=side==='own'?'enemy':'zsu';let sh=null,bd=820;
    for(const b of LIFE.bots){if(!b.alive||b.side!==foe||b.wounded||b.inCar)continue;const d=Math.hypot(b.pos.x-h.pos.x,b.pos.y-h.pos.y,b.pos.z-h.pos.z);if(d<bd&&d>90){bd=d;sh=b;}}
    if(!sh||Math.random()<.4){HELX.mT[side]=14+Math.random()*10;continue;}
    const o=new T.Vector3(sh.pos.x,sh.pos.y+1.75,sh.pos.z),t=new T.Vector3(h.pos.x,h.pos.y+1.8,h.pos.z);let los=true;try{los=G.physics.lineOfSight(o,t);}catch(_){}if(!los){HELX.mT[side]=10;continue;}
    const d=t.clone().sub(o).normalize();helxLaunch(G,o,d.multiplyScalar(55).add(new T.Vector3(0,10,0)),helxHeliTarget(h),{side:foe==='zsu'?'own':'enemy'},false);HELX.stat.manpad++;
    try{G.fx.smoke(o.clone(),{size:2.2,life:3,rise:.8,count:4,color:0xd8d2c6,alpha:.5});}catch(_){}
    if(side==='own'){helxSay('Пуск ПЗРК по нашому борту!',3,true);}else helxSay('Наші пустили ПЗРК по ворожому борту!',3,true);
    helxFlares(G,h,side==='own'?8:6);h.evT=X43.t;if(side==='own'&&!h.land){const dx=h.pos.x-o.x,dz=h.pos.z-o.z,l=Math.hypot(dx,dz)||1;h.cx=h.pos.x-dz/l*400+dx/l*200;h.cz=h.pos.z+dx/l*400+dz/l*200;}
    if(h.onManpad)try{h.onManpad(o);}catch(_){}
    return;}
}
/* ── ракети «повітря-земля» ── */
function helxGroundTarget(ref,kind,posFn){const v=new SALT.G.THREE.Vector3();return {kind:kind,ref:ref,soft:!!(ref&&ref.side)||!!HELX_SOFT[kind],pos:()=>v.copy(posFn()),alive:()=>helxAlive(ref)};}
function helxPick(G,h){
  const P=G.player.pos,hp=h.pos,now=X43.t;
  try{const L=WAR.lock;if(L&&L.ref&&!HELX_AIR[L.kind]&&helxAlive(L.ref)){const c=L.c();if(Math.hypot(c.x-hp.x,c.z-hp.z)<2000&&helxSafe(G,c.x,c.z,28)){const t=helxGroundTarget(L.ref,L.kind,()=>L.c());t.lock=true;return t;}}}catch(e){}
  let best=null,bd=1e9;const look=(ref,kind,pf,x,z)=>{if((HELX.claim.get(ref)||0)>now)return;const d=Math.hypot(x-P.x,z-P.z);if(d>1100||Math.hypot(x-hp.x,z-hp.z)>1700||d>=bd||!helxSafe(G,x,z,28))return;bd=d;best=[ref,kind,pf];};
  try{for(const v of WAR.veh)if(!v.e.dead){const c=v.e.c;look(v,v.kind||'armor',()=>v.e.c,c.x,c.z);}}catch(e){}
  try{for(const s of WAR.sites)if(!s.e.dead)look(s,s.kind,()=>s.e.c,s.x,s.z);}catch(e){}
  try{for(const e of DEST.list)if(!e.dead&&e.obj&&e.kind==='armor'&&(e.name==='armor'||e.name==='dshk'))look(e,e.name,()=>e.c,e.c.x,e.c.z);}catch(e){}
  try{for(const b of WATER.boats)if(!b.dead&&b.kind==='x_patrol')look(b,'boat',()=>b.g.position,b.g.position.x,b.g.position.z);}catch(e){}
  return best?helxGroundTarget(best[0],best[1],best[2]):null;
}
function helxAG(G,h,dt,vd){
  if(!(h.agm>0||h.nar>0)||h.land||h.st==='out')return;h.agCd=(h.agCd==null?8:h.agCd)-dt;
  if((h.agT=(h.agT||0)-dt)<=0){h.agT=1;const was=h.ag;h.ag=helxPick(G,h);if(h.ag&&h.ag.lock&&(!was||was.ref!==h.ag.ref)){HELX.stat.lock++;helxSay('Борт: ціль у захваті прийняв — працюю.',2.8,true);}}
  const tg=h.ag;if(!tg||!tg.alive()){h.ag=null;return;}
  const T=G.THREE,tp=tg.pos(),p=h.pos,bx=tp.x-p.x,bz=tp.z-p.z,bd=Math.hypot(bx,bz)||1,off=Math.abs(((Math.atan2(bx,bz)-h.yaw+9.4248)%6.2832)-3.1416);
  if(bd>1250||(off>.42&&bd>320))vd.set(bx/bd*50,0,bz/bd*50);
  if(h.agCd>0||bd>1450||bd<240||off>.45)return;
  const soft=tg.soft,useN=soft?h.nar>0:!(h.agm>0);if(useN&&!(h.nar>0))return;if(!useN&&!(h.agm>0))return;
  const o=new T.Vector3(p.x,p.y+1.4,p.z),t=new T.Vector3(tp.x,tp.y+1,tp.z);let los=true;try{los=G.physics.lineOfSight(o,t);}catch(_){}if(!los){h.agCd=1.5;return;}
  if(!helxSafe(G,tp.x,tp.z,28)){h.agCd=2;return;}
  HELX.claim.set(tg.ref,X43.t+10);h.agCd=useN?11:8;if(!tg.lock)HELX.stat.auto++;
  h.M.g.updateMatrixWorld(true);const tubes=h.tubes||[[2.5,1.6,.5],[-2.5,1.6,.5]];
  if(useN){h.nar--;HELX.stat.nar++;for(let i=0;i<6;i++){const tb=tubes[i%tubes.length];HELX.q.push({t:X43.t+i*.12,fn:()=>{if(h.dead||h.gone||h.st==='down')return;h.M.g.updateMatrixWorld(true);const s=new T.Vector3(tb[0],tb[1]-.25,tb[2]).applyMatrix4(h.M.g.matrixWorld),a=tg.alive()?tg.pos():tp;
        const aim=new T.Vector3(a.x+(Math.random()-.5)*16,a.y+.5,a.z+(Math.random()-.5)*16);helxRocket(G,s,aim,null,'nar','own',h.vel);}});}
    helxSay(tg.lock?'Борт: некеровані по цілі, голови нижче!':'Борт: бачу піхоту, працюю некерованими.',2.6);}
  else{h.agm--;HELX.stat.agm++;const tb=tubes[(h.agm+1)%tubes.length],s=new T.Vector3(tb[0],tb[1]-.3,tb[2]).applyMatrix4(h.M.g.matrixWorld);helxRocket(G,s,t,tg,'agm','own',h.vel);
    helxSay(tg.lock?'Борт: керована по твоїй цілі — пуск!':'Борт: бачу '+((typeof WAR_LBL!=='undefined'&&WAR_LBL[tg.kind])||'техніку')+', пуск керованої.',2.6);}
}
/* ракета «повітря-земля»: керована (agm) веде ціль, некерована (nar) летить, куди пустили */
function helxRocket(G,from,aim,tg,kind,src,v0){
  const T=G.THREE,K=helmKit(T),g=new T.Group(),b=new T.Mesh(K.mb,kind==='agm'?K.mBody:K.mBand);g.add(b);g.add(new T.Mesh(K.mn,K.mBand));if(kind==='nar')g.scale.set(.75,.75,.8);
  const fl=new T.Mesh(K.fl,K.mFl);g.add(fl);g.position.copy(from);g.userData.noMerge=true;G.scene.add(g);
  const d=aim.clone().sub(from).normalize(),sp=kind==='agm'?120:230,m={g:g,fl:fl,pos:g.position,vel:d.clone().multiplyScalar(sp).add(v0?v0.clone().multiplyScalar(.5):new T.Vector3()),t:0,tg:tg,aim:aim.clone(),kind:kind,src:src,u:d.clone(),q:new T.Vector3()};
  HELX.rk.push(m);try{if(typeof warFar==='function')warFar(null,'launch',from.clone(),kind==='agm'?1.1:.8,kind==='agm'?1.1:1.5);}catch(e){}return m;
}
function helxRockets(G,dt){
  const T=G.THREE;
  for(let i=HELX.rk.length-1;i>=0;i--){const m=HELX.rk[i],p=m.pos;m.t+=dt;const agm=m.kind==='agm',vmax=agm?300:430,sp0=m.vel.length()||1;m.u.copy(m.vel).multiplyScalar(1/sp0);
    let sp=Math.min(vmax,sp0+(m.t<1.6?260:0)*dt);
    if(agm){const a=m.tg&&m.tg.alive()?m.tg.pos():m.aim;if(m.tg&&m.tg.alive())m.aim.copy(a);const ax=m.aim.x-p.x,ay=m.aim.y+.8-p.y,az=m.aim.z-p.z,al=Math.hypot(ax,ay,az)||1,dx=ax/al,dy=ay/al,dz=az/al,dot=Math.max(-1,Math.min(1,m.u.x*dx+m.u.y*dy+m.u.z*dz)),ang=Math.acos(dot),wm=2.6*dt;
      if(ang>1e-4){const k=Math.min(1,wm/ang);m.u.x+=(dx-m.u.x)*k;m.u.y+=(dy-m.u.y)*k;m.u.z+=(dz-m.u.z)*k;m.u.normalize();}}
    else{m.u.y-=.012*dt*9.8;m.u.normalize();}
    m.vel.copy(m.u).multiplyScalar(sp);const st=sp*dt;let at=null,direct=false;
    if(agm&&p.distanceTo(m.aim)<st+3.2){at=m.aim.clone();direct=true;}
    if(!at)try{const hh=G.physics.raycast(p,m.u,st+.3);if(hh&&hh.point)at=hh.point.clone();}catch(e){}
    if(!at){const nx=p.x+m.u.x*st,ny=p.y+m.u.y*st,nz=p.z+m.u.z*st,gy=saltH(nx,nz);if(ny<=gy+.2)at=new T.Vector3(nx,gy+.2,nz);}
    if(!at&&m.src==='own'&&!agm)try{const en=G.enemies.raycast(p,m.u,st+.3);if(en&&en.point&&en.enemy&&en.enemy.type!=='prop')at=en.point.clone();}catch(e){}
    if(at||m.t>9){G.scene.remove(m.g);if(m.tr)m.tr.live=false;HELX.rk.splice(i,1);if(!at)continue;
      if(agm){if(direct&&m.tg&&m.tg.alive()){HELX.stat.agHit++;const r=m.tg.ref;try{if(r.damage&&r.side)r.damage(380,at,m.u,'body');else{const e=r.e||r;if(e&&e.hp!=null&&!e.dead&&e.bb&&e.c){e.hp-=560;if(e.hp<=0)saltDestKill(e,at,true);}}}catch(e){}}
        helxBoom(G,at,6,150,m.src,2.6);}
      else helxBoom(G,at,5.5,115,m.src,1.9);
      continue;}
    p.addScaledVector(m.u,st);m.g.lookAt(p.x+m.u.x,p.y+m.u.y,p.z+m.u.z);m.fl.visible=m.t<1.8;if(m.fl.visible){const s=.8+Math.random()*.5;m.fl.scale.set(s,s,.8+Math.random()*.6);}
    if(typeof aamTrailAdd==='function'&&m.t>.05)aamTrailAdd(G,m);}
}
/* таран FPV чи крила */
function helxRamHook(){
  if(typeof saltFlyTouch!=='function'||HELX.ram)return;HELX.ram=true;const o=saltFlyTouch;
  saltFlyTouch=function(G,F,dt){const q=o.apply(this,arguments);if(q||SALT_FEAT.helx===false)return q;
    try{for(const h of x42Helis()){if(h.st==='down')continue;const st=F.spd*dt+Math.hypot(h.vel.x,h.vel.y,h.vel.z)*dt;if(h.pos.distanceTo(F.pos)>st+16)continue;
        if(x42BoxDist(h,F.pos)<(F.kind==='wing'?.9:.55)+st*.5){const at=F.pos.clone();HELX.stat.ram++;x42Hit(h,900,at,'player');return at;}}}catch(e){}
    return q;};
}
function helxInit(G){helxRamHook();}
/* спільне для гелікоптерів і літаків: ракети, пастки, відкладені пуски — раз на кадр, хто б не викликав */
function helxCore(G,dt){
  if(HELX._cf===X43.t)return;HELX._cf=X43.t;try{if(typeof aamStep==='function')aamStep(G,dt);}catch(e){}
  for(let i=HELX.q.length-1;i>=0;i--)if(HELX.q[i].t<=X43.t){const f=HELX.q[i].fn;HELX.q.splice(i,1);try{f();}catch(e){}}
  helxFlareStep(G,dt);helxRockets(G,dt);
}
function helxStep(G,dt){
  helxCore(G,dt);
  if((HELX.gT-=dt)<=0){HELX.gT=.35;helxGround(G);}
  helxManpad(G,dt);
  /* підбитий борт димить; наш — виходить із бою */
  for(const h of x42Helis()){if(h.st==='down')continue;
    if(h.hp<h.hp0*.55&&(h.dsT=(h.dsT||0)-dt)<=0){h.dsT=.11;try{G.fx.smoke(h.pos.clone().setY(h.pos.y+2.2),{size:1.6,life:2.6,rise:.4,count:1,color:0x2a2622,alpha:.5});}catch(e){}}
    if(h.side==='own'&&h.hp<h.hp0*.35&&!h.retreat){h.retreat=true;HELX.stat.retreat++;if(h.land){if(h.land.st!=='ground')h.land.st='lift';}h.life=Math.min(h.life,h.t);helxSay('Борт підбитий — виходжу з бою.',3,true);}}
}
x43Mod('helx',helxInit,helxStep);
