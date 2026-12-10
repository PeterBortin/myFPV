/* ===== 1148: евакуація поранених — своїх забирає гелікоптер, ворожих — машина (прапорець SALT_FEAT.evac4) =====
   Запит: «…евакуації». Обрано: вивезення поранених. Евакуація самого гравця з бою НЕ повертається (її прибрано раніше, і тут її немає).
   Свої. Досі боєць відділення або цілий, або вбитий. Тепер куля чи осколок, що мав би вбити, у 60 % випадків робить його «трьохсотим»:
     він падає на коліно, не стріляє, ледве рухається (друге влучання — смерть). Далі:
     · радіо: «у нас трьохсотий, запитую евакуацію»; якщо поруч видно ворога — між ним і пораненим ставлять дим;
     · найближчий цілий боєць підбігає, бере пораненого й тягне до майданчика (рівне вільне місце за 30–140 м, його шукає та сама перевірка, що й для десанту);
     · приходить наш гелікоптер (той, що в небі, або новий), позначає майданчик зеленим димом, сідає й чекає до 50 с; пораненого вантажать — борт іде;
     · майданчика немає або гелікоптери вимкнено — пораненого перев'язують на місці: за 25 с він знову в строю (з малим здоров'ям).
     Одна евакуація за раз: інші поранені чекають на коліні (не стріляють, підповзають до командира, якщо відстали); не дочекався за 150 с — перев'язується сам. Поповнення потім приводить звичайна висадка (вона вважає, скільки бійців лишилось).
   Ворог. Пораненого й раніше виносив сусід — і той просто зникав за 75 м. Тепер, якщо за 150 м є дорога, до неї підходить машина евакуації
     (позашляховик або вантажівка), стає навпроти; носій дотягує пораненого до борта, його вантажать, машина їде далі дорогою.
     Машину можна знищити — тоді пораненого виносять по-старому. Радіо повідомляє про евакуацію; не частіше ніж раз на ~70 с.
   Лише додає: обгортки bloodDamage (правило «трьохсотого» для своїх), sqOwn і tacOwn (носій і поранений на час евакуації), helmLandFly (борт чекає).
   Вимкнути: ?off=evac4. */
const EV4={wrapped:false,own:null,foe:null,ownCd:20,foeCd:30,sT:0,
  cfg:{pWound:.6,waitHeli:50,stab:25,self:150},
  stat:{wounded:0,ownOps:0,ownHeli:0,ownLoaded:0,ownStab:0,ownSelf:0,ownLost:0,smoke:0,foeOps:0,foeLoaded:0,foeFail:0,noRoad:0}};
