/* ===== 1148: висадки — ворожий гелікоптер, техніка, катери, наш гелікоптер (прапорець SALT_FEAT.lz4) =====
   Запит: «…висадки…». Обрано всі чотири джерела.
   1. Ворожий гелікоптер-десант. Раз на 4–7 хв (не раніше четвертої хвилини; коли в небі немає іншого ворожого борта) приходить транспортний борт,
      шукає рівний майданчик за 85–150 м від гравця, заходить, сідає (пил від гвинта), висаджує п'ятьох штурмовиків і йде. Десант розбігається
      віялом від борта в бік гравця й далі наступає на місце, де гравець був під час висадки. Борт можна збити на підльоті чи на землі —
      тоді десанту немає (або він неповний). Радіо попереджає про підхід, посадку й чисельність.
   2. Техніка. Досі піхота з машин з'являлась купкою біля борту (позашляховик, бронеавтомобіль — колом 3,4 м; моделі БТР/БМП/вантажівки — двома рядами
      за кормою). Тепер після спішування група одразу розходиться віялом у бік гравця на 8–14 м (кожен у свій сектор, бігом), а не стоїть.
      Звичайні БТР і вантажівка колони (без моделі з набору) теж спішують піхоту, коли бачать піхотинця ближче 95 м: БТР — 4, вантажівка — 5,
      з боку, протилежного гравцеві; кулемет БТР у цей час прикриває (він і раніше бив по гравцю).
   3. Катери. Раз на 3–5 хв, якщо поруч (до 110 м) є берег великої води: ворожий катер іде прямо до берега, тицяється носом, четверо стрибають
      на берег і розходяться віялом, катер відходить заднім ходом і повертається до патруля. Потопив катер на підході — висадки немає.
   4. Наш гелікоптер (поповнення з 1142). Бійці більше не стоять біля борта: кожен відбігає на 9–11 м у свій сектор, стає на коліно обличчям
      назовні й тримає периметр, поки борт не піде (і ще 2,5 с), лише потім іде до командира; борт стоїть на 3 с довше.
      (Якщо майданчик далі 58 м від командира — без периметра: рушій і так одразу підтягує до нього бійців, що відстали на 70 м.)
   Віяло, периметр і наступ — накази шару ai4 (перебіжка, утримання сектора, рух на точку); без нього (?off=ai4) висадки є, але без розходження.
   Лише додає: обгортки heleFly (свій політ для борта-десанту), helmLandFly (периметр), mlDismount (віяло). Вимкнути: ?off=lz4. */
const LZ4={wrapped:false,heT:240+Math.random()*150,boT:170+Math.random()*100,vT:0,boat:null,hOp:null,sayT:-99,
  stat:{heli:0,heliTroops:0,heliLost:0,noLZ:0,fan:0,veh:0,vehTroops:0,boat:0,boatTroops:0,boatLost:0,noBeach:0,ownPerim:0}};
