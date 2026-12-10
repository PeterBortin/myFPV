/* ===== 1148: боти — рухи й тактики, третій шар (прапорець SALT_FEAT.ai4) =====
   Запит: «пропрацювати покращення механік і логік ботів (рухи, тактики, висадки, евакуації)». Тут — рухи й тактики; висадки — lz4, евакуація — evac4.
   Надбудова над bots.js (мозок Yuka), tactics.js, ai2.js, ai3.js: нічого з них не замінює, перехоплює бійця лише на час дії.
   Свої:
   · зупинився командир (понад 3 с без руху, наказу «тримати» немає, ворога не видно) — відділення займає кругову оборону: кожен відходить на 5–7 м
     у свій сектор, стає на коліно обличчям назовні й оглядає його; рушив — стрій за командиром, як і раніше; побачили чи почули ворога — бій, як і раніше;
   · бійця зачепило (здоров'я нижче 75 %) — він не стоїть на відкритому: перебігає за найближче укриття від того, хто стріляв, і звідти працює далі.
   Ворог:
   · «вогонь і маневр»: відділення, що знає, де гравець, за 4–9 с після виявлення і далі раз на 14–22 с робить кидок — двоє біжать уперед і вбік (5–6 с), решта в цей час
     б'є по останньому відомому місцю гравця, навіть не бачачи його; не більше трьох кидків на відділення;
   · відхід із прикриттям: коли відділення відходить (втратило половину), один по черзі лишається на коліні й стріляє 2,6 с, потім наздоганяє — далі наступний.
   Спільне: «наказ на перебіжку» b.a4 — добігти до точки, за потреби стати на коліно й тримати сектор — і «наступ на точку» b.atk4 (ворог іде, доки не побачить
   гравця чи не потрапить під вогонь); ними користуються висадки (віяло, периметр, наступ десанту).
   Вимкнути: ?off=ai4. */
const AI4={wrapped:false,haltT:0,px:null,pz:0,sqT:0,shT:-99,perimOn:false,stat:{order:0,perim:0,cover:0,push:0,supp:0,rear:0,spot:0}};
function ai4On(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.ai4!==false;}
function ai4Turn(b,yaw,k){const dy=((yaw-b.yaw+Math.PI*3)%(Math.PI*2))-Math.PI;b.yaw+=dy*Math.min(1,k);}
/* найближчий видимий ворог для свого бійця (раз на 0,45 с) */
function ai4See(b,R){const now=LIFE.t;if(now<(b.a4s||0))return b.a4e&&b.a4e.alive?b.a4e:null;b.a4s=now+.45;b.a4e=null;let bd=R||60;
  for(const e of LIFE.bots)if(e.alive&&e.side==='enemy'&&!e.evac){const d=e.pos.distanceTo(b.pos);if(d<bd&&tacSee(b.pos,e.pos)){bd=d;b.a4e=e;}}return b.a4e;}
function ai4Go(b,x,z,o){b.a4=Object.assign({x:x,z:z,spd:5.6,t:LIFE.t+12,hold:0,face:null,cr:true,scan:.5},o||{});b.path=null;AI4.stat.order++;return b.a4;}
/* виконання наказу; true — цього кадру бійцем керує наказ */
function ai4Order(b,dt,BC){
  const a=b.a4;if(!a)return false;if(!b.alive||b.wounded||b.carried||b.swim){b.a4=null;return false;}
  if(LIFE.t>a.t){b.a4=null;if(a.in&&a.done)try{a.done(b);}catch(e){}return false;}
  if(!a.in){const d=Math.hypot(a.x-b.pos.x,a.z-b.pos.z);
    if(d>1.1){BC.walkTo(b,a.x,a.z,a.spd);b.crouch=false;if(!b.path&&d>1.6){a.np=(a.np||0)+dt;if(a.np>1){b.a4=null;return false;}}else a.np=0;return true;}
    a.in=true;if(!(a.hold>0)){b.a4=null;b.sp=0;if(a.cr){b.crouch=true;b.crT=2+Math.random()*2;}if(a.done)try{a.done(b);}catch(e){}return false;}
    a.t=LIFE.t+a.hold;a.ph=Math.random()*6;}
  b.sp=0;b.crouch=!!a.cr;
  if(b.side==='zsu'){const e=ai4See(b,65);if(e){ai4Turn(b,Math.atan2(e.pos.x-b.pos.x,e.pos.z-b.pos.z),dt*9);BC.shoot(b,e.pos.x,e.pos.y+1.1,e.pos.z,(mz,d)=>{if(Math.random()<.3)e.damage(11,e.pos,d,'body');});return true;}}
  if(a.face!=null)ai4Turn(b,a.face+Math.sin(LIFE.t*.7+a.ph)*a.scan,dt*2.5);
  if(a.until&&!a.until()){b.a4=null;if(a.done)try{a.done(b);}catch(e){}return false;}
  return true;
}
/* укриття від загрози: точка навігаційної сітки поруч, з якої загрози не видно */
function ai4Cover(BC,b,th,R){const T=BC.T,ph=BC.ph,nav=BC.nav,eye=AI4._e||(AI4._e=new T.Vector3()),q2=AI4._q||(AI4._q=new T.Vector3());eye.set(th.x,(th.y||saltH(th.x,th.z))+1.4,th.z);
  for(let k=0;k<10;k++){let q=null;try{q=nav.randomPoint(b.pos,R||10);}catch(e){}if(!q||q.distanceTo(b.pos)<2.2)continue;
    try{q2.set(q.x,ph.groundHeight(q.x,q.z,b.pos.y+1.5)+.9,q.z);if(!ph.lineOfSight(q2,eye))return [q.x,q.z];}catch(e){}}return null;}
