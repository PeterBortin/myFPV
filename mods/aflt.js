/* ===== 1149: зліт, посадка, проліт (прапорець SALT_FEAT.aflt) =====
   Судна з моделей користувача літають за правилами свого типу (таблиця ATYPE у tmod.js): швидкість відриву, розгін, кут набору, глісада, пробіг, висота прольоту.
   1. Виліт зі стоянки (abase): запуск двигунів, виїзд із місця, руління руліжками до торця смуги (граф руліжок із мапи: стики, Т-подібні примикання;
      немає руліжки — навпростець до смуги й по смузі до торця), вирівнювання, розбіг, підйом носа на швидкості відриву, набір, прибирання шасі й закрилків.
      Далі за планом: «пішов із району» (місце на стоянці лишається за ним, за кілька хвилин борт повертається й сідає), «коло» (Cessna: коробочка над
      аеродромом і посадка), «завдання» (бойові — модуль aatk).
   2. Посадка: з'являється на продовженні осі смуги за 2,6 км, шасі й закрилки випущені, іде глісадою (3° цивільні, 3,5° бойові) в точку за торцем,
      вирівнювання, торкання, пробіг із гальмуванням (інтерцептори лайнера підняті), руління на своє місце, зупинка двигунів — і судно знову стоїть на стоянці.
   3. Проліт над районом без посадки — висота й стрій за типом: лайнер 0,9–1,25 км сам; Cessna 220–360 м; винищувачі парою 450–800 м; штурмовики парою 120–220 м;
      Мі-24 парою 55–85 м. Мі-24 зі стоянки злітає по-вертолітному (розкрутка гвинта, відрив, розгін) і так само сідає.
   Усе, що в повітрі чи рулить, — справжні цілі: кулі, РПГ, таран дроном, вогонь із землі й ПЗРК (через спільний список бортів x42Helis), своє ППО, ядерний удар;
   у тепловізор гріється. Підбите падає, вибухає й лишає обгорілий корпус. Цивільні — не ціль: радіо попереджає.
   Обмеження: одночасно в русі не більше трьох суден (двох — на телефоні); події рідкі (хвилини) і лише коли гравець поруч з аеродромом (до 1,4 км) чи для прольоту — будь-де.
   Лише додає: обгортки x42Helis, G.enemies.raycast і saltBlast (для великого лайнера), warTargets. Вимкнути: ?off=aflt. */
const AFLT={list:[],fields:new Map(),away:[],fT:0,depT:55+Math.random()*40,arrT:95+Math.random()*60,flyT:70+Math.random()*50,sayT:-99,id:0,
  cfg:{cap:3,capLite:2,dep:[130,220],arr:[150,250],fly:[110,190],R:1400,away:[90,200],gs:{civ:.0524,mil:.061},spawnD:2600,outD:3300},
  stat:{dep:0,arr:0,fly:0,land:0,off:0,circ:0,down:0,downCiv:0,left:0,park:0,path:0,direct:0,heli:0,by:{}}};
function afltOn(){return x43On('aflt')&&x43On('tmod');}
function afltSay(t,s,force){if(!force&&X43.t-AFLT.sayT<7)return;AFLT.sayT=X43.t;try{warRadio(t,s||3);}catch(e){}}
function afltCap(){return (SALT.lite||SALT.mob)?AFLT.cfg.capLite:AFLT.cfg.cap;}
/* ── аеродром: смуга в координатах сцени + граф руліжок ── */
function afltField(L){
  const k=Math.round(L.pts[0].x)+'|'+Math.round(L.pts[0].z)+'|'+Math.round(L.len);let F=AFLT.fields.get(k);if(F)return F;
  const p=L.pts[0],q=L.pts[L.pts.length-1],ox=SALT.ox,oz=SALT.oz,dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz)||1;
  F={L:L,key:k,a:{x:p.x-ox,z:p.z-oz},b:{x:q.x-ox,z:q.z-oz},ux:dx/l,uz:dz/l,len:l,w:L.w,gr:null,act:(Math.abs(Math.sin(p.x*.0137+p.z*.0291))*1e4%1)<.5?1:-1};AFLT.fields.set(k,F);if(AFLT.fields.size>24)AFLT.fields.delete(AFLT.fields.keys().next().value);return F;   // act — робочий курс смуги (як за вітром): злітають і сідають в один бік
}
function afltNearField(x,z,R,need){
  let best=null,bd=R||1500;try{for(const L of POI2.ln){if(L.k!=='runway'||L.len<Math.max(250,need||0))continue;const d=poi2SegD(x+SALT.ox,z+SALT.oz,L.pts[0].x,L.pts[0].z,L.pts[L.pts.length-1].x,L.pts[L.pts.length-1].z);if(d<bd){bd=d;best=L;}}}catch(e){}
  return best?afltField(best):null;
}
function afltGraph(F){
  if(F.gr&&F.grN===POI2.ln.length)return F.gr;const ox=SALT.ox,oz=SALT.oz,N=[],lines=[[{x:F.a.x,z:F.a.z},{x:F.b.x,z:F.b.z}]],cx=(F.a.x+F.b.x)/2,cz=(F.a.z+F.b.z)/2;
  for(const L of POI2.ln){if(L.k!=='taxiway')continue;const p=L.pts[0];if(Math.hypot(p.x-ox-cx,p.z-oz-cz)>F.len/2+1200)continue;lines.push(L.pts.map(q=>({x:q.x-ox,z:q.z-oz})));}
  /* Т-подібні примикання: кінець однієї лінії лежить посеред відрізка іншої — ріжемо той відрізок */
  for(let i=0;i<lines.length;i++)for(const e of [lines[i][0],lines[i][lines[i].length-1]])for(let j=0;j<lines.length;j++){if(i===j)continue;const P=lines[j];
      for(let k=0;k+1<P.length;k++){const a=P[k],b=P[k+1],vx=b.x-a.x,vz=b.z-a.z,l2=vx*vx+vz*vz||1,t=((e.x-a.x)*vx+(e.z-a.z)*vz)/l2;if(t<=.01||t>=.99)continue;const px=a.x+vx*t,pz=a.z+vz*t;if(Math.hypot(px-e.x,pz-e.z)<16){P.splice(k+1,0,{x:px,z:pz});break;}}}
  const add=(x,z,rw)=>{for(let i=0;i<N.length;i++)if(Math.hypot(N[i].x-x,N[i].z-z)<5){if(rw)N[i].rw=true;return i;}N.push({x:x,z:z,e:[],rw:!!rw});return N.length-1;};
  lines.forEach((P,li)=>{let prev=-1;for(let k=0;k<P.length;k++){const a=P[k];if(k>0){const b=P[k-1],d=Math.hypot(a.x-b.x,a.z-b.z),n=Math.floor(d/45);for(let q=1;q<=n;q++){const t=q/(n+1),i=add(b.x+(a.x-b.x)*t,b.z+(a.z-b.z)*t,li===0);if(prev>=0&&prev!==i){const dd=Math.hypot(N[i].x-N[prev].x,N[i].z-N[prev].z);N[i].e.push([prev,dd]);N[prev].e.push([i,dd]);}prev=i;}}
      const i=add(a.x,a.z,li===0);if(prev>=0&&prev!==i){const dd=Math.hypot(N[i].x-N[prev].x,N[i].z-N[prev].z);N[i].e.push([prev,dd]);N[prev].e.push([i,dd]);}prev=i;}});
  F.gr=N;F.grN=POI2.ln.length;return N;
}
/* шлях по графу від точки до точки (обидві прив'язуються до найближчого вузла); немає зв'язку — навпростець */
function afltPath(F,from,to){
  const N=afltGraph(F),n=N.length;let a=-1,b=-1,da=1e9,db=1e9;for(let i=0;i<n;i++){const d1=Math.hypot(N[i].x-from.x,N[i].z-from.z),d2=Math.hypot(N[i].x-to.x,N[i].z-to.z);if(d1<da){da=d1;a=i;}if(d2<db){db=d2;b=i;}}
  if(a<0||b<0||da>500||db>500){AFLT.stat.direct++;return [to];}
  const D=new Float64Array(n).fill(1e12),pv=new Int32Array(n).fill(-1),done=new Uint8Array(n);D[a]=0;
  for(;;){let u=-1,m=1e12;for(let i=0;i<n;i++)if(!done[i]&&D[i]<m){m=D[i];u=i;}if(u<0||u===b)break;done[u]=1;for(const e of N[u].e)if(D[u]+e[1]<D[e[0]]){D[e[0]]=D[u]+e[1];pv[e[0]]=u;}}
  if(D[b]>=1e12){AFLT.stat.direct++;return [to];}
  const P=[];for(let u=b;u>=0;u=pv[u])P.push({x:N[u].x,z:N[u].z});P.reverse();if(P.length>1&&Math.hypot(P[0].x-from.x,P[0].z-from.z)<Math.hypot(P[1].x-from.x,P[1].z-from.z)*.4)P.shift();
  if(Math.hypot(P[P.length-1].x-to.x,P[P.length-1].z-to.z)>3)P.push(to);AFLT.stat.path++;return P;
}
/* ── звук ── */
function afltPropBuf(){return typeof x41Buf==='function'?x41Buf('tatprop',2,(a,sr,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/sr,ph=(t*82)%1,v=Math.random()*2-1;l+=(v-l)*.12;
    a[i]=(ph<.5?1-ph*4:-3+ph*4)*.5+Math.sin(6.2832*41*t)*.45+Math.sin(6.2832*164*t)*.2+Math.sin(6.2832*246*t+1)*.1+l*.5*(1+.5*Math.sin(6.2832*82*t));}}):null;}
