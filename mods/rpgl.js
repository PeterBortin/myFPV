/* ===== 1148: РПГ — захват і фіксація цілі під ПКМ, самонаведення пострілу (прапорець SALT_FEAT.rpgl) =====
   Запит: «якщо вибрати гранатомет і ПКМ навести приціл на ракету/БпЛА/техніку/піхоту — маємо захват і фіксацію цілі, і міна летить чітко в ціль
   (для рухомих цілей — це ракетниця, як на FPV/крилі)». Обрано: лише РПГ (ГП-40 у грі вже немає: 3 — РПГ, 4 — граната).
   · Захват. РПГ у руках, ПКМ (приціл): ціль біля перехрестя береться в рамку — ракета, шахед, дрон, гелікоптер, літак, техніка, пускова, катер, піхота.
     Повітряні — до 1100 м, наземні — до 450 м, потрібна пряма видимість. Рамка блимає («ЗАХВАТ»), за 0,5 с на тій самій цілі — «ФІКСАЦІЯ» з тоном.
     Фіксація тримається, поки тримаєш приціл і ціль у кадрі; відпустив ПКМ — знято.
   · Постріл із фіксацією: граната не падає за балістикою, а йде на ціль з упередженням, розганяючись (по повітряних — до 260 м/с, по наземних — до 150 м/с);
     по наземній іде пологою гіркою (до 3,5 м над лінією прицілювання) й оминає горбки; підрив — поруч із ціллю. Ціль зникла — летить далі як звичайна. Без фіксації РПГ стріляє, як і раніше, за рисками прицілу.
   Лише додає: обгортки armFire (позначити постріл) і armShots (кермувати ним до штатного кроку); рамка — окремий елемент поверх прицілу (mods/rpgl.css).
   На телефоні РПГ немає (як і раніше), тож і захвату там немає. Вимкнути: ?off=rpgl. */
const RPGL={ref:null,g:null,st:0,t:0,lostT:0,scanT:0,el:null,lb:null,wrapped:false,
  cfg:{dwell:.5,cone:.11,keep:.5,rAir:1100,rGnd:450,vAir:260,vGnd:150,aAir:240,aGnd:70,turn:3.4},
  stat:{acq:0,fix:0,drop:0,shot:0,guided:0,prox:0,free:0}};
const RPGL_AIR={msl:1,shahed:1,drone:1,heli:1,jet:1};
function rpglOn(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.rpgl!==false;}
function rpglAlive(g){if(!g||!g.ref)return false;const r=g.ref;try{if(!warLockAlive(g))return false;}catch(e){return false;}
  if(r.mode==='fall'||r.gone||r.down||r.evac||r.surr||(g.kind==='heli'&&r.st==='down'))return false;return true;}   // пускова теж має стан 'down' (стріла опускається) — це не «знищено»
