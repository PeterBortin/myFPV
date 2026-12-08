/* ===== 1148: настили над водою — причал на палях, трап, понтон, набережна, сходи, слип (прапорець SALT_FEAT.deck) =====
   Запит: «пропрацювати поверхні (пірси, парапети), де заходять на воду: зараз гравець провалюється у воду, а не йде по поверхні пірса, доку».
   Причина: берегові моделі (s_pir, s_pon, s_gng, s_qua, s_stp, s_rmp) ставились без колайдерів — під ногами лишалась «земля» на рівні води,
   а далі від берега — дно для плавання. Тепер кожна має тверду поверхню рівно там, де її видно:
   · причал на палях — настил 3,2 × 8 м і поруччя по боках (кулі поруччя не тримає); понтон — палуба 2,5 × 6 м;
   · трап між причалом і понтоном — похила доріжка сходинками по 0,5 м (крок підйому менший за поріг рушія, тож ідеш, а не стрибаєш);
   · набережна — плита 6 × 4 м над водою і швартовна тумба; секція зі сходами — ще й самі сходи; слип — майданчик і похилий з'їзд (як стоїть: майданчик над водою, з'їзд до берега).
   Заодно виправлено посадку (лише з увімкненим прапорцем):
   · трап мав сталий нахил і на низькому березі висів над причалом — тепер він повертається довкола верхньої осі так, щоб верх лежав на настилі,
     а низ — на понтоні; понтон (і човен біля нього) відсунуто на 2,75 м, щоб низ трапа припадав на його палубу, а не за край;
   · низький берег (земля нижча за воду): причал ставав настилом під воду. Тепер настил не нижчий за 0,12 м над рівнем води, тобто 0,3 м над її видимою поверхнею (підйом до 1,1 м);
     якщо через це торець причалу вищий за берег більш як на 0,36 м — до нього кладуться сходні з дощок (і видно, і тримають);
     набережна й слип піднімаються щонайбільше на 0,34 м — стільки долається кроком без сходнів.
   Модель рівно по осях — одна коробка на поверхню; повернута — смуги впоперек (край «гуляє» до 0,25–0,4 м), щоб коробок було небагато: причал із поруччям ≈ 45, трап ≈ 15, понтон 12.
   Коробки належать ділянці й зникають разом із нею.
   Лише додає: обгортка ml2Put (розстановка берегових моделей). Вимкнути: ?off=deck. */
const DECK={ctx:null,list:[],ap:null,cfg:{over:.12,lift:1.1,step:.34,rise:.36},stat:{pir:0,pon:0,gng:0,qua:0,stp:0,rmp:0,boxes:0,fit:0,shift:0,lift:0,app:0}};
function deckOn(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.deck!==false;}
/* прямокутник у координатах моделі (x0..x1, z0..z1), верх на висоті top над її основою → коробки фізики.
   Рівно по осях — одна коробка. Повернутий — смуги впоперек довшого боку: кожна бере точний переріз прямокутника посередині смуги, тож край «гуляє» не більш як на пів-кроку.
   top може бути функцією (x, z світу) → висота над основою: тоді це похила доріжка, і смуги ріжуться завжди (крок підйому — не більше 0,2 м). */