function afltSnd(G,h){
  const S=h.T.sn;if(!S)return;if(!h.snd){if(window.__SALT_PAUSE||typeof x41Play!=='function'||!(h.thr>.02))return;const b=S.prop?afltPropBuf():(typeof jet2Buf==='function'?jet2Buf():null);if(!b)return;
    const q=x41Play(b,{loop:true,gain:0,pos:h.pos,ref:S.ref,roll:1});if(q)h.snd={q:q,k:S.k*(.96+Math.random()*.08)};return;}
  try{const q=h.snd.q,c=q.g.context,cam=G.camera.position,p=h.pos,dx=p.x-cam.x,dy=p.y-cam.y,dz=p.z-cam.z,d=Math.hypot(dx,dy,dz)||1,vr=(h.vel.x*dx+h.vel.y*dy+h.vel.z*dz)/d,P=q.out;
    if(P&&P.positionX){P.positionX.setTargetAtTime(p.x,c.currentTime,.05);P.positionY.setTargetAtTime(p.y,c.currentTime,.05);P.positionZ.setTargetAtTime(p.z,c.currentTime,.05);}
    q.src.playbackRate.setTargetAtTime(h.snd.k*(.55+.45*h.thr)*Math.max(.62,Math.min(1.5,343/(343+vr))),c.currentTime,.12);q.g.gain.setTargetAtTime(window.__SALT_PAUSE?0:S.g*(.2+.8*h.thr),c.currentTime,.3);}catch(e){}
}
function afltSndOff(h){const s=h.snd;if(!s)return;h.snd=null;try{const c=s.q.g.context;s.q.g.gain.setTargetAtTime(0,c.currentTime,.25);setTimeout(()=>{try{s.q.src.stop();}catch(e){}},1100);}catch(e){}}
/* ── борт у русі ── */
function afltMake(G,id,pos,yaw,o){
  const T=G.THREE,TY=ATYPE[id];o=o||{};if(!TY||!TMOD.m[id])return null;const heli=TY.cls==='heli';let A,M;
  if(heli){M=tmodHeli(T,id);if(!M)return null;A=M.A;}else{A=tmodAir(T,id);if(!A)return null;M={g:A.g};}
  const g=A.g;g.position.copy(pos);g.rotation.set(0,yaw,0);G.scene.add(g);
  const h={M:M,A:A,id:id,T:TY,heli:heli,kind:'bh',side:o.side||TY.side,pos:g.position,vel:new T.Vector3(),u:new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)),w:new T.Vector3(Math.sin(yaw),0,Math.cos(yaw)),spd:0,yaw:yaw,pitch:0,bank:0,face:yaw,
    st:'air',t:0,hp:o.hp||TY.hp,hp0:TY.hp,dead:false,gone:false,boxes:A.M.box||[],big:TY.cls==='liner',rad:Math.max(A.M.L,A.M.W)/2+6,thr:0,gk:0,flareT:0,land:null,life:1e9,uid:++AFLT.id,
    vd:new T.Vector3(),acc:new T.Vector3(),pv:new T.Vector3(),spin:0,ph:Math.random()*6.283,wT:0,snd:null,fl:0,gy:null};
  h.onHit=(a,pt,src)=>{if(h.side==='civ'&&src==='player')afltSay('Це цивільний борт — не стріляй!',2.4);};
  h.onDown=()=>{AFLT.stat.down++;if(h.side==='civ'){AFLT.stat.downCiv++;afltSay(TY.cls==='liner'?'Пасажирський лайнер підбито… Це цивільні!':'Цивільний літак падає!',3.4,true);}
    else if(h.side==='enemy'){afltSay('Ворожий '+TY.nm+' '+TY.n+' збито!',3.2,true);try{sfx('taskOk',null,.6,1.1);}catch(e){}}else afltSay('Наш '+TY.n+' збито…',3.2,true);if(h.cbDown)try{h.cbDown(h);}catch(e){}};
  h.onManpad=()=>{h.brk=X43.t;};
  AFLT.list.push(h);AFLT.stat.by[id]=(AFLT.stat.by[id]||0)+1;return h;
}
function afltDrop(G,h){
  afltSndOff(h);if(h.heli)try{x42SndOff(h);}catch(e){}try{G.scene.remove(h.M.g);}catch(e){}h.gone=true;const i=AFLT.list.indexOf(h);if(i>=0)AFLT.list.splice(i,1);
  if(h.home&&!h.parked){const s=h.home;if(h.dead||h.st==='down'){try{ABASE.dead.add(s.k);abaseBack(s,h.side,0,true);}catch(e){}}else AFLT.away.push({s:s,side:h.side,id:h.id,hp:h.hp,t:X43.t+AFLT.cfg.away[0]+Math.random()*(AFLT.cfg.away[1]-AFLT.cfg.away[0])});}
}
function afltGear(h,dt,want){const sp=1/(h.big?8:4.5);if(h.gk<want)h.gk=Math.min(want,h.gk+dt*sp);else if(h.gk>want)h.gk=Math.max(want,h.gk-dt*sp);else return;tmodGear(h.A,h.gk);}
function afltFlap(h,dt,want){if(Math.abs(h.fl-want)<1e-3)return;h.fl+=Math.max(-dt*.12,Math.min(dt*.12,want-h.fl));tmodSurf(h.A,{flap:h.fl});}
/* вільний політ: вектор швидкості повертає до h.w не швидше, ніж дозволяє перевантаження типу; крен — від кутової швидкості */
function afltFly(h,dt,vWant,gLim,minAgl){
  const u=h.u,w=h.w,p=h.pos;
  /* ціль позаду: розворот у горизонті (віраж убік цілі), а не через вертикаль — інакше напрям проходить крізь нуль і борт ставить свічку чи пікірує */
  if(u.x*w.x+u.y*w.y+u.z*w.z<-.15){const sd=u.z*w.x-u.x*w.z>=0?1:-1,hl=Math.hypot(u.x,u.z)||1,wy=Math.max(-.12,Math.min(.15,w.y));w.set(u.z/hl*sd+u.x/hl*.25,wy,-u.x/hl*sd+u.z/hl*.25);}
  if(minAgl>0){let gy=saltH(p.x,p.z);try{gy=Math.max(gy,saltH(p.x+u.x*h.spd*2.5,p.z+u.z*h.spd*2.5));}catch(e){}if(p.y<gy+minAgl)w.y=Math.max(w.y,.25+(gy+minAgl-p.y)*.01);}w.normalize();
  const y0=Math.atan2(u.x,u.z),dot=Math.max(-1,Math.min(1,u.x*w.x+u.y*w.y+u.z*w.z)),ang=Math.acos(dot),wm=Math.min(.8,(gLim||h.T.g)*9.8/Math.max(h.spd,40))*dt;
  if(ang>1e-4){const k=Math.min(1,wm/ang);u.x+=(w.x-u.x)*k;u.y+=(w.y-u.y)*k;u.z+=(w.z-u.z)*k;u.normalize();}
  h.spd+=(vWant-h.spd)*Math.min(1,dt*.4);h.vel.copy(u).multiplyScalar(h.spd);p.addScaledVector(h.vel,dt);
  const y1=Math.atan2(u.x,u.z),rate=(((y1-y0+9.4248)%6.2832)-3.1416)/Math.max(dt,1e-3),bT=Math.max(-1.25,Math.min(1.25,-Math.atan(rate*h.spd/9.8)))*(h.big?.55:1);
  h.bank+=(bT-h.bank)*Math.min(1,dt*(h.big?1.2:3));h.yaw=y1;h.pitch=Math.asin(Math.max(-1,Math.min(1,u.y)))+(h.aoa||0);h.M.g.rotation.set(-h.pitch,y1,h.bank);
}
function afltAim(h,x,y,z){h.w.set(x-h.pos.x,y-h.pos.y,z-h.pos.z).normalize();}
/* рух по землі до точки: повертає true, коли доїхав. Різкий поворот — майже на місці */
function afltTaxi(h,dt,tx,tz,vmax,stopAt){
  const p=h.pos,dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);if(d<(stopAt||2.5))return true;const want=Math.atan2(dx,dz);let dy=((want-h.yaw+9.4248)%6.2832)-3.1416;
  const sharp=Math.abs(dy)>.5,vt=sharp?2.2:Math.min(vmax,Math.max(2.5,d*.6));h.spd+=Math.max(-3*dt,Math.min(1.6*dt,vt-h.spd));h.yaw+=Math.max(-.55*dt,Math.min(.55*dt,dy));
  p.x+=Math.sin(h.yaw)*h.spd*dt;p.z+=Math.cos(h.yaw)*h.spd*dt;afltGround(h,dt);h.vel.set(Math.sin(h.yaw)*h.spd,0,Math.cos(h.yaw)*h.spd);return false;
}
function afltGround(h,dt){const y=saltY(h.pos.x,h.pos.z)+.04;h.gy=h.gy==null?y:h.gy+(y-h.gy)*Math.min(1,dt*6);h.pos.y=h.gy;h.pitch+=(0-h.pitch)*Math.min(1,dt*3);h.bank+=(0-h.bank)*Math.min(1,dt*4);h.M.g.rotation.set(-h.pitch,h.yaw,h.bank);}
/* ── виліт зі стоянки ── */
function afltDepart(G,o,plan,ai){
  const TY=ATYPE[o.id];if(!TY||!TMOD.m[o.id])return null;const heli=TY.cls==='heli',s=o.s,x=s.x-SALT.ox,z=s.z-SALT.oz;let F=null;
  if(!heli){F=afltNearField(x,z,1500,TY.rwy*.75);if(!F)return null;}
  const tk=abaseTake(o);if(!tk)return null;const T=G.THREE,h=afltMake(G,o.id,new T.Vector3(x,saltY(x,z)+.04,z),s.yaw,{side:tk.side,hp:tk.hp});if(!h){abaseBack(s,tk.side,tk.hp);return null;}
  if(s.yaw0==null)s.yaw0=s.yaw;h.home=s;h.F=F;h.plan=plan||'away';h.ai=ai||null;h.land={st:'ground'};h.st='start';h.t=0;h.startT=heli?9:5+Math.random()*3;AFLT.stat.dep++;if(heli)AFLT.stat.heli++;
  if(!heli){const fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),da=Math.hypot(F.a.x-x,F.a.z-z),db=Math.hypot(F.b.x-x,F.b.z-z),fromA=F.act>0,E=fromA?F.a:F.b,sg=fromA?1:-1;h.dir={x:F.ux*sg,z:F.uz*sg};
    const lu={x:E.x+h.dir.x*(18+TY.r),z:E.z+h.dir.z*(18+TY.r)},p0={x:x+fx*(TY.r+7),z:z+fz*(TY.r+7)};h.path=[p0].concat(afltPath(F,p0,lu));h.pi=0;h.lu=lu;tmodGear(h.A,0);}
  else tmodGear(h.A,0);
  return h;
}
/* ── посадка: борт з'являється на продовженні осі смуги ── */
function afltArrive(G,id,F,s,side,o){
  const T=G.THREE,TY=ATYPE[id];o=o||{};if(!TY||!TMOD.m[id]||!F)return null;const fromA=o.fromA!=null?o.fromA:F.act>0,E=fromA?F.a:F.b,sg=fromA?1:-1,dir={x:F.ux*sg,z:F.uz*sg},civ=TY.side==='civ',gs=civ?AFLT.cfg.gs.civ:AFLT.cfg.gs.mil;
  const aimD=TY.cls==='liner'?280:TY.cls==='light'?60:130,aim={x:E.x+dir.x*aimD,z:E.z+dir.z*aimD},D=o.D||AFLT.cfg.spawnD,ay=saltY(aim.x,aim.z),pos=new T.Vector3(aim.x-dir.x*D,ay+D*Math.tan(gs),aim.z-dir.z*D);
  const h=afltMake(G,id,pos,Math.atan2(dir.x,dir.z),{side:side,hp:o.hp});if(!h)return null;h.F=F;h.dir=dir;h.aim=aim;h.aimY=ay;h.gs=gs;h.home=s||null;h.st='appr';h.spd=TY.va*1.25;h.u.set(dir.x,-Math.sin(gs),dir.z).normalize();h.thr=.45;
  h.gk=1;tmodGear(h.A,1);AFLT.stat.arr++;return h;
}
/* ── проліт: маршрут із точок ── */
function afltFlyby(G,id,ref,o){
  const T=G.THREE,TY=ATYPE[id];o=o||{};if(!TY||!TMOD.m[id])return null;const a=o.a!=null?o.a:Math.random()*6.283,D=o.D||3000,off=o.off!=null?o.off:(Math.random()<.5?-1:1)*(150+Math.random()*500),g0=saltH(ref.x,ref.z),alt=g0+TY.alt[0]+Math.random()*(TY.alt[1]-TY.alt[0]);
  const dx=-Math.cos(a),dz=-Math.sin(a),px=-dz,pz=dx,sx=ref.x+Math.cos(a)*D+px*off,sz=ref.z+Math.sin(a)*D+pz*off,L=[];
  const n=o.n||(TY.cls==='liner'||TY.cls==='light'?1:2);
  for(let i=0;i<n;i++){const bx=sx-dx*i*70+px*i*55,bz=sz-dz*i*70+pz*i*55,yaw=Math.atan2(dx,dz),pos=new T.Vector3(bx,alt+i*12,bz),h=afltMake(G,id,pos,yaw,{side:o.side});if(!h)break;
    h.gk=1;tmodGear(h.A,1);h.spd=TY.vc;h.thr=.7;h.st='air';h.route=[{x:bx+dx*D*2.1,z:bz+dz*D*2.1,y:alt+i*12}];h.ri=0;h.lead=L[0]||null;if(h.heli){h.spin=20;h.agl=TY.alt[0]+Math.random()*(TY.alt[1]-TY.alt[0]);h.vel.set(dx*TY.vc,0,dz*TY.vc);}L.push(h);}
  if(L.length){AFLT.stat.fly++;}return L;
}
/* ── підбитий: падає, вибухає, лишає обгорілий корпус ── */
function afltFall(G,h,dt){
  const p=h.pos,gy=saltH(p.x,p.z);if(!h.fall){h.fall=true;afltSndOff(h);if(h.heli)try{x42SndOff(h);}catch(e){}h.land=null;if(p.y<gy+1.5){h.vel.multiplyScalar(.4);}}
  h.vel.y-=9.8*dt*(h.big?.6:1);h.vel.x*=1-dt*.12;h.vel.z*=1-dt*.12;p.addScaledVector(h.vel,dt);h.bank+=dt*(h.big?.35:1.9);h.pitch-=dt*.22;h.M.g.rotation.set(-h.pitch,h.yaw,h.bank);
  if((h.smT=(h.smT||0)-dt)<=0){h.smT=.06;try{G.fx.smoke(p.clone(),{size:h.big?7:3,life:3.4,rise:.5,count:1,color:0x1e1b18,alpha:.65});if(Math.random()<.3)G.fx.sparks(p.clone(),new G.THREE.Vector3(0,1,0),6);}catch(e){}}
  if(p.y>gy+.6)return;p.y=gy;h.dead=true;const at=p.clone();
  try{if(typeof warMslBoom==='function')warMslBoom({kind:'cruise',pos:at.clone(),own:false},false);else{G.fx.explosion(at,4);saltBlast(at,10,200);}if(h.big)for(let k=0;k<3;k++){const q=at.clone();q.x+=(Math.random()-.5)*40;q.z+=(Math.random()-.5)*40;G.fx.explosion(q,4.5);saltBlast(q,12,160);}}catch(e){}
  try{const MS=SALT.res.misc;if(MS&&MS.burn)h.M.g.traverse(q=>{if(q.isMesh)q.material=MS.burn;});if(h.heli){h.M.disc.visible=h.M.td.visible=false;}h.M.g.rotation.set(.06,h.yaw,.2);h.M.g.position.y=gy-(h.big?1.2:.3);}catch(e){}
  (SALT.smokeAt||(SALT.smokeAt=[])).push({x:at.x,y:at.y+1,z:at.z,ck:null,sz:h.big?6:3,life:6,rise:3,t0:typeof WAR!=='undefined'?WAR.t:0});h.wreckT=75;
}
/* чи зайнята смуга кимось іншим (вирівнявся, розбігається, на глісаді, сідає, біжить по смузі) */
function afltBusy(F,me,strict){
  for(const h of AFLT.list){if(h===me||h.F!==F||h.dead||h.gone)continue;const s=h.st;if(s==='line'&&h.ready||s==='roll'||s==='flare'||s==='rollout'||(s==='climb'&&h.t<7)||(s==='appr'&&(strict||h.sAim<1600)))return true;if(strict&&(s==='taxi'||s==='line'||s==='start'||s==='taxiin'))return true;}
  return false;
}
function afltLeft(h){return {x:h.dir.z,z:-h.dir.x};}
/* вихід на посадку з повітря: ворота на осі смуги, далі глісада */
function afltToFinal(h,fromA){
  const F=h.F,TY=h.T;if(!F)return false;if(fromA==null)fromA=F.act>0;
  const E=fromA?F.a:F.b,sg=fromA?1:-1,dir={x:F.ux*sg,z:F.uz*sg},civ=TY.side==='civ',gs=civ?AFLT.cfg.gs.civ:AFLT.cfg.gs.mil,aimD=TY.cls==='liner'?280:TY.cls==='light'?60:130;
  h.dir=dir;h.aim={x:E.x+dir.x*aimD,z:E.z+dir.z*aimD};h.aimY=saltY(h.aim.x,h.aim.z);h.gs=gs;const g1=TY.cls==='light'?1300:2000,g2=g1+900,yy=d=>h.aimY+d*Math.tan(gs)+8;
  h.route=[{x:h.aim.x-dir.x*g2,z:h.aim.z-dir.z*g2,y:yy(g2)},{x:h.aim.x-dir.x*g1,z:h.aim.z-dir.z*g1,y:yy(g1)}];h.ri=0;h.after='land';h.ai=null;h.st='air';h.vw=TY.va*1.3;return true;
}
function afltPlane(G,h,dt,ref){
  const TY=h.T,p=h.pos,A=h.A,s=h.st;
  if(s==='start'){h.thr+=(.2-h.thr)*Math.min(1,dt*.5);afltGround(h,dt);if(h.t>h.startT){h.st='taxi';h.t=0;}}
  else if(s==='taxi'){h.thr+=(.3-h.thr)*Math.min(1,dt);afltFlap(h,dt,TY.fl||0);const q=h.path[h.pi],last=h.pi===h.path.length-1;if(afltTaxi(h,dt,q.x,q.z,TY.vt,last?1.6:Math.max(4,TY.r*.5))){h.pi++;if(h.pi>=h.path.length){h.st='line';h.t=0;h.ready=false;}}}
  else if(s==='line'){const want=Math.atan2(h.dir.x,h.dir.z),dy=((want-h.yaw+9.4248)%6.2832)-3.1416;h.yaw+=Math.max(-.5*dt,Math.min(.5*dt,dy));h.spd*=1-Math.min(1,dt*3);afltGround(h,dt);h.thr+=(.3-h.thr)*Math.min(1,dt);
    if(Math.abs(dy)<.02){if(!h.ready){h.ready=true;h.t=0;}if(h.t>2.5&&!afltBusy(h.F,h)){h.st='roll';h.t=0;h.roll0={x:p.x,z:p.z};if(h.side==='own')afltSay('Наш '+TY.n+' злітає.',2.4);}}}
  else if(s==='roll'){h.thr+=(1-h.thr)*Math.min(1,dt*1.2);h.spd+=TY.acc*dt*Math.min(1,.3+h.t*.35);const lx=h.lu.x,lz=h.lu.z,al=(p.x-lx)*h.dir.x+(p.z-lz)*h.dir.z+h.spd*dt,run=Math.hypot(p.x-h.roll0.x,p.z-h.roll0.z);
    p.x=lx+h.dir.x*al;p.z=lz+h.dir.z*al;h.yaw=Math.atan2(h.dir.x,h.dir.z);const gy=saltY(p.x,p.z)+.04;h.gy=h.gy==null?gy:h.gy+(gy-h.gy)*Math.min(1,dt*6);p.y=h.gy;
    const rot=h.spd>=TY.vr||run>h.F.len-TY.r-60;if(rot)h.pitch=Math.min(TY.rot,h.pitch+dt*.11);h.M.g.rotation.set(-h.pitch,h.yaw,0);h.vel.set(h.dir.x*h.spd,0,h.dir.z*h.spd);
    if(rot&&h.pitch>TY.rot*.75&&(h.spd>=TY.vr*1.05||run>h.F.len-TY.r-20)){h.st='climb';h.t=0;h.land=null;h.spd=Math.max(h.spd,TY.vr);h.u.set(h.dir.x,.05,h.dir.z).normalize();h.aoa=TY.rot*.55;AFLT.stat.off++;}}
  else if(s==='climb'){h.thr=1;const c=Math.cos(TY.cl),sn=Math.sin(TY.cl);h.w.set(h.dir.x*c,sn,h.dir.z*c);h.aoa=Math.max(.03,(h.aoa||0)-dt*.02);afltFly(h,dt,Math.max(TY.vr*1.25,TY.vc*.8),2.2,0);if(h.t>2.5)afltGear(h,dt,1);if(h.t>7)afltFlap(h,dt,0);
    const agl=p.y-saltH(p.x,p.z);if(agl>(h.big?240:TY.cls==='light'?120:150)){h.st='air';h.t=0;h.aoa=.02;
      if(h.plan==='circuit'){const L=afltLeft(h),F=h.F,alt=saltY(h.lu.x,h.lu.z)+230,E0=h.lu,e1={x:E0.x+h.dir.x*(F.len+500),z:E0.z+h.dir.z*(F.len+500)};
        h.route=[{x:e1.x+L.x*450,z:e1.z+L.z*450,y:alt},{x:e1.x+L.x*900-h.dir.x*300,z:e1.z+L.z*900-h.dir.z*300,y:alt},{x:E0.x-h.dir.x*1500+L.x*900,z:E0.z-h.dir.z*1500+L.z*900,y:alt-40},{x:E0.x-h.dir.x*2000+L.x*350,z:E0.z-h.dir.z*2000+L.z*350,y:alt-80}];h.ri=0;h.after='final';h.vw=TY.vc;h.circDir={x:h.dir.x,z:h.dir.z};AFLT.stat.circ++;}
      else if(h.plan==='mission'&&h.ai){h.route=null;}
      else{const a=Math.atan2(h.dir.x,h.dir.z)+(Math.random()-.5)*1.2,far=4200;h.route=[{x:p.x+Math.sin(a)*far,z:p.z+Math.cos(a)*far,y:saltH(p.x,p.z)+TY.alt[0]+Math.random()*(TY.alt[1]-TY.alt[0])}];h.ri=0;h.after='out';h.vw=TY.vc;}}}
  else if(s==='air'){h.thr+=(.75-h.thr)*Math.min(1,dt);afltGear(h,dt,1);afltFlap(h,dt,0);
    if(h.rtb&&!h.rtbDone){h.rtbDone=true;h.ai=null;const ok=h.home&&h.F&&!h.dead&&abaseChunk(h.home);if(!(ok&&afltToFinal(h))){h.route=[{x:p.x+h.u.x*5000,z:p.z+h.u.z*5000,y:p.y+150}];h.ri=0;h.after='out';}}
    if(h.ai){try{h.ai(G,h,dt);}catch(e){h.ai=null;saltFeatFail('aatk',e);}afltFly(h,dt,h.vw||TY.vc,h.gl||TY.g,h.minAgl==null?70:h.minAgl);}
    else if(h.route&&h.ri<h.route.length){const q=h.route[h.ri],d=Math.hypot(q.x-p.x,q.z-p.z);afltAim(h,q.x,q.y,q.z);h.w.y=Math.max(-.25,Math.min(.3,h.w.y));afltFly(h,dt,h.vw||TY.vc,Math.min(TY.g,3),60);if(d<Math.max(170,h.spd*2.2))h.ri++;}
    else{const af=h.after;h.after=null;if(af==='final'){afltToFinal(h,h.F.act>0);}
      else if(af==='land'){h.st='appr';h.t=0;h.sAim=9999;}else{h.st='out';h.t=0;}}}
  else if(s==='out'){h.w.set(h.u.x,Math.max(0,.04-h.u.y),h.u.z);afltFly(h,dt,TY.vc,2,80);if(Math.hypot(p.x-ref.x,p.z-ref.z)>AFLT.cfg.outD){AFLT.stat.left++;afltDrop(G,h);return;}}
  else if(s==='appr'){const sA=(h.aim.x-p.x)*h.dir.x+(h.aim.z-p.z)*h.dir.z;h.sAim=sA;const lead=Math.max(110,h.spd*2.4),s2=Math.max(0,sA-lead),tx=h.aim.x-h.dir.x*s2,tz=h.aim.z-h.dir.z*s2,ty=h.aimY+s2*Math.tan(h.gs)+1.5;
    afltAim(h,tx,ty,tz);h.thr+=(.35-h.thr)*Math.min(1,dt);h.aoa=.05;afltFly(h,dt,sA>1000?TY.va*1.2:TY.va,2.4,0);if(sA<1900)afltGear(h,dt,0);if(sA<1500)afltFlap(h,dt,(TY.fl||0)*2.2);if(sA<1300&&!h.land)h.land={st:'final'};
    const agl=p.y-saltY(p.x,p.z);if((agl<4+TY.r*.14&&sA<420)||sA<-30){h.st='flare';h.t=0;h.gy=null;}
    if(sA<1300&&sA>600&&afltBusyRwy(h)){h.st='air';h.land=null;h.route=[{x:p.x+h.dir.x*2200,z:p.z+h.dir.z*2200,y:p.y+260}];h.ri=0;h.after='out';h.vw=TY.vc;afltSay(TY.n+' іде на друге коло — смуга зайнята.',2.6);}}
  else if(s==='flare'){const gy=saltY(p.x,p.z)+.04,ht=p.y-gy;h.spd+=(TY.va*.9-h.spd)*Math.min(1,dt*.5);const e=(p.x-h.aim.x)*h.dir.z-(p.z-h.aim.z)*h.dir.x,k=Math.min(1,dt*1.5);p.x-=h.dir.z*e*k;p.z+=h.dir.x*e*k;
    p.x+=h.dir.x*h.spd*dt;p.z+=h.dir.z*h.spd*dt;p.y-=Math.max(.5,ht*.9)*dt;h.yaw=Math.atan2(h.dir.x,h.dir.z);h.pitch+=(.075-h.pitch)*Math.min(1,dt*1.5);h.bank*=1-Math.min(1,dt*3);h.M.g.rotation.set(-h.pitch,h.yaw,h.bank);h.vel.set(h.dir.x*h.spd,-.6,h.dir.z*h.spd);h.thr+=(.15-h.thr)*Math.min(1,dt*2);
    if(p.y-gy<.1){h.st='rollout';h.t=0;h.gy=gy;h.land={st:'ground'};AFLT.stat.land++;try{const q=p.clone();G.fx.smoke(q,{size:1.6+TY.r*.08,life:1.4,rise:.5,count:3,color:0xd9d6cf,alpha:.4});}catch(e){}tmodSurf(A,{spoil:.85});}}
  else if(s==='rollout'){h.thr+=(.12-h.thr)*Math.min(1,dt*2);const F=h.F,ea=(F.a.x-p.x)*h.dir.x+(F.a.z-p.z)*h.dir.z,eb=(F.b.x-p.x)*h.dir.x+(F.b.z-p.z)*h.dir.z,rem=Math.max(ea,eb)-50,bk=Math.min(TY.brk*2.2,Math.max(TY.brk,h.spd*h.spd/(2*Math.max(rem,25))));h.spd=Math.max(TY.vt,h.spd-bk*dt);p.x+=h.dir.x*h.spd*dt;p.z+=h.dir.z*h.spd*dt;h.yaw=Math.atan2(h.dir.x,h.dir.z);afltGround(h,dt);h.vel.set(h.dir.x*h.spd,0,h.dir.z*h.spd);   // смуга коротшає — гальмує сильніше (до 2,2×)
    if(h.spd<=TY.vt+.01){tmodSurf(A,{spoil:0});const sp=h.home;if(sp&&abaseChunk(sp)){const sx=sp.x-SALT.ox,sz=sp.z-SALT.oz,fx=Math.sin(sp.yaw),fz=Math.cos(sp.yaw),p0={x:sx+fx*(TY.r+7),z:sz+fz*(TY.r+7)};h.path=afltPath(h.F,{x:p.x,z:p.z},p0).concat([{x:sx,z:sz}]);h.pi=0;h.st='taxiin';h.t=0;}
      else{h.st='taxiin';h.path=[{x:p.x+h.dir.x*60,z:p.z+h.dir.z*60}];h.pi=0;h.noSpot=true;}}}
  else if(s==='taxiin'){h.thr+=(.25-h.thr)*Math.min(1,dt);afltFlap(h,dt,0);const q=h.path[h.pi],last=h.pi===h.path.length-1;if(afltTaxi(h,dt,q.x,q.z,TY.vt,last?1.2:Math.max(4,TY.r*.5))){h.pi++;if(h.pi>=h.path.length){h.st='shut';h.t=0;}}}
  else if(s==='shut'){h.spd=0;h.vel.set(0,0,0);const sp=h.home,want=sp&&!h.noSpot&&sp.yaw0!=null?sp.yaw0:h.yaw,dy=((want-h.yaw+9.4248)%6.2832)-3.1416;   // розворот на місці носом туди, куди стояв до вильоту
    if(Math.abs(dy)>.02){h.yaw+=Math.max(-.45*dt,Math.min(.45*dt,dy));h.t=0;}afltGround(h,dt);h.thr=Math.max(0,h.thr-dt*.08);
    if(h.t>4.5){if(sp&&!h.noSpot){sp.yaw=h.yaw;sp.x=p.x+SALT.ox;sp.z=p.z+SALT.oz;h.parked=true;try{abaseBack(sp,h.side,h.hp);}catch(e){}AFLT.stat.park++;}afltDrop(G,h);return;}}
  /* гвинт і вентилятори двигунів, керма */
  if(A.spin.length)tmodSpin(A,dt,TY.sn&&TY.sn.prop?8+h.thr*46:5+h.thr*38);
  if(A.elev.length||A.stab.length)tmodSurf(A,{elev:(s==='roll'||s==='flare'||s==='climb')?-.16*Math.min(1,Math.max(0,h.pitch)/Math.max(.05,TY.rot)):0,roll:h.bank*.1});
  afltSnd(G,h);
}
function afltBusyRwy(h){for(const o of AFLT.list){if(o===h||o.F!==h.F||o.dead||o.gone)continue;if(o.st==='roll'||o.st==='rollout'||o.st==='flare'||(o.st==='line'&&o.ready))return true;}return false;}
/* Мі-24: по-вертолітному */
function afltHeli(G,h,dt,ref){
  const p=h.pos,vd=h.vd,TY=h.T,s=h.st;let agl=h.agl||70,amax=5,spin=20;
  if(s==='start'){spin=20;h.M.g.rotation.set(0,h.yaw,0);if(h.t>h.startT){h.st='lift';h.t=0;h.land={st:'lift'};}}
  else if(s==='lift'){vd.set(0,3.2,0);h.face=h.yaw;x42HeliFly(h,dt,3,3);if(p.y>saltH(p.x,p.z)+16){h.st='air';h.t=0;h.land=null;h.agl=TY.alt[0]+Math.random()*(TY.alt[1]-TY.alt[0]);
      if(!(h.plan==='mission'&&h.ai)){const a=Math.random()*6.283;h.route=[{x:p.x+Math.sin(a)*4200,z:p.z+Math.cos(a)*4200}];h.ri=0;h.after='out';}}}
  else if(s==='air'||s==='out'){
    if(h.rtb&&!h.rtbDone){h.rtbDone=true;h.ai=null;if(h.home&&abaseChunk(h.home)){h.st='rtb';h.t=0;}else{h.route=[{x:p.x+Math.sin(h.yaw)*5000,z:p.z+Math.cos(h.yaw)*5000}];h.ri=0;h.after='out';}}
    if(h.ai){try{h.ai(G,h,dt);}catch(e){h.ai=null;saltFeatFail('aatk',e);}agl=h.agl||agl;amax=h.amax||6;}
    else if(h.route&&h.ri<h.route.length){const q=h.route[h.ri],dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz)||1;let ox=0,oz=0;if(h.lead&&!h.lead.gone&&!h.lead.dead){const L=h.lead;ox=(L.pos.x-Math.sin(L.yaw)*70+Math.cos(L.yaw)*45-p.x)*.2;oz=(L.pos.z-Math.cos(L.yaw)*70-Math.sin(L.yaw)*45-p.z)*.2;}
      vd.set(dx/d*TY.vc+ox,0,dz/d*TY.vc+oz);if(d<200)h.ri++;}
    else{if(h.st!=='out'){h.st='out';h.t=0;}vd.set(Math.sin(h.yaw)*TY.vc,0,Math.cos(h.yaw)*TY.vc);agl=150;}
    if(h.st==='out'&&Math.hypot(p.x-ref.x,p.z-ref.z)>AFLT.cfg.outD){AFLT.stat.left++;afltDrop(G,h);return;}
    if(h.brk&&X43.t-h.brk<4){const fx=Math.sin(h.yaw+1.2),fz=Math.cos(h.yaw+1.2);vd.set(fx*TY.vc,0,fz*TY.vc);agl+=30;amax=8;}
    const fl=x42FloorC(h,dt);vd.y=Math.max(-6,Math.min(8,(fl+agl-p.y)*.4));x42HeliFly(h,dt,amax,3.2);afltGear(h,dt,p.y-fl>14?1:0);}
  else if(s==='rtb'){const sp=h.home,sx=sp.x-SALT.ox,sz=sp.z-SALT.oz,dx=sx-p.x,dz=sz-p.z,d=Math.hypot(dx,dz)||1,v=Math.min(TY.vc,Math.max(3,d*.22));vd.set(dx/d*v,0,dz/d*v);const fl=x42FloorC(h,dt);vd.y=Math.max(-5,Math.min(6,(fl+Math.min(50,18+d*.12)-p.y)*.4));x42HeliFly(h,dt,5,3);
    if(d<60)afltGear(h,dt,0);if(d<9&&Math.hypot(h.vel.x,h.vel.z)<4){h.st='desc';h.t=0;h.land={st:'final'};h.face=sp.yaw;}}
  else if(s==='desc'){const sp=h.home,sx=sp.x-SALT.ox,sz=sp.z-SALT.oz,gy=saltY(sx,sz)+.05;vd.set((sx-p.x)*.6,-Math.max(.6,Math.min(2.4,(p.y-gy)*.5)),(sz-p.z)*.6);x42HeliFly(h,dt,3,3);afltGear(h,dt,0);
    if(p.y<=gy+.06){p.y=gy;h.st='shut';h.t=0;h.land={st:'ground'};h.vel.set(0,0,0);h.M.g.rotation.set(0,h.yaw,0);AFLT.stat.land++;}}
  else if(s==='shut'){spin=0;if(h.t>9){const sp=h.home;sp.yaw=h.yaw;h.parked=true;try{abaseBack(sp,h.side,h.hp);}catch(e){}AFLT.stat.park++;afltDrop(G,h);return;}}
  x42HeliSpin(h,dt,spin);try{x42Snd(h,G);}catch(e){}
}
function afltTarget(h){
  const v=new SALT.G.THREE.Vector3();return {kind:h.heli?'heli':'jet',ref:h,pos:()=>v.set(h.pos.x,h.pos.y+1.5,h.pos.z),vel:()=>h.vel,alive:()=>!h.dead&&!h.gone&&h.st!=='down',
    decoy:()=>{if(h.flareT>X43.t&&Math.random()<.6){try{HELX.stat.decoy++;}catch(e){}return true;}return false;},
    hit:(at)=>{x42Hit(h,h.big?900:h.heli?460:520,at);if(h.side==='enemy')afltSay('Є влучання у ворожий '+h.T.n+'!',2.6,true);else if(h.side==='own')afltSay('У наш '+h.T.n+' влучили!',2.6,true);}};
}
/* розклад: виліт, повернення, проліт */
function afltPlan(G,dt,ref){
  const C=AFLT.cfg,rnd=a=>a[0]+Math.random()*(a[1]-a[0]),act=AFLT.list.filter(h=>!h.dead&&h.st!=='down').length,cap=afltCap(),k=(SALT.lite?1.3:1);
  if((AFLT.depT-=dt)<=0){AFLT.depT=rnd(C.dep)*k;if(act<cap&&typeof ABASE!=='undefined'&&x43On('abase')){const L=ABASE.list.filter(o=>!o.e.dead&&TMOD.m[o.id]&&Math.hypot(o.g.position.x-ref.x,o.g.position.z-ref.z)<C.R&&!(o.side==='enemy'&&(typeof SALT_RULES!=='undefined'&&SALT_RULES.enemies===0)));
      if(L.length){const o=L[(Math.random()*L.length)|0],TY=ATYPE[o.id],F=TY.cls==='heli'?null:afltNearField(o.g.position.x,o.g.position.z,1500,TY.rwy*.75);
        if(TY.cls==='heli'||(F&&!afltBusy(F,null,true))){const h=afltDepart(G,o,TY.cls==='light'&&Math.random()<.7?'circuit':'away');if(h&&h.side!=='enemy')afltSay(h.side==='civ'?TY.n+' запускає двигун — готується до вильоту.':'Наш '+TY.n+' запускає двигуни.',2.6);}else AFLT.depT=20;}}}
  if((AFLT.arrT-=dt)<=0){AFLT.arrT=rnd(C.arr)*k;if(act<cap){for(let i=0;i<AFLT.away.length;i++){const a=AFLT.away[i],s=a.s;if(a.t>X43.t||!tmodNeed(a.id))continue;const x=s.x-SALT.ox,z=s.z-SALT.oz;if(Math.hypot(x-ref.x,z-ref.z)>C.R||!abaseChunk(s)||ABASE.dead.has(s.k))continue;
        const TY=ATYPE[a.id];let h=null;if(TY.cls==='heli'){const an=Math.random()*6.283,L=afltFlyby(G,a.id,{x:x,z:z},{a:an,D:2400,off:0,n:1,side:a.side});h=L&&L[0];if(h){h.home=s;h.route=null;h.st='rtb';h.hp=a.hp;}}
        else{const F=afltNearField(x,z,1500,TY.rwy*.75);if(!F||afltBusy(F,null,true)){AFLT.arrT=25;break;}h=afltArrive(G,a.id,F,s,a.side,{hp:a.hp});}
        if(h){AFLT.away.splice(i,1);if(h.side!=='enemy')afltSay((h.side==='civ'?TY.n:'Наш '+TY.n)+' заходить на посадку.',2.6);}break;}}}
  if((AFLT.flyT-=dt)<=0){AFLT.flyT=rnd(C.fly)*k;if(act<cap){const foe=!(typeof SALT_RULES!=='undefined'&&SALT_RULES.enemies===0)&&SALT_FEAT.war!==false,W=[['c172',2],['b747',1.6],['f16',1.4],['a10',1]].concat(foe?[['mig29',1],['su25',1],['mi24',1]]:[]);
      let tot=0;for(const q of W)tot+=q[1];let r=Math.random()*tot,id=W[0][0];for(const q of W){r-=q[1];if(r<=0){id=q[0];break;}}
      if(!tmodNeed(id)){AFLT.flyT=9;return;}const L=afltFlyby(G,id,ref);if(L&&L.length){const TY=ATYPE[id];if(TY.side==='enemy'){const a=Math.atan2(L[0].pos.z-ref.z,L[0].pos.x-ref.x),dir=typeof shCompass==='function'?shCompass(Math.cos(a),Math.sin(a)):'';afltSay('Увага: '+(L.length>1?'пара — ':'')+'ворожий '+TY.nm+' '+TY.n+(dir?' з '+dir:'')+', проходить район.',3.4);}}}}
}
function afltInit(G){
  try{if(typeof x42Hooks==='function')x42Hooks(G);}catch(e){}
  try{if(typeof WAR_LBL!=='undefined'){WAR_LBL.jet=WAR_LBL.jet||'літак';WAR_LBL.heli=WAR_LBL.heli||'гелікоптер';}}catch(e){}
  if(typeof x42Helis==='function'){const o=x42Helis;x42Helis=function(){const L=o.apply(this,arguments);try{if(afltOn())for(const h of AFLT.list)if(!h.dead&&!h.gone&&!h.big)L.push(h);}catch(e){}return L;};}
  /* великий лайнер: свій промінь і свій вибух (спільний гачок бере лише борти до 14 м від центру) */
  try{const T=G.THREE,Mi=new T.Matrix4(),o2=new T.Vector3(),d2=new T.Vector3(),er=G.enemies.raycast.bind(G.enemies);
    const box=(o,d,b,lim)=>{let t0=0,t1=lim;for(let k=0;k<3;k++){const ok=k===0?'x':k===1?'y':'z',iv=1/(d[ok]||1e-9);let a=(b[k]-o[ok])*iv,c=(b[k+3]-o[ok])*iv;if(a>c){const q=a;a=c;c=q;}t0=Math.max(t0,a);t1=Math.min(t1,c);if(t0>t1)return -1;}return t0;};
    G.enemies.raycast=(o,d,max)=>{let hit=er(o,d,max);if(!AFLT.list.length)return hit;let lim=hit?hit.dist:(max||300);
      for(const h of AFLT.list){if(!h.big||h.dead||h.gone||h.st==='down')continue;const p=h.pos,dx=p.x-o.x,dy=p.y+6-o.y,dz=p.z-o.z,tc=dx*d.x+dy*d.y+dz*d.z;if(tc<-h.rad||tc>lim+h.rad)continue;const qx=dx-d.x*tc,qy=dy-d.y*tc,qz=dz-d.z*tc;if(qx*qx+qy*qy+qz*qz>h.rad*h.rad)continue;
        h.M.g.updateMatrixWorld(true);Mi.copy(h.M.g.matrixWorld).invert();o2.copy(o).applyMatrix4(Mi);d2.copy(d).transformDirection(Mi);
        for(const b of h.boxes){const t=box(o2,d2,b,lim);if(t>0&&t<lim){lim=t;hit={enemy:h.px||(h.px=x42Proxy(h)),point:new T.Vector3(o.x+d.x*t,o.y+d.y*t,o.z+d.z*t),dist:t,part:'body',normal:d.clone().negate()};}}}
      return hit;};
    if(typeof saltBlast==='function'){const ob=saltBlast;saltBlast=function(at,rad,dmg){const r=ob.apply(this,arguments);try{for(const h of AFLT.list){if(!h.big||h.dead||h.gone||h.st==='down'||h.pos.distanceTo(at)>(rad||5)+h.rad)continue;const dd=x42BoxDist(h,at);if(dd<(rad||5)+1)x42Hit(h,(dmg||60)*(1-dd/((rad||5)+1)),at);}}catch(e){}return r;};}}catch(e){console.warn('aflt hooks',e);}
  if(typeof warTargets==='function'){const o=warTargets;warTargets=function(G2){const out=o.apply(this,arguments);try{if(afltOn())for(const h of AFLT.list)if(h.side==='enemy'&&!h.dead&&!h.gone&&h.st!=='down')out.push({ref:h,kind:h.heli?'heli':'jet',h:4,w:16,c:()=>WAR._c.set(h.pos.x,h.pos.y+2,h.pos.z)});}catch(e){}return out;};}
  try{if(typeof heat2Src==='function')heat2Src(add=>{if(afltOn())for(const h of AFLT.list)if(!h.dead&&h.st!=='down'&&(h.thr>.05||h.heli))add(h.M.g);});}catch(e){}
  try{(HELM.tsrc||(HELM.tsrc=[])).push(()=>{const L=[];if(afltOn())for(const h of AFLT.list)if(h.side==='enemy'&&!h.dead&&!h.gone&&h.st!=='down'&&!h.land)L.push(h._tg||(h._tg=afltTarget(h)));return L;});}catch(e){}
  if(typeof jet2Scan==='function'){const o=jet2Scan;jet2Scan=function(G2,j){let b=o.apply(this,arguments);try{if(afltOn()&&j&&j.side==='own'){let bd=b?j.pos.distanceTo(b.pos()):4600;for(const h of AFLT.list){if(h.side!=='enemy'||h.dead||h.gone||h.st==='down'||h.land||(HELM.tgd&&HELM.tgd.has(h)))continue;const d=j.pos.distanceTo(h.pos);if(d<bd){bd=d;b=h._tg||(h._tg=afltTarget(h));}}}}catch(e){}return b;};}
}
function afltStep(G,dt){
  if(!afltOn())return;const ref=typeof warRef==='function'?warRef():G.player.pos;try{if(typeof helxCore==='function')helxCore(G,dt);}catch(e){}
  if(!AFLT.boot){AFLT.boot=true;AFLT.bootT=6;}if(AFLT.bootT>0){AFLT.bootT-=dt;if(AFLT.bootT<=0){tmodLoad('civ');tmodLoad('own');if(!(typeof SALT_RULES!=='undefined'&&SALT_RULES.enemies===0))tmodLoad('foe');}return;}
  afltPlan(G,dt,ref);
  for(let i=AFLT.list.length-1;i>=0;i--){const h=AFLT.list[i];if(h.gone){AFLT.list.splice(i,1);continue;}
    if(h.dead){if((h.wreckT-=dt)<=0)afltDrop(G,h);continue;}
    if(h.st==='down'){afltFall(G,h,dt);continue;}
    h.t+=dt;if(h.retreat&&!h.rtb&&!h.land)h.rtb=true;
    /* гравець далеко, а борт ще на землі (рулить, чекає, сідає) — одразу на стоянку: під ним може вже не бути ділянки */
    if(h.land&&h.land.st==='ground'&&Math.hypot(h.pos.x-ref.x,h.pos.z-ref.z)>2000){AFLT.stat.cull=(AFLT.stat.cull||0)+1;if(h.home){h.parked=true;try{abaseBack(h.home,h.side,h.hp);}catch(e){}}afltDrop(G,h);continue;}
    if(h.heli)afltHeli(G,h,dt,ref);else afltPlane(G,h,dt,ref);}
}
x43Mod('aflt',afltInit,afltStep);