function rpglPoint(g,out){const c=g.c();return out.set(c.x,c.y,c.z);}
function rpglLabel(g){try{return (WAR_LBL[g.kind]||'ціль');}catch(e){return 'ціль';}}
/* найближча до перехрестя ціль у конусі; cone — частка півширини кадру */
function rpglPick(G,cone){
  if(typeof WAR==='undefined'||!WAR.tg)return null;const T=G.THREE,cam=G.camera,cp=cam.position,v=RPGL._v||(RPGL._v=new T.Vector3()),w=RPGL._w||(RPGL._w=new T.Vector3()),C=RPGL.cfg,asp=cam.aspect||1.7;let best=null,bs=cone;
  for(const g of WAR.tg){if(!rpglAlive(g))continue;rpglPoint(g,w);const d=w.distanceTo(cp);if(d<6||d>(RPGL_AIR[g.kind]?C.rAir:C.rGnd))continue;
    v.copy(w).project(cam);if(v.z>1||v.z<-1)continue;const r=Math.hypot(v.x,v.y/asp);if(r>=bs)continue;
    let los=true;try{los=G.physics.lineOfSight(cp,RPGL_AIR[g.kind]?w:w.clone().setY(w.y+(g.h||1)*.2));}catch(e){}
    if(!los)continue;bs=r;best=g;g.d=d;}
  return best;
}
function rpglFind(ref){if(typeof WAR==='undefined'||!WAR.tg)return null;for(const g of WAR.tg)if(g.ref===ref)return g;return null;}
function rpglDrop(msg){if(RPGL.st===2){RPGL.stat.drop++;if(msg)try{saltFlyMsg(msg);sfx('lockLost',null,.6);}catch(e){}}RPGL.ref=null;RPGL.g=null;RPGL.st=0;RPGL.t=0;RPGL.lostT=0;}
function rpglHud(G,on){
  let el=RPGL.el;if(!el){if(!on)return;el=RPGL.el=document.createElement('div');el.id='rpgl-box';el.innerHTML='<i></i><i></i><i></i><i></i><b></b>';(document.getElementById('salt')||document.body).appendChild(el);RPGL.lb=el.lastChild;}
  if(!on||!RPGL.g){if(el._on){el._on=false;el.className='';}return;}
  const T=G.THREE,cam=G.camera,v=RPGL._v,w=RPGL._w,g=RPGL.g;rpglPoint(g,w);const d=w.distanceTo(cam.position);v.copy(w).project(cam);
  if(v.z>1||Math.abs(v.x)>1.05||Math.abs(v.y)>1.05){if(el._on){el._on=false;el.className='';}return;}
  const W=innerWidth,H=innerHeight,px=(v.x*.5+.5)*W,py=(-v.y*.5+.5)*H,f=1/Math.tan((cam.fov||46)*Math.PI/360),sz=Math.max(34,Math.min(H*.42,((g.w||1.2)+.6)/Math.max(1,d)*f*H*.5*1.25));
  el.style.transform='translate('+Math.round(px-sz/2)+'px,'+Math.round(py-sz/2)+'px)';if(el._sz!==Math.round(sz)){el._sz=Math.round(sz);el.style.width=el.style.height=el._sz+'px';}
  const cls=RPGL.st===2?'on fix':'on acq';if(el.className!==cls)el.className=cls;el._on=true;
  const tx=(RPGL.st===2?'ФІКСАЦІЯ':'ЗАХВАТ')+' · '+rpglLabel(g)+' · '+Math.round(d)+' м';if(tx!==el._tx){el._tx=tx;RPGL.lb.textContent=tx;}
}
function rpglWrap(){
  if(RPGL.wrapped)return;RPGL.wrapped=true;
  if(typeof armFire==='function'){const o=armFire;armFire=function(G){const n0=ARM.shots.length;const r=o.apply(this,arguments);
      try{if(rpglOn()&&ARM.shots.length>n0){const s=ARM.shots[ARM.shots.length-1];if(s&&s.k==='rpg'&&s.own==='player'){RPGL.stat.shot++;
          if(RPGL.st===2&&RPGL.g&&rpglAlive(RPGL.g)){const g=RPGL.g,T=G.THREE,p=new T.Vector3();rpglPoint(g,p);s.rg={g:g,ref:g.ref,air:!!RPGL_AIR[g.kind],kind:g.kind,lp:p.clone(),tv:new T.Vector3(),sp:ARM.S.rpg.v,w:g.w||1.2};RPGL.stat.guided++;
            try{saltFlyMsg('РПГ: пуск по цілі — '+rpglLabel(g));}catch(e){}}}}}catch(e){saltFeatFail('rpgl',e);}
      return r;};}
  if(typeof armShots==='function'){const o=armShots;armShots=function(G,dt){if(rpglOn())try{rpglGuide(G,dt);}catch(e){saltFeatFail('rpgl',e);}return o.apply(this,arguments);};}
}
/* кермування пострілами з фіксацією: до штатного кроку armShots (він далі сам рухає, перевіряє перешкоди й вибухає від удару) */
function rpglGuide(G,dt){
  if(!(dt>0))return;const T=G.THREE,C=RPGL.cfg,a=RPGL._a||(RPGL._a=new T.Vector3()),u=RPGL._u||(RPGL._u=new T.Vector3()),tp=RPGL._tp||(RPGL._tp=new T.Vector3());
  for(let i=ARM.shots.length-1;i>=0;i--){const s=ARM.shots[i],q=s.rg;if(!q||s.dead)continue;
    const g=rpglFind(q.ref)||q.g;if(!rpglAlive(g)){s.rg=null;RPGL.stat.free++;continue;}
    rpglPoint(g,tp);if(dt>1e-4){a.copy(tp).sub(q.lp).multiplyScalar(1/dt);if(a.length()<700)q.tv.lerp(a,Math.min(1,dt*6));}q.lp.copy(tp);
    const dist=tp.distanceTo(s.p),vmax=q.air?C.vAir:C.vGnd;q.sp=Math.min(vmax,Math.max(q.sp,s.v.length())+(q.air?C.aAir:C.aGnd)*dt);
    /* неконтактний підрив: поруч із ціллю (повітряна — 4,5 м; техніка — за шириною; піхота — 0,9 м) */
    const rr=q.air?4.5:q.kind==='inf'||q.kind==='sniper'||q.kind==='opr'||q.kind==='guard'||q.kind==='raid'||q.kind==='gunner'||q.kind==='roof'?.9:Math.max(1.2,Math.min(3.2,q.w*.3));
    if(s.t>.08&&dist<rr+(q.sp+q.tv.length())*dt*1.1){RPGL.stat.prox++;const at=q.air||dist>rr?tp.clone():s.p.clone();rpglHit(G,q,g,at);try{armBoom(G,s,at);}catch(e){s.dead=true;try{G.scene.remove(s.m);}catch(_){}}ARM.shots.splice(i,1);continue;}
    if(s.t<.06)continue;                                                                       // перші метри — прямо зі ствола
    const tgo=Math.min(3,dist/Math.max(40,q.sp));a.copy(tp).addScaledVector(q.tv,tgo);if(!q.air)a.y+=Math.max(0,Math.min(3.5,(dist-10)*.05));                // по наземній — пологою гіркою, щоб не чиркнути землю дорогою
    a.sub(s.p);let al=a.length()||1;a.multiplyScalar(1/al);
    if(!q.air&&dist>14){let cl=9;try{cl=s.p.y-saltH(s.p.x,s.p.z);}catch(e){}if(cl<1.2){a.y+=(1.2-cl)*.6;al=a.length()||1;a.multiplyScalar(1/al);}}                       // горбок попереду — трохи вгору
    u.copy(s.v);const ul=u.length()||1;u.multiplyScalar(1/ul);const dot=Math.max(-1,Math.min(1,u.dot(a))),ang=Math.acos(dot),lim=C.turn*dt*(q.air?1.4:1);
    if(ang>1e-4){const k=Math.min(1,lim/ang);u.lerp(a,k).normalize();}
    s.v.copy(u).multiplyScalar(q.sp);s.v.y+=ARM.S.rpg.g*dt;                                    // штатний крок відніме g·dt — керована граната не «провисає»
  }
}
/* пряма дія по повітряній цілі (вибух поруч штатно б'є по техніці, піхоті й гелікоптерах; ракети, шахеди й літаки мають свою міцність) */
function rpglHit(G,q,g,at){
  const r=q.ref;try{
    if(q.kind==='msl'){r.hp=0;}
    else if(q.kind==='shahed'){r.hp=0;r.how='blast';}
    else if(q.kind==='jet'){if(r._tg&&r._tg.hit)r._tg.hit(at);else if(r.e&&!r.e.dead)saltDestKill(r.e,at,true);}
    else if(q.kind==='heli'){if(typeof x42Hit==='function')x42Hit(r,260,at,'player');}
    else if(q.kind==='drone'){if(r.damage)r.damage(400,at);else if(r.hp!=null&&typeof saltDestKill==='function'){r.hp=-1;saltDestKill(r,at,true);}}
  }catch(e){}
}
function rpglInit(G){rpglWrap();document.documentElement.classList.add('rpgl');}
function rpglStep(G,dt){
  if(typeof ARM==='undefined'||typeof WAR==='undefined'){return;}
  const act=ARM.sel==='rpg'&&ARM.adsOn&&G.player.alive&&!SALT.fly.on;
  if(!act){if(RPGL.st)rpglDrop(null);rpglHud(G,false);return;}
  const C=RPGL.cfg;
  if(RPGL.st===2){const g=rpglFind(RPGL.ref)||RPGL.g;
    if(!rpglAlive(g)){rpglDrop('РПГ: ціль зникла');}
    else{RPGL.g=g;const T=G.THREE,cam=G.camera,v=RPGL._v||(RPGL._v=new T.Vector3()),w=RPGL._w||(RPGL._w=new T.Vector3());rpglPoint(g,w);const d=w.distanceTo(cam.position);v.copy(w).project(cam);
      const off=v.z>1||Math.hypot(v.x,v.y/(cam.aspect||1.7))>C.keep||d>(RPGL_AIR[g.kind]?C.rAir:C.rGnd)*1.15;
      if((RPGL.scanT-=dt)<=0){RPGL.scanT=.2;let los=true;try{los=G.physics.lineOfSight(cam.position,w);}catch(e){}RPGL.lostT=los?0:RPGL.lostT+.2;}
      if(off||RPGL.lostT>1.2)rpglDrop('РПГ: фіксацію втрачено');}}
  else{
    if((RPGL.scanT-=dt)<=0){RPGL.scanT=.1;const g=rpglPick(G,C.cone);
      if(!g){if(RPGL.st){RPGL.st=0;RPGL.ref=null;RPGL.g=null;RPGL.t=0;}}
      else if(g.ref!==RPGL.ref){RPGL.ref=g.ref;RPGL.g=g;RPGL.st=1;RPGL.t=0;RPGL.stat.acq++;}
      else RPGL.g=g;}
    if(RPGL.st===1){RPGL.t+=dt;if(RPGL.t>=C.dwell){RPGL.st=2;RPGL.lostT=0;RPGL.stat.fix++;try{sfx('lock',null,.8);saltFlyMsg('РПГ: фіксація — '+rpglLabel(RPGL.g)+' · '+Math.round(RPGL.g.d||0)+' м · ЛКМ — пуск');}catch(e){}}}
  }
  rpglHud(G,true);
}
x43Mod('rpgl',rpglInit,rpglStep);