function deckRect(ph,px,py,pz,yaw,x0,z0,x1,z1,top,thick,o,d,rise){
  const c=Math.cos(yaw),s=Math.sin(yaw),opt=o||{surface:'wood'},W=(lx,lz)=>[px+lx*c+lz*s,pz-lx*s+lz*c],fn=typeof top==='function';let n=0;
  const add=(ax,az,bx,bz)=>{try{const t=py+(fn?top((ax+bx)/2,(az+bz)/2):top);ph.addBox([Math.min(ax,bx),t-thick,Math.min(az,bz)],[Math.max(ax,bx),t,Math.max(az,bz)],opt);n++;}catch(e){}};
  if(!fn&&(Math.abs(s)<.03||Math.abs(c)<.03)){const a=W(x0,z0),b=W(x1,z1);add(a[0],a[1],b[0],b[1]);}
  else{const P=[W(x0,z0),W(x1,z0),W(x1,z1),W(x0,z1)];let lx=1e9,hx=-1e9,lz=1e9,hz=-1e9;for(const q of P){if(q[0]<lx)lx=q[0];if(q[0]>hx)hx=q[0];if(q[1]<lz)lz=q[1];if(q[1]>hz)hz=q[1];}
    const ax=(hx-lx)>=(hz-lz)?0:1,a0=ax?lz:lx,a1=ax?hz:hx,N=Math.max(1,Math.ceil((a1-a0)/(d||.5)),Math.ceil(Math.abs(rise||0)/.2)),w=(a1-a0)/N;
    for(let i=0;i<N;i++){const lo=a0+i*w,m=lo+w/2;let b0=1e9,b1=-1e9;
      for(let k=0;k<4;k++){const A=P[k],B=P[(k+1)&3],ua=A[ax],ub=B[ax];if(ua===ub||(ua-m)*(ub-m)>0)continue;const v=A[1-ax]+(B[1-ax]-A[1-ax])*(m-ua)/(ub-ua);if(v<b0)b0=v;if(v>b1)b1=v;}
      if(b1-b0<.02)continue;if(ax===0)add(lo,b0,lo+w,b1);else add(b0,lo,b1,lo+w);}}
  DECK.stat.boxes+=n;return n;
}
/* поверхня зі змінною висотою (з'їзд, сходи): клітинки з перекриттям, верх — topFn(z моделі в центрі клітинки); те, що нижче за землю, не ставиться */
function deckGrid(ph,px,py,pz,yaw,x0,z0,x1,z1,topFn,thick,o,cell){
  const c=Math.cos(yaw),s=Math.sin(yaw),st=cell||1.2,nx=Math.max(1,Math.ceil((x1-x0)/st)),nz=Math.max(1,Math.ceil((z1-z0)/st)),cx=(x1-x0)/nx,cz=(z1-z0)/nz,hx=(cx*Math.abs(c)+cz*Math.abs(s))/2,hz=(cx*Math.abs(s)+cz*Math.abs(c))/2;let n=0;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const lx=x0+(i+.5)*cx,lz=z0+(j+.5)*cz,wx=px+lx*c+lz*s,wz=pz-lx*s+lz*c,top=py+topFn(lz,lx);
    try{if(!ml2Wet(wx,wz)&&top<saltH(wx,wz)-.04)continue;ph.addBox([wx-hx,top-thick,wz-hz],[wx+hx,top,wz+hz],o);n++;}catch(e){}}
  DECK.stat.boxes+=n;return n;
}
/* похила доріжка між двома точками світу (a — верх чи початок, b — кінець), півширина hw. Колайдер вужчий за видиме на 0,2 м з кожного боку:
   рушій тримає гравця, щойно край його опори (0,22 м) зачепив коробку, — так він не «стоїть у повітрі» поруч із трапом */
