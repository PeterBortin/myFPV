/* ===== 1141: рух бійця (прапорець SALT_FEAT.move3) =====
   Що вже було (feel.js, рушій): нахил Z/X, підкат, перелізання, тактичний спринт, лягання, шкода від падіння (рушій: >13 м/с — (v−13)·7).
   Тут додано:
   · витривалість: біг витрачає (~8 с безперервного бігу, тактичний — ~3,5 с), стрибок і перелізання — ковток; відновлюється, коли не біжиш
     (стоячи — швидше). До нуля — задишка: бігти не можна, поки не відновиться до 40%. Тонка смужка внизу видна, лише поки не повна;
   · важке дихання після бігу й при малому здоров'ї (синтез вдиху-видиху, частота й гучність — від утоми);
   · хитання прицілу від утоми й під вогнем (fire3): плавна фігура Ліссажу; присів — менше, лежачи — ще менше;
   · око нахилу: постріл тепер іде з того місця, куди feel.js зсунув камеру (раніше куля летіла з прямого ока й била в ріг стіни);
     нахил і камера не заходять у стіну (промінь убік обмежує зсув); лежачи й у підкаті постріл — з тієї ж висоти, що й камера;
   · драбини: на частині цехів (стіна вздовж осі, висота 4–18 м) — сталева драбина з кліткою; W біля неї обличчям до стіни — лізеш
     (погляд униз + W — спуск), на верху — на дах; з даху — обличчям до краю біля драбини; пробіл — зістрибнути. Кроки — металеві;
   · жорстке приземлення: після падіння (v > 10,5 м/с) кілька секунд кульгаєш повільніше й камера осідає, витривалість падає. */