function lz4On(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.lz4!==false;}
function lz4A4(){return typeof ai4Go==='function'&&typeof ai4On==='function'&&ai4On();}
function lz4Say(t,s){try{warRadio(t,s||3);}catch(e){}}
function lz4SayE(t,s){try{if(typeof warRadioE==='function')warRadioE(t,s||2.6);}catch(e){}}
function lz4Foes(){let n=0;for(const b of LIFE.bots)if(b.alive&&b.side==='enemy')n++;return n;}
/* віяло: бійці розбігаються від точки висадки в бік цілі, кожен у свій сектор; далі — наступ на ціль */
function lz4Fan(G,L,ox,oz,tx,tz,o){
  if(!L.length)return;o=o||{};const dx=tx-ox,dz=tz-oz,d=Math.hypot(dx,dz)||1,base=Math.atan2(dx,dz),n=L.length,nav=G.physics.nav;LZ4.stat.fan++;
  L.forEach((b,i)=>{b.lz4=1;b.alarm=Math.max(b.alarm||0,10);if(!lz4A4())return;const off=((i+.5)/n-.5)*(o.arc||2.2);
    for(let k=0;k<4;k++){const r=(o.r0||8)+Math.random()*(o.r1||6)-k*1.6,a=base+off,x=ox+Math.sin(a)*r,z=oz+Math.cos(a)*r;let ok=false;try{ok=nav.isWalkable(x,z)&&ai2Stand(x,z);}catch(e){}
      if(ok){ai4Go(b,x,z,{spd:5.6,hold:0,t:LIFE.t+9,done:o.attack===false?null:q=>{q.atk4={x:tx+(Math.random()-.5)*14,z:tz+(Math.random()-.5)*14,t:LIFE.t+80};}});return;}}
    if(o.attack!==false)b.atk4={x:tx,z:tz,t:LIFE.t+80};});
}
/* ── 1. ворожий гелікоптер-десант ── */
function lz4HeliStart(G){
  if(typeof heleMake!=='function'||typeof helmLZ!=='function'||typeof X42==='undefined'||!X42.data||SALT_FEAT.hele===false)return false;
  if(HELE.list.some(h=>!h.dead&&!h.gone))return false;const P=G.player.pos,T=G.THREE;let lz=null;
  for(let k=0;k<10&&!lz;k++){const a=Math.random()*6.283,d=100+Math.random()*30,q=helmLZ(G,{x:P.x+Math.cos(a)*d,z:P.z+Math.sin(a)*d});if(q){const r=Math.hypot(q.x-P.x,q.z-P.z);if(r>85&&r<150)lz=q;}}      // не далі 150 м: піхоту, що далі 170 м від гравця, рушій прибирає
  if(!lz){LZ4.stat.noLZ++;return false;}
  const a=Math.atan2(lz.z-P.z,lz.x-P.x)+(Math.random()-.5)*1.2,d=1700,x=lz.x+Math.cos(a)*d,z=lz.z+Math.sin(a)*d,y=Math.max(saltH(x,z),lz.y)+110;
  const h=heleMake(G,new T.Vector3(x,y,z),Math.atan2(lz.x-x,lz.z-z));if(!h)return false;
  h.lz4={x:lz.x,z:lz.z,y:lz.y,n:5,st:'go',t:0,k:0,yaw:Math.atan2(lz.x-x,lz.z-z),tx:P.x,tz:P.z,bots:[]};h.runs=0;LZ4.hOp=h;LZ4.stat.heli++;
  let dir='';try{dir=shCompass(Math.cos(a),Math.sin(a));}catch(e){}
  lz4Say('Увага! Ворожий гелікоптер із десантом'+(dir?' — заходить з '+dir:'')+'!',3.8);try{sfx('alert',null,.7,1);}catch(e){}return true;
}
function lz4HeliFly(G,h,dt,ref){
  if(!(dt>0))return;const L=h.lz4,p=h.pos,vd=h.vd,T=G.THREE,cl=(v,a,b)=>Math.max(a,Math.min(b,v));h.t+=dt;L.t+=dt;const dx=L.x-p.x,dz=L.z-p.z,d=Math.hypot(dx,dz)||1,agl=p.y-L.y;
  if(agl<26&&(L.dT=(L.dT||0)-dt)<=0){L.dT=.05;const a=Math.random()*6.283,r=4+Math.random()*8,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
    try{G.fx.smoke(new T.Vector3(x,saltH(x,z)+.4,z),{size:2.4+Math.random()*2.2,life:1.5+Math.random(),rise:.5,count:1,color:0x9b968d,alpha:.34*(1-agl/26)});}catch(e){}}
  if(L.st==='go'){vd.set(dx/d*62,0,dz/d*62);const fl=x42FloorC(h,dt);vd.y=cl((Math.max(fl,L.y)+95-p.y)*.35,-6,8);
    if(d<650){L.st='appr';L.yaw=Math.atan2(dx,dz);const P=G.player.pos;lz4Say('Ворожий борт заходить на посадку — '+Math.round(Math.hypot(L.x-P.x,L.z-P.z)/10)*10+' м від вас. Бийте, поки не сів!',3.6);}}
  else if(L.st==='appr'){const s=cl(d*.11,3,55);vd.set(dx/d*s,0,dz/d*s);vd.y=cl((L.y+2.5+Math.min(110,d*.16)-p.y)*.6,-7,6);h.face=L.yaw;if(d<18&&Math.hypot(h.vel.x,h.vel.z)<8){L.st='hover';L.t=0;}}
  else if(L.st==='hover'){h.face=L.yaw;vd.set(cl(dx*.8,-4,4),0,cl(dz*.8,-4,4));vd.y=-Math.max(.5,Math.min(3.5,agl*.7));
    if(agl<.12&&d<1.5){p.y=L.y;h.vel.set(0,0,0);vd.set(0,0,0);L.st='ground';L.t=0;x42Cols(G,h,true);}else if(L.t>45)L.st='lift';}
  else if(L.st==='ground'){vd.set(0,0,0);h.vel.set(0,0,0);p.y=L.y;
    if(L.k<L.n&&L.t>1+L.k*.55){const s=L.k%2?1:-1,fx=Math.sin(h.yaw),fz=Math.cos(h.yaw),rx=-fz,rz=fx,lz=.6+((L.k/2)|0)*.7,x=p.x+fx*lz+rx*s*2.3,z=p.z+fz*lz+rz*s*2.3;
      if(typeof SALT_RULES==='undefined'||SALT_RULES.enemies!==0||LZ4.force)try{const b=saltBotMake(G,'enemy',x,z);b.yaw=h.yaw+s*Math.PI/2;b.alarm=10;b.home.set(L.tx,0,L.tz);L.bots.push(b);LZ4.stat.heliTroops++;}catch(e){}
      L.k++;
      if(L.k===L.n){const P=G.player.pos;lz4Fan(G,L.bots,p.x,p.z,L.tx,L.tz,{r0:10,r1:6,arc:2.4});lz4Say('Ворожий десант на землі: '+L.bots.length+' штурмовиків, '+Math.round(Math.hypot(p.x-P.x,p.z-P.z)/10)*10+' м.',3.4);lz4SayE('Пошли, пошли! От борта — веером!');}}
    if(L.k>=L.n&&L.t>1+L.n*.55+2.2){L.st='lift';x42Cols(G,h,false);}}
  else if(L.st==='lift'){x42Cols(G,h,false);vd.set(0,4.5,0);if(agl>26){h.ex=Math.sin(h.yaw);h.ez=Math.cos(h.yaw);h.st='out';h.lz4=null;if(LZ4.hOp===h)LZ4.hOp=null;lz4Say('Ворожий борт пішов.',2.2);return;}}
  x42HeliFly(h,dt,L.st==='hover'||L.st==='ground'?3:5,L.st==='hover'?4:3);
  if(L.st==='ground'){h.pitch*=.9;h.bank*=.9;h.M.g.rotation.set(-h.pitch,h.yaw,h.bank);}
}
/* ── 2. техніка ── */
function lz4VehStep(G,dt){
  if(typeof WAR==='undefined')return;const P=G.player,pp=P.pos;
  for(const v of WAR.veh){if(v.lz4h>0){v.lz4h-=dt;if(v.lz4h<=0&&v.halt>0)v.halt=0;}
    const Q=v.lz4q;if(Q&&(Q.t-=dt)<=0){Q.t=.14;const gp=v.g.position,k=Q.k++,n=Q.n;                                        // спішування по одному за ~0,14 с: п'ять бійців в одному кадрі — це помітна затримка
      if(!v.e.dead&&!v.gone){let x=gp.x+Q.ax*2.8-Q.az*(k-(n-1)/2)*1.3,z=gp.z+Q.az*2.8+Q.ax*(k-(n-1)/2)*1.3,ok=false;try{ok=ai2Ok(x,z);}catch(e){}
        if(!ok){const a=Math.random()*6.283;x=gp.x+Math.cos(a)*3.6;z=gp.z+Math.sin(a)*3.6;try{ok=ai2Stand(x,z);}catch(e){ok=false;}}
        if(ok)try{const b=saltBotMake(G,'enemy',x,z);b.alarm=10;Q.L.push(b);}catch(e){}}
      if(Q.k>=n||v.e.dead||v.gone){v.lz4q=null;const L=Q.L.filter(b=>b.alive);
        if(L.length){LZ4.stat.veh++;LZ4.stat.vehTroops+=L.length;lz4Fan(G,L,gp.x,gp.z,pp.x,pp.z,{attack:false});
          lz4Say(v.kind==='apc'?'БТР спішив піхоту — розходяться віялом під його кулеметом!':'Вантажівка висадила піхоту — розходяться віялом!',3);lz4SayE('К машине! Веером, пошли, пошли!');}}}}
  if((LZ4.vT-=dt)>0)return;LZ4.vT=.5;
  for(const v of WAR.veh){if(v.e.dead||v.gone||v.crash||v.ev4)continue;const gp=v.g.position;
    if(v.dis&&!v.lz4f){v.lz4f=1;if(v.kind==='humvee'||v.kind==='mrap'){const L=LIFE.bots.filter(b=>b.alive&&b.side==='enemy'&&!b.lz4&&!b.a4&&!b.fixed&&(b.alarm||0)>8.5&&Math.hypot(b.pos.x-gp.x,b.pos.z-gp.z)<5.5);if(L.length)lz4Fan(G,L,gp.x,gp.z,pp.x,pp.z,{attack:false});}continue;}
    if(v.dis||v.mk||(v.kind!=='apc'&&v.kind!=='truck')||SALT.fly.on||!P.alive||(SALT.droneOnly&&!SALT.mobFoot))continue;
    const d=gp.distanceTo(pp);if(d>95)continue;if(!tacSee({x:gp.x,y:gp.y+v.size[1]-1.2,z:gp.z},pp,1.2))continue;
    v.halt=Math.max(v.halt||0,7);v.lz4h=7.5;if(v.v>1.5)continue;
    if((typeof SALT_RULES!=='undefined'&&SALT_RULES.enemies===0&&!LZ4.force)||lz4Foes()>16){v.dis=true;v.lz4f=1;continue;}
    v.dis=true;v.lz4f=1;v.lz4q={n:v.kind==='apc'?4:5,k:0,t:0,L:[],ax:(gp.x-pp.x)/d,az:(gp.z-pp.z)/d};}
}
/* ── 3. катер ── */
function lz4BoatStart(G){
  if(typeof saltBoatMake!=='function'||typeof isWet!=='function')return false;const P=G.player.pos,T=G.THREE;
  for(let k=0;k<26;k++){const a=Math.random()*6.283,ux=Math.cos(a),uz=Math.sin(a);let w=-1;
    for(let r=6;r<=110;r+=3){if(isWet(P.x+ux*r,P.z+uz*r)){w=r;break;}}if(w<9)continue;                          // берег: перша вода на промені від гравця
    let far=0;for(let r=w+4;r<=w+150;r+=4){if(!isWet(P.x+ux*r,P.z+uz*r))break;far=r;}if(far<w+70)continue;       // далі — щонайменше 70 м чистої води
    const lx=P.x+ux*(w-2.8),lz=P.z+uz*(w-2.8);let ok=false;try{ok=ai2Stand(lx,lz)&&!isWet(lx,lz);}catch(e){}if(!ok)continue;
    const sr=Math.min(far-6,w+90+Math.random()*40),bx=P.x+ux*sr,bz=P.z+uz*sr,yaw=Math.atan2(-ux,-uz);
    const b=saltBoatMake(G,'x_patrol',bx,bz,yaw);if(!b)return false;
    b.lz4={st:'in',t:0,k:0,n:4,ux:-ux,uz:-uz,sx:P.x+ux*(w+6.5),sz:P.z+uz*(w+6.5),lx:lx,lz:lz,tx:P.x,tz:P.z,v:0,vm:b.vmax,bots:[],yaw:yaw};b.vmax=0;b.v=0;b.ml2No=true;LZ4.boat=b;LZ4.stat.boat++;   // лишається кодовий катер рушія: довгий корабель із набору до берега не підійде
    lz4Say('Катер іде до берега — готується висадка, '+Math.round(w/10)*10+' м від вас.',3.4);return true;}
  LZ4.stat.noBeach++;return false;
}
function lz4BoatStep(G,dt){
  const b=LZ4.boat;if(!b)return;const L=b.lz4,g=b.g;
  if(b.dead||!L||WATER.boats.indexOf(b)<0){if(L&&L.st!=='out'&&b.dead)LZ4.stat.boatLost++;if(L){b.vmax=L.vm;b.lz4=null;}LZ4.boat=null;return;}
  L.t+=dt;b.v=0;b.vmax=0;b.ty=null;b.turnT=9;b.yaw=L.yaw;
  if(L.st==='in'){const rx=L.sx-g.position.x,rz=L.sz-g.position.z,d=Math.hypot(rx,rz);L.v+=((d>22?8.5:Math.max(1.2,d*.38))-L.v)*Math.min(1,dt*1.2);
    if(d<1.4||L.t>70){L.st='beach';L.t=0;L.v=0;}else{const st=Math.min(d,L.v*dt);g.position.x+=rx/d*st;g.position.z+=rz/d*st;}}
  else if(L.st==='beach'){
    if(L.k<L.n&&L.t>.8+L.k*.7){const px=-L.uz,pz=L.ux,sd=L.k%2?1:-1;let x=L.lx-L.ux*0+px*sd*(1+((L.k/2)|0)*1.2)+L.ux*((L.k/2)|0)*.9,z=L.lz+pz*sd*(1+((L.k/2)|0)*1.2)+L.uz*((L.k/2)|0)*.9,ok=false;try{ok=ai2Stand(x,z);}catch(e){}if(!ok){x=L.lx;z=L.lz;}
      if(typeof SALT_RULES==='undefined'||SALT_RULES.enemies!==0||LZ4.force)try{const q=saltBotMake(G,'enemy',x,z);q.yaw=Math.atan2(L.ux,L.uz);q.alarm=10;L.bots.push(q);LZ4.stat.boatTroops++;}catch(e){}
      L.k++;
      if(L.k===L.n){const P=G.player.pos;lz4Fan(G,L.bots,L.lx,L.lz,L.tx,L.tz,{r0:7,r1:6,arc:2});lz4Say('З катера висадились '+L.bots.length+' — берег за '+Math.round(Math.hypot(L.lx-P.x,L.lz-P.z)/10)*10+' м!',3.2);lz4SayE('На берег! Пошли, пошли!');}}
    if(L.k>=L.n&&L.t>.8+L.n*.7+1.6){L.st='out';L.t=0;}}
  else{L.v+=(4-L.v)*Math.min(1,dt*.8);g.position.x-=L.ux*L.v*dt;g.position.z-=L.uz*L.v*dt;                      // заднім ходом від берега
    if(L.t>7||!isWet(g.position.x-L.ux*6,g.position.z-L.uz*6)){b.vmax=L.vm;b.v=1.5;b.ty=L.yaw+Math.PI*(.75+Math.random()*.5);b.turnT=8;b.lz4=null;LZ4.boat=null;}}
}
/* ── обгортки ── */
function lz4Wrap(){
  if(LZ4.wrapped)return;LZ4.wrapped=true;
  if(typeof heleFly==='function'){const o=heleFly;heleFly=function(G,h,dt,ref){if(h&&h.lz4&&lz4On()){try{return lz4HeliFly(G,h,dt,ref);}catch(e){h.lz4=null;saltFeatFail('lz4',e);}}return o.apply(this,arguments);};}
  if(typeof helmLandFly==='function'){const o=helmLandFly;helmLandFly=function(G,h,dt){const L=h.land,k0=L?L.k:0,n0=LIFE.bots.length;const r=o.apply(this,arguments);
      try{if(lz4On()&&L&&!L.evac4&&L.k>k0&&LIFE.bots.length>n0&&lz4A4()){const b=LIFE.bots[LIFE.bots.length-1];
          if(b&&b.side==='zsu'&&Math.hypot(h.pos.x-G.player.pos.x,h.pos.z-G.player.pos.z)<58){const i=L.k-1,ang=h.yaw+(i%2?1:-1)*(Math.PI*.28+((i/2)|0)*Math.PI*.42),R=9+Math.random()*2;let x=h.pos.x+Math.sin(ang)*R,z=h.pos.z+Math.cos(ang)*R,ok=false;try{ok=G.physics.nav.isWalkable(x,z)&&ai2Stand(x,z);}catch(e){}
            if(ok){ai4Go(b,x,z,{spd:5.4,hold:40,face:ang,cr:true,scan:.6,t:LIFE.t+9,until:()=>{if(h.land===L&&L.st!=='lift')return true;if(!L.p4T)L.p4T=LIFE.t+2.5;return LIFE.t<L.p4T;}});
              if(!L.p4){L.p4=1;LZ4.stat.ownPerim++;}}
            if(L.k===L.n&&!L.p4x){L.p4x=1;L.t-=3;if(L.p4)lz4Say('Десант тримає периметр довкола борта.',2.6);}}}}catch(e){saltFeatFail('lz4',e);}
      return r;};}
  if(typeof mlDismount==='function'){const o=mlDismount;mlDismount=function(G,u,n){const n0=LIFE.bots.length,was=u&&u.dis;const r=o.apply(this,arguments);
      try{if(lz4On()&&u&&!was&&u.dis&&LIFE.bots.length>n0){u.lz4f=1;const L=LIFE.bots.slice(n0).filter(b=>b.side==='enemy'),gp=u.g.position,P=G.player.pos;if(L.length&&Math.hypot(gp.x-P.x,gp.z-P.z)<140)lz4Fan(G,L,gp.x,gp.z,P.x,P.z,{attack:false});}}catch(e){saltFeatFail('lz4',e);}
      return r;};}
}
function lz4Init(G){lz4Wrap();}
function lz4Step(G,dt){
  if(typeof WAR==='undefined'||SALT_FEAT.war===false)return;const P=G.player,foot=!SALT.droneOnly||!!SALT.mobFoot;
  lz4VehStep(G,dt);lz4BoatStep(G,dt);
  const h=LZ4.hOp;if(h&&(h.dead||h.gone||h.st==='down'||!h.lz4)){if(h.lz4&&(h.dead||h.st==='down')&&h.lz4.k<h.lz4.n){LZ4.stat.heliLost++;lz4Say(h.lz4.k?'Ворожий борт збито — десант висадився не весь.':'Ворожий борт із десантом збито!',3);}LZ4.hOp=null;}
  if(!P.alive||!foot||(typeof SALT_RULES!=='undefined'&&SALT_RULES.enemies===0))return;
  if(typeof LIFE==='undefined'||LIFE.t<200)return;
  if(!LZ4.hOp&&(LZ4.heT-=dt)<=0){LZ4.heT=(lz4Foes()>12?90:240+Math.random()*180)*(SALT.lite?1.4:1);if(lz4Foes()<=12&&!lz4HeliStart(G))LZ4.heT=45;}
  if(!LZ4.boat&&(LZ4.boT-=dt)<=0){LZ4.boT=180+Math.random()*120;if(lz4Foes()<=12&&!SALT.fly.on&&!lz4BoatStart(G))LZ4.boT=40;}
}
x43Mod('lz4',lz4Init,lz4Step);