function deckSlope(ph,ax,ay,az,bx,by,bz,hw,thick,o){
  const dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L,yaw=Math.atan2(ux,uz),w=Math.max(.3,hw-.2);
  return deckRect(ph,ax,0,az,yaw,-w,0,w,L,(x,z)=>{const t=Math.max(0,Math.min(1,((x-ax)*ux+(z-az)*uz)/L));return ay+(by-ay)*t;},thick,o,.6,by-ay);
}
/* сходні з берега на піднятий причал: п'ять дощок уздовж, поперечні планки проти ковзання, дві балки знизу. Початок — торець настилу, далі вниз у бік −z */
if(typeof SALT_X!=='undefined')SALT_X.x_deck_app=K=>{
  const q=DECK.ap||{L:2.4,rise:.8},L=q.L,rise=q.rise,len=Math.hypot(L,rise),ph=Math.atan2(rise,L),uy=-rise/len,uz=-L/len,ny=L/len,nz=-rise/len,P=(s,h)=>[uy*s+ny*h,uz*s+nz*h];
  for(let i=0;i<5;i++){const p=P(len/2-.03,-.023);K.box('wood_dark',.44,.045,len+.06,-.92+i*.46,p[0],p[1],0,-ph,0,.008);}
  for(let s=.24;s<len-.12;s+=.42){const p=P(s,.014);K.box('wood_dark',2.26,.028,.055,0,p[0],p[1],0,-ph,0,.006);}
  for(const x of[-.8,.8]){const p=P(len/2,-.12);K.box('wood_dark',.09,.15,len-.04,x,p[0],p[1],0,-ph,0,.01);}
};
/* чи потрібні сходні: торець настилу (x, z, висота top), напрям на берег (−wx, −wz). Повертає довжину або 0 */
function deckApp(ph,par,x,z,wx,wz,top,yaw){
  const K=DECK.cfg,g0=saltH(x-wx*.45,z-wz*.45);if(top-g0<=K.rise)return 0;
  let L=Math.max(1.3,Math.min(3.6,(top-g0)*2.6)),by=saltH(x-wx*L,z-wz*L)+.03,rise=top-by;
  if(rise>L*.55){L=Math.min(4.4,rise/.5);by=saltH(x-wx*L,z-wz*L)+.03;rise=top-by;}
  if(rise<0)rise=0;if(rise>L*.75)return 0;                                              // урвище: сходні не рятують
  try{DECK.ap={L:L,rise:rise};const m=saltXBuild(SALT.t,'x_deck_app',{seed:1});if(par){m.position.set(0,top-par.position.y,-4);par.add(m);}else{m.position.set(x,top,z);m.rotation.y=yaw;SALT.kit.dynRoot.add(m);}}catch(e){}
  deckSlope(ph,x,top,z,x-wx*L,by,z-wz*L,1.15,.3,{surface:'wood',tag:'deck'});DECK.stat.app++;return L;
}
function deckPut(C,key,g,x,z,yaw){
  const ph=C.t.physics,py=g.position.y,S=DECK.stat,WOOD={surface:'wood',tag:'deck'},CONC={surface:'concrete',tag:'deck'},RAIL={surface:'wood',tag:'deck',playerOnly:true};
  if(key==='s_pir'){S.pir++;deckRect(ph,x,py,z,yaw,-1.62,-4,1.6,4,2.95,.4,WOOD);
    deckRect(ph,x,py,z,yaw,-1.66,-4,-1.52,4,3.95,1.0,RAIL,.55);deckRect(ph,x,py,z,yaw,1.5,-4,1.64,4,3.95,1.0,RAIL,.55);}
  else if(key==='s_pon'){S.pon++;deckRect(ph,x,py,z,yaw,-1.26,-3,1.26,3,.62,.5,WOOD);}
  else if(key==='s_qua'||key==='s_stp'){S[key==='s_qua'?'qua':'stp']++;deckRect(ph,x,py,z,yaw,-3,-4,3,.3,2.95,.45,CONC,.75);     // плита разом із бортовим каменем (він вищий на 5 см)
    if(key==='s_qua')deckRect(ph,x,py,z,yaw,-1.72,-.5,-1.28,-.06,3.6,.65,CONC);
    else deckGrid(ph,x,py,z,yaw,-2.5,.3,2.9,1.08,(lz,lx)=>3.0-Math.floor((lx+2.5)/.36)*.18,.4,CONC,.72);}                          // сходи вздовж стіни: 15 сходинок по 0,18 м
  else if(key==='s_rmp'){S.rmp++;deckRect(ph,x,py,z,yaw,-3.2,-10.5,3.2,-7,2.25,.5,CONC,.75);
    deckGrid(ph,x,py,z,yaw,-2.4,-7,2.4,7,lz=>2.25-.1423*(lz+7)-.03,.45,CONC,1.2);}                                                 // з'їзд: 2 м спуску на 14 м
  DECK.list.push({k:key,x:x,z:z,yaw:yaw,y:py,ck:C.ch});if(DECK.list.length>400)DECK.list.splice(0,100);
}
/* трап: верх — на настил причалу, низ — на палубу понтона; колайдери — уздовж нової лінії */
function deckGangway(C,g,x,z,yaw){
  const ph=C.t.physics,K=DECK.ctx,S=DECK.stat,wx=Math.sin(yaw),wz=Math.cos(yaw),TH=Math.atan2(2.26,8.15),LEN=Math.hypot(8.15,2.26),MET={surface:'metal',tag:'deck'};S.gng++;
  let top=g.position.y+2.3,phi=0,ok=false;
  if(K&&K.pir&&K.ck===C.ch&&Math.hypot(K.pir.x-x,K.pir.z-z)<9){top=K.pir.deck+.03;ok=true;
    if(K.pon){const D=top-(K.pon.top+.03),th=Math.asin(Math.max(-.25,Math.min(.6,D/LEN)));phi=th-TH;}}
  if(ok){g.rotation.order='YXZ';g.rotation.x=phi;g.position.set(x-wx*2.3*Math.sin(phi),top-2.3*Math.cos(phi),z-wz*2.3*Math.sin(phi));S.fit++;}
  /* нижній кінець (модель: y = 0.04, z = 8.15) після повороту довкола осі x */
  const by=g.position.y+.04*Math.cos(phi)-8.15*Math.sin(phi),bd=.04*Math.sin(phi)+8.15*Math.cos(phi)+(g.position.x-x)*wx+(g.position.z-z)*wz;
  deckSlope(ph,x,top,z,x+wx*bd,by,z+wz*bd,.65,.3,MET);
  try{const hx=.75*(Math.abs(wx)+Math.abs(wz)),mx=x-wx*.55,mz=z-wz*.55;ph.addBox([mx-hx,top-.3,mz-hx],[mx+hx,top,mz+hx],MET);S.boxes++;}catch(e){}
  DECK.list.push({k:'s_gng',x:x,z:z,yaw:yaw,y:g.position.y,top:top,by:by,bd:bd,phi:phi,ck:C.ch});
}
if(typeof ml2Put==='function'){const o=ml2Put;ml2Put=function(C,key,x,z,yaw,opt,reg){
    if(!deckOn()||typeof key!=='string'||key.charCodeAt(0)!==115||key.charCodeAt(1)!==95)return o.apply(this,arguments);          // лише «s_…»
    let K=DECK.ctx;
    try{
      if(K&&K.ck===C.ch&&K.pir&&Math.hypot(K.pir.x-x,K.pir.z-z)<14){
        if(key==='s_pon'){const wx=K.wx,wz=K.wz,nx=x+wx*2.75,nz=z+wz*2.75;if(ml2Wet(nx,nz)&&ml2Wet(nx+wx*3.4,nz+wz*3.4)){K.sx=wx*2.75;K.sz=wz*2.75;x=nx;z=nz;DECK.stat.shift++;}}
        else if((key==='s_jon'||key==='s_rib')&&K.sx!=null&&ml2Wet(x+K.sx,z+K.sz)){x+=K.sx;z+=K.sz;}}
    }catch(e){saltFeatFail('deck',e);return o.apply(this,arguments);}
    try{if(opt&&opt.y!=null){const cf=DECK.cfg,sy=Math.sin(yaw),cy=Math.cos(yaw);let need=null,cap=cf.step;
        if(key==='s_pir'){need=Math.max(saltWaterLevel(x,z),saltWaterLevel(x+sy*4,z+cy*4))+cf.over-2.95;cap=cf.lift;}
        else if(key==='s_qua'||key==='s_stp')need=saltWaterLevel(x-sy*3,z-cy*3)+cf.over-.05-2.95;
        else if(key==='s_rmp')need=saltWaterLevel(x-sy*8.5,z-cy*8.5)+cf.over-.05-2.25;
        if(need!=null&&isFinite(need)&&opt.y<need-.01){opt=Object.assign({},opt,{y:opt.y+Math.min(cap,need-opt.y)});DECK.stat.lift++;}}
    }catch(e){saltFeatFail('deck',e);return o.apply(this,arguments);}
    const g=o.call(this,C,key,x,z,yaw,opt,reg);if(!g)return g;
    try{
      if(key==='s_pir'){DECK.ctx=K={ck:C.ch,wx:Math.sin(yaw),wz:Math.cos(yaw),pir:{x:x,z:z,deck:g.position.y+2.95},pon:null,sx:null,sz:null};deckPut(C,key,g,x,z,yaw);
        deckApp(C.t.physics,g,x-K.wx*4,z-K.wz*4,K.wx,K.wz,g.position.y+2.95,yaw);}
      else if(key==='s_pon'){if(K&&K.ck===C.ch&&K.pir&&Math.hypot(K.pir.x-x,K.pir.z-z)<17)K.pon={x:x,z:z,top:g.position.y+.62};deckPut(C,key,g,x,z,yaw);}
      else if(key==='s_gng'){deckGangway(C,g,x,z,yaw);}
      else if(key==='s_qua'||key==='s_stp'||key==='s_rmp')deckPut(C,key,g,x,z,yaw);
    }catch(e){saltFeatFail('deck',e);}
    return g;};}
function deckStep(G,dt){if((DECK.cT=(DECK.cT||0)-dt)>0)return;DECK.cT=4;if(DECK.list.length)DECK.list=DECK.list.filter(d=>SALT.chunks.get(saltChunkKey(d.ck.ix,d.ck.iz))===d.ck);}
x43Mod('deck',null,deckStep);