const MV3={st:1,exh:false,sprT:0,brT:0,limp:0,limpM:1,swT:0,sw:{y:0,p:0},leanK:1,lad:[],climb:null,hintL:null,hintS:null,bar:null,barK:'',wasMant:false,stat:{lad:0,climb:0,top:0,limp:0,exh:0,breath:0}};
function mv3Init(G){
  const P=G.player;
  if(P&&P.update&&!P.__mv3){const ou=P.update;P.__mv3=ou;P.update=function(dt){
      if(SALT_FEAT.move3===false)return ou.apply(this,arguments);let pre=null;try{pre=mv3Pre(G,dt);}catch(e){saltFeatFail('move3',e);}
      try{return ou.apply(this,arguments);}finally{if(pre)try{mv3Post(G,dt,pre);}catch(e){saltFeatFail('move3',e);}}};}
  if(typeof feelCam==='function'&&!feelCam.__mv3){const o=feelCam;feelCam=function(cam,rx,rz){
      const S=typeof FEEL!=='undefined'&&FEEL.s,k=MV3.leanK;if(SALT_FEAT.move3===false||!S||!S.lean||!(k<.999))return o.apply(this,arguments);
      const l0=S.lean.p;S.lean.p=l0*k;try{return o.apply(this,arguments);}finally{S.lean.p=l0;}};feelCam.__mv3=1;}
  G.events.on('player:land',h=>{const v=+(h&&h.speed)||0;if(v>10.5&&SALT_FEAT.move3!==false&&!MV3.climb){const k=Math.min(1,(v-10.5)/7);MV3.limp=MV3.limpM=.6+1.2*k;MV3.st=Math.max(0,MV3.st-.12-.2*k);MV3.stat.limp++;
      try{if(typeof FEEL!=='undefined'&&FEEL.on)feelKick(FEEL.s.dip,-.05-.06*k);}catch(e){}}});
  G.events.on('player:jump',()=>{if(SALT_FEAT.move3!==false)MV3.st=Math.max(0,MV3.st-.07);});
  if(typeof saltOn==='function')saltOn('chunkDisposed',ch=>{MV3.lad=MV3.lad.filter(L=>L.ck!==ch);if(MV3.climb&&MV3.climb.L.ck===ch)MV3.climb=null;});
}
function mv3Pre(G,dt){
  const P=G.player,I=G.input;if(!P.alive||x41Busy()||!x41Foot()){MV3.climb=null;MV3.leanK=1;return null;}const pre={};
  if(MV3.exh&&I)I.sprint=false;
  if(MV3.climb&&I){pre.climb=true;pre.mv=(I.move&&I.move.y)||0;try{pre.jump=!!(I.pressed&&I.pressed('jump'));}catch(e){}if(I.move){I.move.x=0;I.move.y=0;}I.sprint=false;I.fire=false;I.ads=false;I.crouch=false;}
  const t=P.tuning;if(t&&MV3.limp>0){const k=1-.45*Math.min(1,MV3.limp/MV3.limpM);pre.tw=t.walk;pre.ts=t.sprint;t.walk*=k;t.sprint*=k;}
  const a=mv3SwayAmp(G);MV3.swT+=dt;const T=MV3.swT,y=a*(Math.sin(T*2.95)+.35*Math.sin(T*7.1+1.7)),p=a*.75*(Math.sin(T*5.2+.6)+.3*Math.sin(T*10.7));
  P.yaw+=y-MV3.sw.y;P.pitch+=p-MV3.sw.p;MV3.sw.y=y;MV3.sw.p=p;
  return pre;
}
function mv3SwayAmp(G){
  const P=G.player,F=typeof FIRE3!=='undefined'?FIRE3.Sd:0;let a=.0105*Math.pow(1-MV3.st,1.6)+.0075*F+(MV3.limp>0?.0015:0);
  a*=P.ads>.5?1:.55;if(P.crouching)a*=.7;if(typeof LIFE!=='undefined'&&LIFE.mv&&LIFE.mv.prone)a*=.45;if(MV3.climb)a=0;return a;
}
function mv3Post(G,dt,pre){
  const P=G.player,t=P.tuning;if(pre.tw!=null){t.walk=pre.tw;t.sprint=pre.ts;}
  if(pre.climb&&MV3.climb)mv3Climb(G,dt,pre);
  /* око нахилу: те саме зміщення, що feel.js дає камері */
  MV3.leanK=1;
  if(typeof FEEL!=='undefined'&&FEEL.on&&FEEL.s&&FEEL.s.lean&&SALT_FEAT.feel!==false&&P.eye){const S=FEEL.s,l=S.lean.p,rx=Math.cos(P.yaw),rz=-Math.sin(P.yaw);
    let k=1;if(Math.abs(l)>.02)k=mv3LeanClamp(G,P.eye,rx*Math.sign(l),rz*Math.sign(l),Math.abs(l)*.42);MV3.leanK=k;
    P.eye.x+=rx*l*.42*k;P.eye.z+=rz*l*.42*k;P.eye.y-=S.prone.p*.62+S.slide.p*.26-S.dip.p;}
}
function mv3LeanClamp(G,eye,dx,dz,dist){
  try{const T=G.THREE,d=MV3._ld||(MV3._ld=new T.Vector3());d.set(dx,0,dz);const h=G.physics.raycast(eye,d,dist+.22);if(h&&h.dist<dist+.22)return Math.max(0,Math.min(1,(h.dist-.22)/dist));}catch(e){}
  return 1;
}
function mv3Gnd(x,z){try{return SALT.relief?saltY(x,z):saltH(x,z);}catch(e){return 0;}}
function mv3Climb(G,dt,pre){
  const C=MV3.climb,L=C.L,P=G.player;
  if(pre.jump){MV3.climb=null;P.vel.set(L.nx*3,2.6,L.nz*3);return;}
  const look=P.pitch<-.35?-1:1,v=2.3*(pre.mv||0)*look;let y=C.y+v*dt;
  if(y>=L.y1-.15&&v>0){P.pos.set(L.tx,L.y1+.06,L.tz);P.vel.set(0,0,0);MV3.climb=null;MV3.stat.top++;return;}
  if(y<=C.y0&&v<0){P.pos.set(L.x,C.y0+.02,L.z);P.vel.set(0,0,0);MV3.climb=null;return;}
  y=Math.max(C.y0,Math.min(L.y1-.1,y));C.y=y;P.pos.set(L.x,y,L.z);P.vel.set(0,0,0);
  C.acc+=Math.abs(v*dt);if(C.acc>.42){C.acc=0;try{G.audio.play('step_metal',{gain:.55,pitch:.9+Math.random()*.2});}catch(e){}}
}
/* з saltChunkBuildings (цех, повна ділянка): драбина на найдовшій стіні вздовж осі */
function ladAdd(X){
  if(SALT_FEAT.move3===false)return;const b=X.b,h=X.h,key=Math.round(b.cx)+'_'+Math.round(b.cz);if(h<4||h>18||kickHash(key,3)>=.5)return;
  const lp=X.lp,n=X.n;let bk=-1,bl=0;
  for(let k=0;k<n;k++){const dx=lp[k+1].x-lp[k].x,dz=lp[k+1].z-lp[k].z,l=Math.hypot(dx,dz);if(l<8||Math.max(Math.abs(dx),Math.abs(dz))<l*.97)continue;if(l>bl){bl=l;bk=k;}}
  if(bk<0)return;
  const a=lp[bk],c=lp[bk+1],ux=(c.x-a.x)/bl,uz=(c.z-a.z)/bl,nx=uz*X.sg,nz=-ux*X.sg,s=bl*(.18+.12*kickHash(key,4)),wx=a.x+ux*s,wz=a.z+uz*s;
  const O=X.obox,B=X.B,ir=B('steel_dark'),gv=B('steel_galv'),px=wx+nx*.2,pz=wz+nz*.2,H=h+1.05;
  for(const sd of [-1,1])O(ir,px+ux*sd*.23,H/2,pz+uz*sd*.23,ux,uz,nx,nz,.05,H,.05);
  for(let y=.3;y<h+.9;y+=.3)O(gv,px,y,pz,ux,uz,nx,nz,.46,.028,.028);
  for(let y=1;y<h;y+=2)for(const sd of [-1,1])O(ir,wx+nx*.1+ux*sd*.23,y,wz+nz*.1+uz*sd*.23,ux,uz,nx,nz,.04,.04,.2);
  for(const sd of [-1,1])O(ir,wx+nx*.04+ux*sd*.23,h+1.02,wz+nz*.04+uz*sd*.23,ux,uz,nx,nz,.045,.045,.36);
  if(h>3.6){const y0=2.4,y1=h+.6,ym=(y0+y1)/2;
    for(let y=y0;y<=y1+.01;y+=.9){O(ir,px+nx*.68,y,pz+nz*.68,ux,uz,nx,nz,.8,.035,.035);for(const sd of [-1,1])O(ir,px+nx*.34+ux*sd*.39,y,pz+nz*.34+uz*sd*.39,ux,uz,nx,nz,.035,.035,.7);}
    for(const k of [-.3,0,.3])O(ir,px+nx*.68+ux*k,ym,pz+nz*.68+uz*k,ux,uz,nx,nz,.03,y1-y0,.03);for(const sd of [-1,1])O(ir,px+nx*.34+ux*sd*.39,ym,pz+nz*.34+uz*sd*.39,ux,uz,nx,nz,.03,y1-y0,.03);}
  MV3.lad.push({x:wx+nx*.62,z:wz+nz*.62,tx:wx-nx*.9,tz:wz-nz*.9,nx:nx,nz:nz,ux:ux,uz:uz,y1:X.by+h,ck:X.ch,key:key});MV3.stat.lad++;
}
function mv3LadCheck(G){
  MV3.hintL=null;if(MV3.climb||!MV3.lad.length)return;const P=G.player,I=G.input,f=P.forward;if(!I||!f||!I.move)return;const fl=Math.hypot(f.x,f.z)||1,fx=f.x/fl,fz=f.z/fl;
  for(const L of MV3.lad){if(!L.ck||SALT.chunks.get(saltChunkKey(L.ck.ix,L.ck.iz))!==L.ck)continue;const d=Math.hypot(P.pos.x-L.x,P.pos.z-L.z);
    if(d<.85&&P.pos.y<L.y1-1&&P.pos.y>L.y1-30){MV3.hintL=L;if(-(fx*L.nx+fz*L.nz)>.4&&I.move.y>.3){MV3.climb={L:L,y:P.pos.y,y0:Math.min(P.pos.y,mv3Gnd(L.x,L.z)),acc:0};MV3.stat.climb++;return;}}
    const td=Math.hypot(P.pos.x-L.tx,P.pos.z-L.tz);
    if(td<1&&Math.abs(P.pos.y-L.y1)<.45){MV3.hintL=L;if(fx*L.nx+fz*L.nz>.4&&I.move.y>.3){MV3.climb={L:L,y:L.y1-1.1,y0:mv3Gnd(L.x,L.z),acc:0};P.pos.set(L.x,L.y1-1.1,L.z);P.vel.set(0,0,0);MV3.stat.climb++;return;}}}
}
function mv3Stamina(G,dt){
  const P=G.player,mv=typeof LIFE!=='undefined'?LIFE.mv:null,spr=P.sprinting&&P.onGround&&P.speed>((P.tuning&&P.tuning.walk)||3.8)*1.05,tac=spr&&mv&&mv.tacT>0;
  if(mv&&mv.mantle&&!MV3.wasMant)MV3.st=Math.max(0,MV3.st-.05);MV3.wasMant=!!(mv&&mv.mantle);
  if(spr){MV3.st=Math.max(0,MV3.st-dt/(tac?3.6:8.5));MV3.sprT=0;}
  else{MV3.sprT+=dt;if(MV3.sprT>.7){const still=P.speed<.5,cr=P.crouching||(mv&&mv.prone);MV3.st=Math.min(1,MV3.st+dt/(still?4.2:cr?4.6:6.5));}}
  if(MV3.climb)MV3.st=Math.max(0,MV3.st-dt/40);
  if(!MV3.exh&&MV3.st<.06){MV3.exh=true;MV3.stat.exh++;}else if(MV3.exh&&MV3.st>.4)MV3.exh=false;
}
/* дихання: вдих і видих — смуговий шум з обвідною */
function mv3BreathBufs(){
  const mk=(key,dur,fc,q,att,rel)=>x41Buf(key,dur,(a,sr,n)=>{const f=x41BP(fc,q,sr);for(let i=0;i<n;i++){const t=i/n,e=t<att?Math.sin(Math.PI/2*t/att):Math.pow(Math.max(0,1-(t-att)/(1-att)),rel);a[i]=x41BPs(f,Math.random()*2-1)*e;}});
  return [mk('b_in',.5,1500,.9,.55,1.6),mk('b_out',.62,850,.8,.25,1.2)];
}
function mv3Breath(G,dt,I){
  if(!(I>.05)){MV3.brT=Math.min(MV3.brT,.3);return;}if((MV3.brT-=dt)>0)return;const per=1.75-1.0*I,c=x41Ctx(),B=mv3BreathBufs();if(!c||!B[0]||!B[1])return;
  const t=c.currentTime,g=.08+.3*I;x41Play(B[0],{gain:g,when:t,rate:.94+Math.random()*.1,raw:true});x41Play(B[1],{gain:g*.9,when:t+per*.42,rate:.9+Math.random()*.1,raw:true});MV3.brT=per;MV3.stat.breath++;
}
function mv3Bar(G){
  let el=MV3.bar;if(!el){el=MV3.bar=document.createElement('div');el.id='x41-stam';el.innerHTML='<i></i>';(document.getElementById('salt')||document.body).appendChild(el);}
  const P=G.player,show=P.alive&&!x41Busy()&&x41Foot()&&G.game.state==='playing'&&(MV3.st<.985||MV3.exh),v=Math.round(MV3.st*100)/100,c=MV3.exh?'x':MV3.st<.35?'l':'',k=(show?1:0)+'|'+v+'|'+c;
  if(k===MV3.barK)return;MV3.barK=k;el.className=(show?'on ':'')+c;el.firstChild.style.transform='scaleX('+v+')';
}
function mv3Step(G,dt){
  const P=G.player;if(!x41Foot()){if(MV3.bar)MV3.bar.className='';return;}
  if(P.alive&&!x41Busy()){mv3Stamina(G,dt);mv3LadCheck(G);}else{MV3.climb=null;MV3.st=Math.min(1,MV3.st+dt/3);MV3.exh=false;}
  if(MV3.limp>0)MV3.limp=Math.max(0,MV3.limp-dt);
  const lo=typeof FIRE3!=='undefined'?FIRE3.lo||0:0;mv3Breath(G,dt,P.alive&&!x41Busy()?Math.max(Math.min(1,Math.max(0,(.6-MV3.st)/.6)),lo*.85):0);
  mv3Bar(G);
  if(MV3.hintL&&MV3.hintS!==MV3.hintL){MV3.hintS=MV3.hintL;try{saltFlyMsg('W — драбиною · погляд униз — спуск · пробіл — зістрибнути');}catch(e){}}else if(!MV3.hintL&&!MV3.climb)MV3.hintS=null;
}