/* ── свої ── */
function ai4Own(b,dt,BC){
  if(b.a4)return ai4Order(b,dt,BC);
  if(!LIFE.squad||LIFE.hold||b.wounded||b.inCar||b.swim||b.fixed||SALT.fly.on||(typeof TAC!=='undefined'&&(TAC.cmd||TAC.focus||(TAC.supp&&TAC.supp.t>0))))return false;
  const now=LIFE.t,pp=BC.pp;
  /* зачепило — за укриття */
  if(b.hurt>1.2&&now>(b.a4c||0)&&b.hp<(b.hpMax||70)*.75){b.a4c=now+9;const e=ai4See(b,70)||(b.yk&&b.yk.rec&&b.yk.rec.entity&&b.yk.rec.entity.alive?b.yk.rec.entity:null);
    if(e){const c=ai4Cover(BC,b,e.pos,10);if(c&&Math.hypot(c[0]-pp.x,c[1]-pp.z)<34){ai4Go(b,c[0],c[1],{spd:5.8,hold:3+Math.random()*2,face:Math.atan2(e.pos.x-c[0],e.pos.z-c[1]),scan:.25,t:now+7});AI4.stat.cover++;return ai4Order(b,dt,BC);}}}
  /* кругова оборона на зупинці */
  if(AI4.haltT>3&&b.goalN==='z-follow'&&!(b.yk&&b.yk.rec)){
    if(typeof BOTS!=='undefined'&&BOTS.heard&&now-BOTS.heard.t<2.5&&Math.hypot(BOTS.heard.x-b.pos.x,BOTS.heard.z-b.pos.z)<90&&now-(LIFE.fireT||-9)>2.5)return false;   // постріл чи вибух поруч (не наш) — мозок розбереться
    if(ai4See(b,65)){AI4.stat.spot++;return false;}
    const sl=b.a4i!=null?b.a4i:(b.yk?b.yk.slot:0),n=Math.max(3,AI4.nZ||3),P=BC.P,ang=Math.atan2(-Math.sin(P.yaw),-Math.cos(P.yaw))+(sl+.5)*Math.PI*2/n,R=5.4+(sl%2)*1.5;
    if(!b.a4p||b.a4p.h!==AI4.haltId){let x=pp.x+Math.sin(ang)*R,z=pp.z+Math.cos(ang)*R,ok=false;
      for(let k=0;k<4&&!ok;k++){try{ok=BC.nav.isWalkable(x,z)&&landAt(SALT.ox+x,SALT.oz+z)!==6&&!saltInBld(x,z);}catch(e){ok=false;}if(!ok){const r2=R*(1-.22*(k+1));x=pp.x+Math.sin(ang)*r2;z=pp.z+Math.cos(ang)*r2;}}
      b.a4p={h:AI4.haltId,x:x,z:z,ok:ok,ang:ang,ph:Math.random()*6};if(ok&&!AI4.perimOn){AI4.perimOn=true;AI4.stat.perim++;}}
    const q=b.a4p;if(!q.ok)return false;const d=Math.hypot(q.x-b.pos.x,q.z-b.pos.z);if(q.in&&d>2.4)q.in=false;                 // відволікся (постріл, ціль) і відійшов — повертається у свій сектор
    if(d>1.2&&!q.in){BC.walkTo(b,q.x,q.z,d>6?4.2:2.6);b.crouch=false;if(!b.path&&d>1.8){q.np=(q.np||0)+dt;if(q.np>1.2)q.ok=false;}return true;}
    q.in=true;b.sp=0;b.crouch=true;ai4Turn(b,q.ang+Math.sin(now*.6+q.ph)*.7,dt*2.5);return true;}
  return false;
}
/* ── ворог ── */
function ai4Foe(b,dt,BC){
  const now=LIFE.t;
  /* наступ на точку (після висадки): іде, доки не побачить гравця, не потрапить під вогонь або не дійде */
  if(b.atk4){const A=b.atk4,s0=b.sq,pp=BC.pp;if((A.sT=(A.sT||0)-dt)<=0){A.sT=.4;const d=b.pos.distanceTo(pp);A.see=BC.P.alive&&d<Math.min(b.vr||100,SALT.fly.on?24:75)&&tacSee(b.pos,pp,1.2);}
    if(b.wounded||b.swim||now>A.t||A.see||(b.hurt||0)>0||b.pin>0||(s0&&now-s0.lkpT<5)||Math.hypot(A.x-b.pos.x,A.z-b.pos.z)<26){if(A.see){b.sees=true;b.alarm=8;if(s0){s0.lkp={x:pp.x,y:pp.y,z:pp.z};s0.lkpT=now;}}b.atk4=null;}
    else{BC.walkTo(b,A.x,A.z,3.7);b.crouch=false;if(!b.path){A.np=(A.np||0)+dt;if(A.np>1.6)b.atk4=null;}else A.np=0;return true;}}
  const s=b.sq;if(!s||b.wounded||b.carried||b.surr||b.swim||b.pin>0||s.carrier===b)return false;const L=s.lkp;
  if(s.retreat>0){if(s.rg4===b&&now<s.rg4T&&L){ai4Turn(b,Math.atan2(L.x-b.pos.x,L.z-b.pos.z),dt*7);b.sp=0;b.crouch=true;
      if(b.pos.distanceTo(BC.pp)<140)BC.shoot(b,L.x+(Math.random()-.5)*3,L.y+1,L.z+(Math.random()-.5)*3,b.sees?BC.hitP:BC.hitNo);return true;}return false;}
  const P4=s.ps4;if(P4&&now<P4.t1&&L&&!b.sees&&P4.as.indexOf(b)<0&&now-s.lkpT<16){
    ai4Turn(b,Math.atan2(L.x-b.pos.x,L.z-b.pos.z),dt*7);b.sp=0;b.crouch=false;AI4.stat.supp+=dt;if(Math.hypot(L.x-b.pos.x,L.z-b.pos.z)<130)BC.shoot(b,L.x+(Math.random()-.5)*3.5,L.y+1,L.z+(Math.random()-.5)*3.5,BC.hitNo);return true;}
  return false;
}
/* раз на секунду: хто прикриває відхід, чи час на кидок */
function ai4Squads(G){
  if(typeof TAC==='undefined'||!TAC.sq)return;const now=LIFE.t,P=G.player;
  for(const s of TAC.sq){const live=s.m.filter(o=>o.alive&&!o.wounded&&!o.carried&&o!==s.carrier&&!o.surr);
    if(s.retreat>0){if(s.lkp&&live.length>=2&&(!s.rg4||!s.rg4.alive||s.rg4.wounded||now>=s.rg4T+1.4)){const L=s.lkp;let best=null,bd=1e9;for(const o of live){if(o===s.rg4)continue;const d=Math.hypot(o.pos.x-L.x,o.pos.z-L.z);if(d<bd){bd=d;best=o;}}
        if(best&&bd<120){s.rg4=best;s.rg4T=now+2.6;AI4.stat.rear++;}}continue;}
    if(!P.alive||SALT.fly.on||!s.lkp||now-s.lkpT>9||live.length<3||(s.ps4N||0)>=3)continue;if(s.ps4Cd==null){s.ps4Cd=now+4+Math.random()*5;continue;}if(now<s.ps4Cd||(s.ps4&&now<s.ps4.t1))continue;
    const L=s.lkp,cand=live.filter(o=>o!==s.supp&&!o.a4&&!o.fixed&&!o.guard).sort((a,b)=>Math.hypot(a.pos.x-L.x,a.pos.z-L.z)-Math.hypot(b.pos.x-L.x,b.pos.z-L.z)).slice(0,2);if(cand.length<2){s.ps4Cd=now+6;continue;}
    const as=[];cand.forEach((o,i)=>{const dx=L.x-o.pos.x,dz=L.z-o.pos.z,d=Math.hypot(dx,dz)||1;if(d<16||d>110)return;const ux=dx/d,uz=dz/d,sd=i?-1:1,adv=Math.min(d-11,13+Math.random()*7);
      for(let k=0;k<4;k++){const lat=(7+Math.random()*8)*sd*(1-k*.2),x=o.pos.x+ux*adv-uz*lat,z=o.pos.z+uz*adv+ux*lat;let ok=false;try{ok=G.physics.nav.isWalkable(x,z)&&ai2Stand(x,z);}catch(e){}
        if(ok){ai4Go(o,x,z,{spd:5.8,hold:0,t:now+6.5});as.push(o);break;}}});
    if(!as.length){s.ps4Cd=now+6;continue;}
    s.ps4={t1:now+5.2,as:as};s.ps4N=(s.ps4N||0)+1;s.ps4Cd=now+14+Math.random()*8;AI4.stat.push++;
    if(now-AI4.shT>12){AI4.shT=now;try{if(typeof warRadioE==='function')warRadioE(['Прикрой! Пошёл, пошёл!','Огонь на подавление! Двойка — вперёд!','Держи его, мы обходим!'][(Math.random()*3)|0],2.6);}catch(e){}}}
}
function ai4Wrap(){
  if(AI4.wrapped)return;AI4.wrapped=true;
  if(typeof sqOwn==='function'){const o=sqOwn;sqOwn=function(b,dt,BC){if(o.apply(this,arguments))return true;if(!ai4On()||!b.alive)return false;try{return ai4Own(b,dt,BC);}catch(e){saltFeatFail('ai4',e);return false;}};}
  /* ворог: наказ, наступ на точку, прикриття відходу й вогонь під час кидка йдуть ПЕРЕД штатною тактикою — інакше бійця забирає «бій від укриття до укриття» (ai2) чи сам відхід */
  if(typeof tacOwn==='function'){const o=tacOwn;tacOwn=function(b,dt,BC){if(ai4On()&&b.alive&&b.side==='enemy'&&!(b.pin>0))try{if(b.a4&&ai4Order(b,dt,BC))return true;if(ai4Foe(b,dt,BC))return true;}catch(e){saltFeatFail('ai4',e);}
      return o.apply(this,arguments);};}
}
function ai4Init(G){ai4Wrap();try{if(typeof WAR_LBL!=='undefined'&&!WAR_LBL.roof)WAR_LBL.roof='піхота на даху';}catch(e){}}   // у бійців завдання «Дах» роль roof — без назви в підписах цілей (було «undefined 155 м»)
function ai4Step(G,dt){
  const P=G.player.pos;if(AI4.px==null){AI4.px=P.x;AI4.pz=P.z;}
  const v=Math.hypot(P.x-AI4.px,P.z-AI4.pz)/Math.max(1e-3,dt);AI4.px=P.x;AI4.pz=P.z;
  if(v<.5&&G.player.alive&&!SALT.fly.on&&!(typeof DRV!=='undefined'&&DRV.on)){if(AI4.haltT===0)AI4.haltId=(AI4.haltId||0)+1;AI4.haltT+=dt;}else{AI4.haltT=0;AI4.perimOn=false;}
  if((AI4.sqT-=dt)<=0){AI4.sqT=1;let n=0;for(const b of LIFE.bots)if(b.alive&&b.side==='zsu'&&!b.fixed&&!b.wounded)b.a4i=n++;AI4.nZ=n;ai4Squads(G);}      // номер сектора — за порядком серед живих (номер строю з мозку може повторюватись після втрат і поповнення)
}
x43Mod('ai4',ai4Init,ai4Step);