function ev4On(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.evac4!==false;}
function ev4Say(t,s){try{warRadio(t,s||3);}catch(e){}}
function ev4Smoke(G,x,z){try{const y=saltH(x,z),ch={smoke:true};TAC.smk.push({x:x,y:y,z:z,t:22,ch:ch,em:0});try{veilAdd(ch,x,y+2.5,z,7);}catch(e){}try{sfx('bomb',new G.THREE.Vector3(x,y,z),.5,1.6);}catch(e){}EV4.stat.smoke++;}catch(e){}}
function ev4Gone(G,b){b.alive=false;b.dead=99;b.cnt=1;b.loot=1;try{G.scene.remove(b.m.g);}catch(e){}const i=LIFE.bots.indexOf(b);if(i>=0)LIFE.bots.splice(i,1);}
/* ── свої ── */
function ev4OwnStart(G){
  const P=G.player;if(!P.alive||!LIFE.squad||SALT.fly.on)return;let w=null;for(const b of LIFE.bots)if(b.alive&&b.side==='zsu'&&b.wounded&&!b.ev4&&!b.fixed&&!b.inCar&&!b.swim){w=b;break;}if(!w)return;
  const op={w:w,c:null,st:'call',t:0,lz:null,h:null,cover:null,t0:LIFE.t};w.ev4=op;EV4.own=op;EV4.stat.ownOps++;
  ev4Say('Відділення: у нас трьохсотий! Запитую евакуацію.',3.2);
  /* дим між пораненим і найближчим ворогом, якого видно */
  try{let e=null,bd=90;for(const q of LIFE.bots)if(q.alive&&q.side==='enemy'){const d=q.pos.distanceTo(w.pos);if(d<bd&&tacSee(w.pos,q.pos)){bd=d;e=q;}}
    if(e){const k=Math.min(.45,9/bd);ev4Smoke(G,w.pos.x+(e.pos.x-w.pos.x)*k,w.pos.z+(e.pos.z-w.pos.z)*k);}}catch(e){}
  /* майданчик і борт */
  try{if(typeof helmLZ==='function'&&typeof helmMake==='function'&&typeof X42!=='undefined'&&X42.data&&SALT_FEAT.helm!==false&&!HELM.list.some(h=>h.land)){
      let lz=null,ld=60;for(let k=0;k<5;k++){const q=helmLZ(G,w.pos);if(q){const d=Math.hypot(q.x-P.pos.x,q.z-P.pos.z);if(d<ld){ld=d;lz=q;}}}   // майданчик — не далі 60 м від командира: рушій повертає до нього бійців, що відстали на 70 м
      if(lz){let h=HELM.list.find(q=>!q.dead&&q.st!=='down'&&q.st!=='out'&&!q.gone&&!q.land);
        if(!h){const a=Math.random()*6.283,d=1300,x=lz.x+Math.cos(a)*d,z=lz.z+Math.sin(a)*d,y=Math.max(saltH(x,z),lz.y)+130;h=helmMake(G,new G.THREE.Vector3(x,y,z),Math.atan2(lz.x-x,lz.z-z));}
        if(h){const qd=Math.hypot(w.pos.x-lz.x,w.pos.z-lz.z)||1,mx=lz.x+(w.pos.x-lz.x)/qd*11,mz=lz.z+(w.pos.z-lz.z)/qd*11;
          h.land={x:lz.x,z:lz.z,y:lz.y,n:0,st:'go',t:0,wait:0,k:0,smT:0,mx:mx,mz:mz,my:saltH(mx,mz),yaw:Math.atan2(lz.x-h.pos.x,lz.z-h.pos.z),evac4:op};h.life=Math.max(h.life||0,h.t+170);
          op.lz=lz;op.h=h;op.L=h.land;op.px=mx;op.pz=mz;EV4.stat.ownHeli++;ev4Say('Борт евакуації вийшов до вас — позначу майданчик зеленим димом.',3.4);}}}}catch(e){saltFeatFail('evac4',e);}
}
function ev4OwnEnd(G,ok){const op=EV4.own;if(!op)return;if(op.w){op.w.ev4=null;op.w.car4=null;}if(op.c){op.c.ev4c=null;}if(op.L&&op.h&&op.h.land===op.L&&op.L.st==='ground')op.L.t=Math.max(op.L.t,4);EV4.own=null;EV4.ownCd=ok?35:20;}
function ev4OwnStep(G,dt){
  const op=EV4.own;if(!op){if((EV4.ownCd-=dt)<=0){EV4.ownCd=2;ev4OwnStart(G);}return;}
  const w=op.w,now=LIFE.t;op.t+=dt;
  if(!w.alive||LIFE.bots.indexOf(w)<0){EV4.stat.ownLost++;ev4Say('Трьохсотий загинув. Евакуацію скасовано.',2.8);ev4OwnEnd(G,false);return;}
  if(!w.wounded){ev4OwnEnd(G,false);return;}
  const heliOk=op.h&&!op.h.dead&&!op.h.gone&&op.h.st!=='down'&&op.h.land===op.L;
  if(op.h&&!heliOk&&op.st!=='stab'){op.h=null;op.st='stab';op.sT=now;if(op.c){op.c.ev4c=null;op.c=null;}w.car4=null;ev4Say('Борт евакуації не дійде — перев\'язуємо трьохсотого на місці.',3);}
  if(!op.h&&op.st==='call'){op.st='stab';op.sT=now;}
  if(op.st==='stab'){if(now-op.sT>EV4.cfg.stab){w.wounded=false;w.wounds=0;w.w4T=0;w.hp=Math.max(w.hp,34);EV4.stat.ownStab++;ev4Say('Трьохсотого перев\'язали — лишається в строю.',2.6);ev4OwnEnd(G,true);}return;}
  /* носій */
  if(!op.c||!op.c.alive||op.c.wounded){if(op.c){op.c.ev4c=null;w.car4=null;}op.c=null;let bd=60;for(const b of LIFE.bots)if(b.alive&&b.side==='zsu'&&b!==w&&!b.wounded&&!b.fixed&&!b.inCar&&!b.ev4c&&!b.a4){const d=b.pos.distanceTo(w.pos);if(d<bd){bd=d;op.c=b;}}
    if(op.c){op.c.ev4c=op;op.c.carry4=0;}}
  if(op.t>170){ev4Say('Евакуація затяглась — трьохсотого перев\'язуємо на місці.',3);op.st='stab';op.sT=now-EV4.cfg.stab+6;if(op.c){op.c.ev4c=null;op.c=null;}w.car4=null;if(op.L&&heliOk&&op.L.st==='ground')op.L.t=Math.max(op.L.t,4);return;}
  /* борт на землі: тримаємо його, поки не завантажили (але не довше waitHeli) */
  if(heliOk&&op.L.st==='ground'){if(op.gT==null){op.gT=now;ev4Say('Борт на землі — несіть трьохсотого!',2.6);}
    const fx=Math.sin(op.h.yaw),fz=Math.cos(op.h.yaw),sd=((w.pos.x-op.h.pos.x)*fz-(w.pos.z-op.h.pos.z)*fx)>0?1:-1;op.px=op.h.pos.x+fz*sd*2.9;op.pz=op.h.pos.z-fx*sd*2.9;
    if(now-op.gT<EV4.cfg.waitHeli)op.L.t=Math.min(op.L.t,3);
    if(Math.hypot(w.pos.x-op.px,w.pos.z-op.pz)<2.6){EV4.stat.ownLoaded++;ev4Gone(G,w);ev4Say('Трьохсотого на борту — борт іде на стабпункт.',3);try{sfx('taskOk',null,.4,1.1);}catch(e){}op.w=null;ev4OwnEnd(G,true);return;}
    if(now-op.gT>=EV4.cfg.waitHeli){ev4Say('Борт більше не чекає — іде. Трьохсотого перев\'язуємо на місці.',3);op.h=null;op.st='stab';op.sT=now-EV4.cfg.stab+8;if(op.c){op.c.ev4c=null;op.c=null;}w.car4=null;}}
}
/* поранений і носій: true — цього кадру бійцем керує евакуація */
function ev4OwnBot(b,dt,BC){
  const op=b.ev4||b.ev4c;
  if(b.wounded&&(!op||op!==EV4.own||b!==op.w)){                                              // чекає своєї черги: на коліні, не стріляє, далеко від командира не лишається
    b.burst=0;b.tgt=null;b.crouch=true;if(!b.w4T)b.w4T=LIFE.t;
    if(LIFE.t-b.w4T>EV4.cfg.self){b.wounded=false;b.wounds=0;b.hp=Math.max(b.hp,30);b.w4T=0;EV4.stat.ownSelf++;return false;}
    const pp=BC.pp,d=Math.hypot(pp.x-b.pos.x,pp.z-b.pos.z);if(!LIFE.hold&&d>26)BC.walkTo(b,pp.x,pp.z,.95);else b.sp=0;return true;}
  if(!op||op!==EV4.own)return false;
  if(b===op.w){const c=b.car4;
    if(c&&c.alive&&!c.wounded){const k=c.yaw+Math.PI;b.pos.set(c.pos.x+Math.sin(k)*.75,c.pos.y,c.pos.z+Math.cos(k)*.75);b.yaw=c.yaw;b.sp=c.sp;b.crouch=true;b.path=null;return true;}
    b.car4=null;if(op.st!=='stab'&&!op.c&&op.px!=null&&Math.hypot(op.px-b.pos.x,op.pz-b.pos.z)>2){BC.walkTo(b,op.px,op.pz,.95);b.crouch=true;return true;}   // нести нікому — повзе сам
    b.sp=0;b.crouch=true;return true;}
  /* носій */
  const w=op.w;if(!w||op.st==='stab')return false;
  if(!b.carry4){const d=b.pos.distanceTo(w.pos);if(d>1.5){BC.walkTo(b,w.pos.x,w.pos.z,5.6);b.crouch=false;return true;}b.carry4=LIFE.t;w.car4=b;}
  if(op.px==null){b.sp=0;b.crouch=true;return true;}
  const d=Math.hypot(op.px-b.pos.x,op.pz-b.pos.z);
  if(d>1.3&&!(Math.hypot(b.pos.x-BC.pp.x,b.pos.z-BC.pp.z)>63&&Math.hypot(op.px-BC.pp.x,op.pz-BC.pp.z)>Math.hypot(b.pos.x-BC.pp.x,b.pos.z-BC.pp.z))){BC.walkTo(b,op.px,op.pz,2.3);b.crouch=false;return true;}   // далі 63 м від командира не відходить
  b.sp=0;b.crouch=true;return true;
}
/* ── ворог: машина евакуації дорогою ── */
function ev4Road(x,z,R){
  if(typeof roads==='undefined')return null;let best=null,bd=R;
  for(const rd of roads){if(!rd.veh||rd.k==='track'||rd.k==='lane'||rd.k==='rail'||!rd.pts||rd.pts.length<2)continue;let acc=0;
    for(let k=0;k+1<rd.pts.length;k++){const ax=rd.pts[k].x-SALT.ox,az=rd.pts[k].z-SALT.oz,dx=rd.pts[k+1].x-SALT.ox-ax,dz=rd.pts[k+1].z-SALT.oz-az,len=Math.hypot(dx,dz);if(len<.2)continue;
      let t=((x-ax)*dx+(z-az)*dz)/(len*len);t=t<0?0:t>1?1:t;const d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<bd){bd=d;best={rd:rd,s:acc+len*t};}acc+=len;}
    if(best&&best.rd===rd)best.tot=acc;}
  return best;
}
function ev4Veh(G,x,z){
  const T=G.THREE,ref=warRef(),q=ev4Road(x,z,150);if(!q||q.tot<60){EV4.stat.noRoad++;return null;}
  const rd=q.rd,seg=[];for(let k=0;k+1<rd.pts.length;k++){const ax=rd.pts[k].x-SALT.ox,az=rd.pts[k].z-SALT.oz,bx=rd.pts[k+1].x-SALT.ox,bz=rd.pts[k+1].z-SALT.oz,len=Math.hypot(bx-ax,bz-az);if(len<.2)continue;seg.push({ax:ax,az:az,len:len,ux:(bx-ax)/len,uz:(bz-az)/len});}
  if(!seg.length)return null;
  /* звідки виїхати: за 170…70 м дорогою від місця зупинки, не далі 280 м від гравця, бажано поза очима */
  let pick=null;for(const dir of (Math.random()<.5?[1,-1]:[-1,1])){for(const ds of [170,140,110,80]){const s0=q.s-dir*ds;if(s0<3||s0>q.tot-3)continue;const p=warVehPos({seg:seg,s:s0,dir:dir});if(!p||Math.hypot(p[0]-ref.x,p[1]-ref.z)>280)continue;pick={dir:dir,s0:s0};break;}if(pick)break;}
  if(!pick){EV4.stat.noRoad++;return null;}
  const kind=typeof K10!=='undefined'&&SALT_FEAT.kit10!==false&&Math.random()<.6?'humvee':'truck';let PV=null;try{PV=protoVeh(kind);}catch(e){return null;}
  const g=PV.g;g.userData.noMerge=true;G.scene.add(g);const col={veh:[],dead:0},v={g:g,road:rd,kind:kind,seg:seg,s:pick.s0,dir:pick.dir,v:0,vmax:8.5,col:col,size:PV.size,gun:0,burst:0,see:0,dis:true,lz4f:1,ev4:true,stopS:q.s};
  v.wh=[];g.traverse(o=>{if(o.userData&&o.userData.wheel)v.wh.push(o);});const p=warVehPos(v);if(p)saltSit(g,p[0],p[1],p[2],PV.size[0]*.4,PV.size[2]*.4);
  v.e=warDest(g,kind==='humvee'?260:230,kind);col.veh.push(v);WAR.veh.push(v);WAR.cols.push(col);
  const sp=warVehPos({seg:seg,s:q.s,dir:pick.dir});v.stop=sp?{x:sp[0],z:sp[1]}:{x:x,z:z};return v;
}
function ev4FoeStep(G,dt){
  const op=EV4.foe,now=LIFE.t;
  if(!op){if((EV4.foeCd-=dt)>0||typeof TAC==='undefined'||typeof WAR==='undefined'||SALT.droneOnly&&!SALT.mobFoot)return;EV4.foeCd=3;
    for(const s of TAC.sq){if(!s.hurt||!s.carrier||s.ev4||!s.hurt.alive||!s.carrier.alive)continue;const w=s.hurt,v=ev4Veh(G,w.pos.x,w.pos.z);s.ev4={t0:now,v:v,done:!v};if(!v)continue;
      /* носій підходить до борта з боку пораненого */
      const dx=w.pos.x-v.stop.x,dz=w.pos.z-v.stop.z,l=Math.hypot(dx,dz)||1;s.ev4.px=v.stop.x+dx/l*3.2;s.ev4.pz=v.stop.z+dz/l*3.2;s.ev4.s=s;EV4.foe=s.ev4;EV4.stat.foeOps++;
      ev4Say('Противник тягне пораненого — до них іде машина евакуації.',3.2);try{if(typeof warRadioE==='function')warRadioE('Трёхсотого к дороге! Машина идёт!',2.8);}catch(e){}break;}
    return;}
  const v=op.v,s=op.s,gone=WAR.veh.indexOf(v)<0;
  if(op.done){if(gone||v.e.dead||now-(op.endT||now)>40){EV4.foe=null;EV4.foeCd=70;}return;}
  if(gone||v.e.dead||!s.hurt||!s.carrier||!s.carrier.alive||!s.hurt.alive||now-op.t0>80){op.done=true;op.endT=now;if(!op.loaded)EV4.stat.foeFail++;if(!gone&&!v.e.dead)v.halt=0;return;}
  if(Math.abs(v.s-v.stopS)<5||(v.s-v.stopS)*v.dir>0)v.halt=Math.max(v.halt||0,1.2);                                   // стоїть навпроти й чекає
}
/* носій ворога під час евакуації машиною; true — керує евакуація */
function ev4FoeBot(b,dt,BC){
  const s=b.sq,op=s&&s.ev4;if(!op||op.done||op!==EV4.foe||s.carrier!==b||!s.hurt)return false;const w=s.hurt,v=op.v;
  if(!w.alive){return false;}
  if(!b.carry){const d=b.pos.distanceTo(w.pos);if(d>1.4){BC.walkTo(b,w.pos.x,w.pos.z,4.2);return true;}b.carry=LIFE.t;w.carried=b;}
  const d=Math.hypot(op.px-b.pos.x,op.pz-b.pos.z);if(d>1.6){BC.walkTo(b,op.px,op.pz,2.2);b.crouch=false;return true;}
  const gp=v.g.position;
  if(Math.hypot(gp.x-b.pos.x,gp.z-b.pos.z)<9&&v.v<.7){op.loaded=LIFE.t;op.done=true;op.endT=LIFE.t;EV4.stat.foeLoaded++;w.carried=null;ev4Gone(BC.G,w);b.carry=0;s.carrier=null;s.hurt=null;v.halt=0;
    ev4Say('Пораненого завантажили — машина евакуації відходить.',2.8);return false;}
  b.sp=0;b.crouch=true;return true;
}
function ev4Wrap(){
  if(EV4.wrapped)return;EV4.wrapped=true;
  if(typeof bloodDamage==='function'){const o=bloodDamage;bloodDamage=function(b,a,pt,dir,partN){
      if(ev4On()&&b&&b.side==='zsu'&&b.alive&&!b.wounded&&!b.fixed&&a<160&&b.hp-a<=0&&Math.random()<EV4.cfg.pWound){b.hp=16;b.wounded=true;b.w4T=LIFE.t;b.alarm=6;b.hurt=2.5;b.burst=0;b.tgt=null;b.a4=null;EV4.stat.wounded++;try{bloodDecal(b.pos.x,b.pos.z,.28,false);}catch(e){}return false;}
      return o.apply(this,arguments);};}
  if(typeof sqOwn==='function'){const o=sqOwn;sqOwn=function(b,dt,BC){if(ev4On()&&b.alive&&(b.ev4||b.ev4c||(b.wounded&&b.side==='zsu')))try{if(ev4OwnBot(b,dt,BC))return true;}catch(e){saltFeatFail('evac4',e);}return o.apply(this,arguments);};}
  if(typeof tacOwn==='function'){const o=tacOwn;tacOwn=function(b,dt,BC){if(ev4On()&&b.alive&&b.sq&&b.sq.ev4&&!b.sq.ev4.done)try{if(ev4FoeBot(b,dt,BC))return true;}catch(e){saltFeatFail('evac4',e);}return o.apply(this,arguments);};}
}
function ev4Init(G){try{if(typeof WAR_LBL!=='undefined'){if(!WAR_LBL.humvee)WAR_LBL.humvee='позашляховик';if(!WAR_LBL.mrap)WAR_LBL.mrap='бронеавтомобіль';}}catch(e){}ev4Wrap();}
function ev4Step(G,dt){
  if(typeof LIFE==='undefined'||typeof WAR==='undefined')return;
  ev4OwnStep(G,dt);ev4FoeStep(G,dt);
}
x43Mod('evac4',ev4Init,ev4Step);
