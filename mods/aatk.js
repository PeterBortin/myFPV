/* ===== 1149: атаки за типом судна (прапорець SALT_FEAT.aatk) =====
   Бойові судна з моделей користувача воюють так, як воює їхній клас. Борт або піднімається зі стоянки поруч (якщо модуль abase поставив там такий тип —
   тоді після завдання він повертається й сідає), або приходить здалеку й так само йде.
   · F-16 (наш винищувач) — перехоплення: ворожі літаки й гелікоптери в повітрі, шахеди, крилаті ракети. Чотири ракети «повітря-повітря», пуск із 2,6 км
     у передню півсферу цілі; без цілей — коло над районом. Піднімається за тривогою або на чергування раз на кілька хвилин.
   · A-10 (наш штурмовик) — підтримка: техніка, колони, пускові, кулеметні гнізда, катери (та сама вибірка, що в ударного гелікоптера; ціль у захваті гравця —
     перша). Захід із пологого пікірування: черга з гармати (низка розривів уздовж лінії вогню, характерний рик) або керована ракета по броні; вихід із пастками;
     2–3 заходи. Поруч зі своїми (28 м) не стріляє.
   · МіГ-29 (ворожий винищувач) — полює на наші борти в повітрі: гелікоптер, «Привид», F-16, A-10. Три ракети. Цивільних не чіпає.
   · Су-25 (ворожий штурмовик) — пара на бриючому: залп некерованих ракет або дві бомби по наших позиціях (борт на землі, машина, відділення, схрон, батарея ППО,
     наші літаки на стоянці, район гравця — із розкидом), вихід із пастками, два заходи.
   · Мі-24 (ворожий ударний гелікоптер) — два-три заходи: некеровані ракети з блоків і черги носової гармати.
   Радіо попереджає про кожну ворожу появу й захід. Ворогів збиває все, що й раніше: зброя гравця, наші бійці й ПЗРК, своє ППО, наш гелікоптер і винищувачі.
   Узгодження з наявним: ворожий гелікоптер 1143 (hele) і Мі-24 не приходять одночасно; наш «Привид» (jet2) бачить нові ворожі борти як цілі.
   Лише додає: нічого наявного не заміняє. Вимкнути: ?off=aatk. */
const AATK={capT:150+Math.random()*80,casT:120+Math.random()*90,swT:260+Math.random()*120,stT:170+Math.random()*100,miT:210+Math.random()*120,alT:0,sayT:-99,bombs:[],
  cfg:{cap:[230,380],cas:[190,320],sw:[300,460],st:[210,340],mi:[250,400],R:1500},
  stat:{cap:0,cas:0,sweep:0,strike:0,hunt:0,scr:0,aam:0,gun:0,agm:0,nar:0,bomb:0,noTg:0}};
function aatkOn(){return x43On('aatk')&&x43On('aflt')&&x43On('tmod');}
function aatkSay(t,s,force){if(!force&&X43.t-AATK.sayT<7)return;AATK.sayT=X43.t;try{warRadio(t,s||3);}catch(e){}}
function aatkFoeOk(){return !(typeof SALT_RULES!=='undefined'&&SALT_RULES.enemies===0)&&SALT_FEAT.war!==false;}
function aatkPt(h,k,i){const T=SALT.G.THREE,L=h.A.M.pts&&h.A.M.pts[k],q=L&&L.length?L[i%L.length]:[0,1.5,2],v=new T.Vector3(q[0],q[1],q[2]);h.M.g.updateMatrixWorld(true);return v.applyMatrix4(h.M.g.matrixWorld);}
function aatkOff(h,p){const dx=p.x-h.pos.x,dy=p.y-h.pos.y,dz=p.z-h.pos.z,l=Math.hypot(dx,dy,dz)||1;return Math.acos(Math.max(-1,Math.min(1,(dx*h.u.x+dy*h.u.y+dz*h.u.z)/l)));}
/* ── повітряні цілі ── */
function aatkAirTargets(side){
  const L=[],add=t=>{if(t&&t.alive()&&!(t.ref&&HELM.tgd&&HELM.tgd.has(t.ref)))L.push(t);};
  if(side==='own'){
    for(const h of AFLT.list)if(h.side==='enemy'&&!h.dead&&!h.gone&&h.st!=='down'&&!h.land)add(h._tg||(h._tg=afltTarget(h)));
    try{if(typeof HELE!=='undefined')for(const h of HELE.list)if(!h.dead&&!h.gone&&h.st!=='down')add(h._tg||(h._tg=helxHeliTarget(h,'ворожий гелікоптер')));}catch(e){}
    try{if(typeof JET2!=='undefined')for(const j of JET2.list)if(j.side==='enemy'&&!j.down&&!j.gone)add(j._tg);}catch(e){}
    try{if(typeof helmTarget==='function'&&typeof SH!=='undefined'){HELM._v=HELM._v||new SALT.G.THREE.Vector3();for(const s of SH.list)if(!s.dead&&s.mode!=='fall')add(s._tg2||(s._tg2=helmTarget('sh',s)));for(const m of WAR.msl)if(m.kind==='cruise'&&!m.own&&!m.dead&&m.hp>0&&m.hp<1e8)add(m._tg2||(m._tg2=helmTarget('msl',m)));}}catch(e){}
  }else{
    for(const h of AFLT.list)if(h.side==='own'&&!h.dead&&!h.gone&&h.st!=='down'&&!h.land)add(h._tg||(h._tg=afltTarget(h)));
    try{if(typeof HELM!=='undefined')for(const h of HELM.list)if(!h.dead&&!h.gone&&h.st!=='down'&&!h.land)add(h._tg||(h._tg=helxHeliTarget(h)));}catch(e){}
    try{if(typeof JET2!=='undefined')for(const j of JET2.list)if(j.side==='own'&&!j.down&&!j.gone)add(j._tg);}catch(e){}
  }
  return L;
}
function aatkAAM(G,h,tg){
  const T=G.THREE,p=aatkPt(h,'st',h.ammo),v0=h.vel.clone().addScaledVector(h.u,35);p.y-=.6;helxLaunch(G,p,v0,tg,{side:h.side==='own'?'own':'enemy'},Math.random()<.14);h.ammo--;AATK.stat.aam++;
  try{const r=tg.ref;if(r&&r.pos&&r.flareT!==undefined&&typeof helxFlares==='function'&&Math.random()<.75)helxFlares(G,r,6);}catch(e){}
}
/* винищувач: переслідування й пуск; own — F-16, enemy — МіГ-29 */
function aatkFighterAI(G,h,dt){
  const p=h.pos,TY=h.T,ref=typeof warRef==='function'?warRef():G.player.pos;h.cd=(h.cd==null?3:h.cd)-dt;h.scanT=(h.scanT||0)-dt;h.mt=(h.mt||0)+dt;
  if(h.scanT<=0){h.scanT=.6;let best=null,bd=5200;for(const t of aatkAirTargets(h.side==='own'?'own':'enemy')){const d=p.distanceTo(t.pos());if(d<bd){bd=d;best=t;}}h.tg=best;}
  const tg=h.tg&&h.tg.alive()?h.tg:null;h.gl=TY.g;h.minAgl=140;
  if(tg&&h.ammo>0){const tp=tg.pos(),d=p.distanceTo(tp),tv=tg.vel(),lead=Math.min(3,d/420);afltAim(h,tp.x+tv.x*lead,Math.max(tp.y+tv.y*lead,saltH(tp.x,tp.z)+90),tp.z+tv.z*lead);h.vw=d>1800?TY.vmax:TY.vc;
    if(!h.said){h.said=true;aatkSay(h.side==='own'?'F-16: бачу ціль, атакую.':'Ворожий МіГ-29 атакує наш борт!',3,true);}
    if(h.cd<=0&&d<2700&&d>420&&aatkOff(h,tp)<.45){h.cd=4.5+Math.random()*2;aatkAAM(G,h,tg);if(h.side==='own')aatkSay('F-16: пуск!',2.2);}
    if(d<380){h.w.y=Math.max(h.w.y,.25);}}
  else{h.orb=(h.orb==null?Math.atan2(p.z-ref.z,p.x-ref.x):h.orb)+dt*(TY.vc/1500)*(h.dirS||(h.dirS=Math.random()<.5?1:-1));const R=1500,y=saltH(ref.x,ref.z)+620;afltAim(h,ref.x+Math.cos(h.orb+.35*h.dirS)*R,y,ref.z+Math.sin(h.orb+.35*h.dirS)*R);h.vw=TY.vc;h.said=false;
    if(!tg&&h.side==='enemy'&&h.mt>45)h.rtb=true;}
  if(h.flareT<X43.t-6&&h.fireT&&X43.t-h.fireT<1.5&&typeof helxFlares==='function')helxFlares(G,h,6);
  if(h.ammo<=0&&h.cd<2||h.mt>(h.side==='own'?150:110)||h.hp<h.hp0*.4){if(!h.rtb){h.rtb=true;if(h.side==='own')aatkSay(h.home?'F-16: завдання виконав, повертаюсь на базу.':'F-16: завдання виконав, іду з району.',2.8);}}
}
/* ── гармата: черга розривів уздовж лінії вогню ── */
function aatkBrrtBuf(){return typeof x41Buf==='function'?x41Buf('tatgau',1.25,(a,sr,n)=>{let l=0;for(let i=0;i<n;i++){const t=i/sr,ph=(t*66)%1,v=Math.random()*2-1,env=Math.min(1,t*40)*Math.min(1,(1.25-t)*9);l+=(v-l)*.35;a[i]=((ph<.12?1:-.15)+Math.sin(6.2832*132*t)*.4+Math.sin(6.2832*198*t)*.25+l*.7)*env;}}):null;}
function aatkGun(G,h,aim,o){
  const T=G.THREE,src=h.side==='own'?'own':'enemy',n=o.n,col=src==='own'?0xffd27a:0xff8a5a,dir=new T.Vector3(aim.x-h.pos.x,0,aim.z-h.pos.z).normalize();AATK.stat.gun++;
  try{if(o.brrt){const b=aatkBrrtBuf();if(b&&typeof x41Play==='function'){const d=h.pos.distanceTo(G.camera.position);setTimeout(()=>{try{x41Play(b,{gain:2.4,pos:{x:h.pos.x,y:h.pos.y,z:h.pos.z},ref:220});}catch(e){}},Math.min(4000,d/343*1000));}}}catch(e){}
  for(let k=0;k<n;k++)HELX.q.push({t:X43.t+k*o.dt,fn:()=>{if(h.dead||h.gone||h.st==='down')return;const mz=aatkPt(h,'gun',0),f=(k/(n-1)-.5)*o.len,sx=(Math.random()-.5)*o.sp,sz=(Math.random()-.5)*o.sp,x=aim.x+dir.x*f+sx,z=aim.z+dir.z*f+sz,at=new T.Vector3(x,saltH(x,z)+.2,z);
      try{G.fx.tracer(mz,at,{color:col,speed:900,width:o.w||.07});if(k%2===0)G.fx.muzzleFlash(mz,at.clone().sub(mz).normalize(),{scale:o.fl||2.2});if(!o.brrt&&k%3===0)sfx('mg',mz,1.6,.55);}catch(e){}
      HELX.q.push({t:X43.t+mz.distanceTo(at)/900,fn:()=>{if(src==='own'&&!helxSafe(G,at.x,at.z,10))return;helxBoom(G,at,o.r,o.d,src,o.size);}});}});
}
/* бомба: падає за балістикою */
function aatkBomb(G,h,src){
  const T=G.THREE,K=typeof helmKit==='function'?helmKit(T):null,g=new T.Group();if(K){const m=new T.Mesh(K.mb,K.mBand);m.scale.set(2.4,2.4,1.5);g.add(m);}const p=aatkPt(h,'st',(h.bk=(h.bk||0)+1));g.position.copy(p);g.userData.noMerge=true;G.scene.add(g);
  AATK.bombs.push({g:g,pos:g.position,vel:h.vel.clone().multiplyScalar(.96),src:src,t:0});AATK.stat.bomb++;
}
function aatkBombs(G,dt){
  for(let i=AATK.bombs.length-1;i>=0;i--){const b=AATK.bombs[i],p=b.pos;b.t+=dt;b.vel.y-=9.8*dt;b.vel.x*=1-dt*.05;b.vel.z*=1-dt*.05;p.addScaledVector(b.vel,dt);try{b.g.lookAt(p.x+b.vel.x,p.y+b.vel.y,p.z+b.vel.z);}catch(e){}
    const gy=saltH(p.x,p.z);if(p.y<=gy+.3||b.t>14){G.scene.remove(b.g);AATK.bombs.splice(i,1);const at=new G.THREE.Vector3(p.x,gy+.3,p.z);if(b.src==='own'&&!helxSafe(G,at.x,at.z,22))continue;helxBoom(G,at,11,250,b.src,3.4);}}
}
/* куди б'є ворожий штурмовик чи Мі-24: наявна вибірка ворожого гелікоптера + батарея ППО й наші літаки на стоянці */
function aatkFoeTarget(G,h){
  const P=G.player.pos,C=[];
  try{if(typeof PPO!=='undefined'&&PPO.site&&!PPO.site.dead&&Math.hypot(PPO.site.x-P.x,PPO.site.z-P.z)<700)C.push({x:PPO.site.x,z:PPO.site.z,n:'батарею ППО'});}catch(e){}
  try{if(typeof ABASE!=='undefined')for(const a of ABASE.list)if(a.side==='own'&&!a.e.dead&&Math.hypot(a.g.position.x-P.x,a.g.position.z-P.z)<900){C.push({x:a.g.position.x,z:a.g.position.z,n:'наші літаки на стоянці'});break;}}catch(e){}
  try{if(typeof APARK!=='undefined')for(const a of APARK.list)if(a.side==='own'&&!a.e.dead&&Math.hypot(a.g.position.x-P.x,a.g.position.z-P.z)<900){C.push({x:a.g.position.x,z:a.g.position.z,n:'наші літаки на стоянці'});break;}}catch(e){}
  if(C.length&&Math.random()<.45)return C[(Math.random()*C.length)|0];
  try{if(typeof heleTarget==='function')return heleTarget(G,h);}catch(e){}return {x:P.x+(Math.random()-.5)*16,z:P.z+(Math.random()-.5)*16,n:'нас'};
}
/* штурмовик: захід — вогонь — вихід — розворот. own — A-10 (наземні цілі ворога), enemy — Су-25 (наші позиції) */
function aatkAttackAI(G,h,dt){
  const T=G.THREE,p=h.pos,TY=h.T,own=h.side==='own',ref=typeof warRef==='function'?warRef():G.player.pos;h.mt=(h.mt||0)+dt;h.gl=TY.g;h.minAgl=55;h.vw=TY.vc;
  if(!h.as){h.as='pick';h.runs=h.runs==null?(own?3:2):h.runs;}
  if(h.as==='pick'){let t=null;if(own){t=helxPick(G,h);if(t){h.tg=t;try{HELX.claim.set(t.ref,X43.t+25);}catch(e){}h.tp=t.pos().clone();h.wp=h.agm>0&&!t.soft&&Math.random()<.6?'agm':'gun';}}else{const c=aatkFoeTarget(G,h);if(c){h.tg=null;h.tp=new T.Vector3(c.x,saltH(c.x,c.z)+.5,c.z);h.tn=c.n;}}
    if(!h.tp){AATK.stat.noTg++;h.idle=(h.idle||0)+1;if(h.idle>3||h.mt>70){h.rtb=true;if(own)aatkSay('A-10: цілей не бачу, повертаюсь.',2.6);}h.as='wait';h.wt=9;}else{h.as='in';h.said=false;h.fired=false;}}
  else if(h.as==='wait'){h.wt-=dt;h.orb=(h.orb==null?Math.atan2(p.z-ref.z,p.x-ref.x):h.orb)+dt*.09;afltAim(h,ref.x+Math.cos(h.orb+.4)*1200,saltH(ref.x,ref.z)+260,ref.z+Math.sin(h.orb+.4)*1200);if(h.wt<=0)h.as='pick';}
  else if(h.as==='in'){if(h.tg&&h.tg.alive())h.tp.copy(h.tg.pos());else if(h.tg){h.as='pick';h.tp=null;return;}
    const dx=h.tp.x-p.x,dz=h.tp.z-p.z,d=Math.hypot(dx,dz),alt=h.tp.y+(d>1500?240:Math.max(48,d*.13));afltAim(h,h.tp.x,d>260?alt:p.y+20,h.tp.z);h.w.y=Math.max(-.2,h.w.y);
    const ul=Math.hypot(h.u.x,h.u.z)||1,off=Math.acos(Math.max(-1,Math.min(1,(h.u.x*dx+h.u.z*dz)/(ul*(d||1))))),Rt=h.spd*h.spd/((d<1700?Math.min(TY.g,2.6):TY.g)*9.8);                          // похибка курсу — лише в горизонталі; Rt — радіус віражу
    /* проскочив або підійшов боком ближче, ніж дозволяє віраж: відходимо на розгін і заходимо знову (інакше кружляв би довкола цілі) */
    h.inT=(h.inT||0)+dt;if(!h.fired&&d>240){if(off>1.15&&d<2.1*Rt||off>.75&&d<1.25*Rt||h.inT>60)h.ovT=(h.ovT||0)+dt;else h.ovT=0;if(h.ovT>1.2){h.ovT=0;h.inT=0;h.as='ext';h.et=0;AATK.stat.ext=(AATK.stat.ext||0)+1;return;}}
    if(h.fired){h.fT=(h.fT||0)+dt;if((off>1.05&&d>240||h.fT>9)&&!h.bombAt||h.fT>14){h.bombAt=0;h.fT=0;h.inT=0;h.as='out';h.ot=own?10:9;h.oa=Math.atan2(h.u.x,h.u.z)+(Math.random()<.5?1:-1)*(.5+Math.random()*.5);try{if(typeof helxFlares==='function')helxFlares(G,h,6);}catch(e){}return;}}   // після вогню — вихід, щойно ціль збоку чи позаду (не кружляти)
    if(d<1700&&!h.said){h.said=true;aatkSay(own?'A-10 заходить на ціль'+(h.tg&&h.tg.lock?' за твоїм захватом':'')+'.':'Ворожий Су-25 заходить на '+(h.tn||'нас')+'!',3,!own);}
    h.gl=d<1700?Math.min(TY.g,2.6):TY.g;                                                                  // на бойовому курсі — плавно, без віражу на ребро
    if(!h.fired&&d<(h.wp==='agm'?1500:own?900:780)&&d>330&&off<.2&&Math.abs(h.bank)<.42){h.fired=true;
      if(own){if(h.wp==='agm'&&h.tg){h.agm--;AATK.stat.agm++;helxRocket(G,aatkPt(h,'st',h.agm),h.tp.clone(),h.tg,'agm','own',h.vel);aatkSay('A-10: ракета пішла.',2.2);}
        else if(helxSafe(G,h.tp.x,h.tp.z,28)){aatkGun(G,h,h.tp.clone(),{n:16,dt:.07,len:46,sp:5,r:3.4,d:95,size:1.2,brrt:1});try{const r=h.tg&&h.tg.ref,e=r&&(r.e||r);if(e&&e.hp!=null&&!e.dead&&e.bb&&e.c)HELX.q.push({t:X43.t+1.3,fn:()=>{try{if(!e.dead){e.hp-=420;if(e.hp<=0)saltDestKill(e,e.c.clone(),true);}}catch(_){}}});}catch(e){}}}
      else{h.salvo=(h.salvo||0)+1;if(h.salvo%2===1){for(let k=0;k<8;k++)HELX.q.push({t:X43.t+k*.12,fn:()=>{if(h.dead||h.st==='down')return;const ax=h.tp.x+(Math.random()-.5)*26,az=h.tp.z+(Math.random()-.5)*26;AATK.stat.nar++;try{helxRocket(G,aatkPt(h,'st',k),new T.Vector3(ax,saltH(ax,az)+.4,az),null,'nar','enemy',h.vel);}catch(e){}}});}
        else h.bombAt=1;}}
    if(h.bombAt&&d<Math.max(150,h.spd*Math.sqrt(2*Math.max(20,p.y-h.tp.y)/9.8)*.92)){h.bombAt=0;aatkBomb(G,h,'enemy');HELX.q.push({t:X43.t+.25,fn:()=>{if(!h.dead&&h.st!=='down')aatkBomb(G,h,'enemy');}});}
    if(d<240||(h.fired&&d<330&&!h.bombAt)){h.as='out';h.ot=own?10:9;h.fT=0;h.inT=0;h.oa=Math.atan2(h.u.x,h.u.z)+(Math.random()<.5?1:-1)*(.5+Math.random()*.5);try{if(typeof helxFlares==='function')helxFlares(G,h,6);}catch(e){}}}
  else if(h.as==='ext'){h.et+=dt;if(h.tg&&h.tg.alive())h.tp.copy(h.tg.pos());const dx=p.x-h.tp.x,dz=p.z-h.tp.z,d=Math.hypot(dx,dz)||1;afltAim(h,p.x+dx/d*1500,h.tp.y+(own?320:260),p.z+dz/d*1500);if(d>1850||h.et>16)h.as='in';}
  else if(h.as==='out'){h.ot-=dt;afltAim(h,p.x+Math.sin(h.oa)*900,saltH(p.x,p.z)+(own?330:240),p.z+Math.cos(h.oa)*900);if(h.ot<=0){h.runs--;h.tp=null;if(h.runs<=0||h.hp<h.hp0*.4){h.rtb=true;aatkSay(own?(h.home?'A-10: відпрацював, іду на базу.':'A-10: відпрацював, іду з району.'):'Ворожий штурмовик відходить.',2.6);}else h.as='pick';}}
  if(h.mt>170&&!h.rtb)h.rtb=true;
}
/* Мі-24: як ворожий гелікоптер 1143, але зі своєю зброєю */
function aatkHeliAI(G,h,dt){
  const T=G.THREE,p=h.pos,vd=h.vd,V=h.T.vc;h.mt=(h.mt||0)+dt;h.amax=6;if(!h.as){h.as='in';h.runs=h.runs==null?2+((Math.random()*2)|0):h.runs;h.agl0=h.agl||70;}h.agl=h.agl0;
  if(h.as==='in'||h.as==='turn'){if(!h.tp){const c=aatkFoeTarget(G,h);h.tp={x:c.x,z:c.z};h.tn=c.n;h.said=false;}
    const dx=h.tp.x-p.x,dz=h.tp.z-p.z,d=Math.hypot(dx,dz)||1;vd.set(dx/d*V,0,dz/d*V);
    if(h.as==='turn'){h.rt-=dt;if(h.rt>0){vd.set(h.ex*V,0,h.ez*V);h.agl=h.agl0+45;}else{h.as='in';h.tp=null;}}
    else{const off=Math.abs(((Math.atan2(dx,dz)-h.yaw+9.4248)%6.2832)-3.1416);if(d<720&&!h.said){h.said=true;aatkSay('Ворожий Мі-24 заходить на '+(h.tn||'нас')+'!',3,true);}
      if(d<640&&d>330&&off<.22){h.as='fire';h.ft=0;h.fk=0;}else if(d<300){h.as='pass';h.rt=2;}}}
  else if(h.as==='fire'){const dx=h.tp.x-p.x,dz=h.tp.z-p.z,d=Math.hypot(dx,dz)||1;vd.set(dx/d*V*.92,0,dz/d*V*.92);h.ft-=dt;
    if(h.ft<=0&&h.fk<8){h.ft=.12;const s=aatkPt(h,'st',h.fk);h.fk++;AATK.stat.nar++;const ax=h.tp.x+(Math.random()-.5)*20,az=h.tp.z+(Math.random()-.5)*20;try{helxRocket(G,s,new T.Vector3(ax,saltH(ax,az)+.4,az),null,'nar','enemy',h.vel);}catch(e){}}
    if(h.fk===8){h.fk=9;aatkGun(G,h,new T.Vector3(h.tp.x,0,h.tp.z),{n:9,dt:.1,len:22,sp:6,r:2.6,d:38,size:.8,w:.05,fl:1.4});}
    if(h.fk>=9&&d<360){h.as='pass';h.rt=1.6;}}
  else if(h.as==='pass'){h.rt-=dt;const fx=Math.sin(h.yaw),fz=Math.cos(h.yaw);vd.set(fx*V,0,fz*V);
    if(h.rt<=0){h.runs--;if(h.runs<=0||h.hp<h.hp0*.4){h.rtb=true;aatkSay('Ворожий Мі-24 відходить.',2.6);}else{const sd=Math.random()<.5?1:-1,a=h.yaw+sd*(1.9+Math.random()*.6);h.ex=Math.sin(a);h.ez=Math.cos(a);h.as='turn';h.rt=12+Math.random()*5;try{if(typeof helxFlares==='function')helxFlares(G,h,6);}catch(e){}}}}
  if(h.mt>190&&!h.rtb)h.rtb=true;
}
/* ── запуск завдання: зі стоянки поруч або здалеку ── */
function aatkLaunch(G,id,ai,ref,o){
  o=o||{};if(!tmodNeed(id))return null;const TY=ATYPE[id],R=AATK.cfg.R;let h=null;
  try{if(typeof ABASE!=='undefined'&&x43On('abase')&&!o.far){const side=TY.side,L=ABASE.list.filter(a=>a.id===id&&a.side===side&&!a.e.dead&&Math.hypot(a.g.position.x-ref.x,a.g.position.z-ref.z)<R);
      if(L.length){const a=L[(Math.random()*L.length)|0],F=TY.cls==='heli'?null:afltNearField(a.g.position.x,a.g.position.z,1500,TY.rwy*.75);if(TY.cls==='heli'||(F&&!afltBusy(F,null,true))){h=afltDepart(G,a,'mission',ai);if(h){AATK.stat.scr++;h.scr=true;}}}}}catch(e){}
  if(!h){const L=afltFlyby(G,id,ref,{n:o.n||1,D:3000,off:(Math.random()-.5)*400});if(!L||!L.length)return null;for(const q of L){q.ai=ai;q.route=null;q.far=true;}h=L[0];h.wing=L[1]||null;}
  const set=q=>{q.ammo=o.ammo||0;q.agm=o.agm||0;q.role=o.role;};set(h);if(h.wing)set(h.wing);return h;
}
function aatkBusy(side){return AFLT.list.some(h=>h.side===side&&h.role&&!h.dead&&h.st!=='down'&&!h.gone);}
function aatkInit(G){}
function aatkStep(G,dt){
  if(!aatkOn())return;aatkBombs(G,dt);if(AFLT.bootT>0||!AFLT.boot)return;const ref=typeof warRef==='function'?warRef():G.player.pos,C=AATK.cfg,rnd=a=>a[0]+Math.random()*(a[1]-a[0]),k=SALT.lite?1.3:1,cap=afltCap()+1,act=AFLT.list.filter(h=>!h.dead&&h.st!=='down').length;
  /* наш F-16: за тривогою (ворог у повітрі) або на чергування */
  AATK.alT-=dt;const ownBusy=aatkBusy('own'),foeBusy=aatkBusy('enemy');
  if(!ownBusy&&act<cap){let al=false;if(AATK.alT<=0){AATK.alT=3;al=AFLT.list.some(h=>h.side==='enemy'&&!h.land&&!h.dead&&h.st!=='down'&&h.t>12);try{if(!al&&typeof HELE!=='undefined'&&HELE.list.some(h=>!h.dead&&!h.gone&&h.st!=='down'&&h.t>40)&&!(typeof JET2!=='undefined'&&JET2.list.some(j=>j.side==='own'&&!j.down)))al=true;}catch(e){}AATK.al=al;}else al=!!AATK.al;
    if(al&&X43.t-(AATK.lastCap||-999)>70||(AATK.capT-=dt)<=0){AATK.capT=rnd(C.cap)*k;AATK.lastCap=X43.t;const h=aatkLaunch(G,'f16',aatkFighterAI,ref,{ammo:4,role:'cap'});if(h){AATK.stat.cap++;aatkSay(h.scr?'F-16 піднімається на перехоплення!':al?'F-16 іде на перехоплення!':'F-16 на чергуванні над районом.',3,true);}}
    else if((AATK.casT-=dt)<=0){AATK.casT=rnd(C.cas)*k;let has=false;try{has=!!helxPick(G,{pos:{x:ref.x,y:ref.y,z:ref.z}});}catch(e){}
      if(has){const h=aatkLaunch(G,'a10',aatkAttackAI,ref,{agm:2,role:'cas'});if(h){AATK.stat.cas++;aatkSay(h.scr?'A-10 злітає — буде підтримка з повітря.':'A-10 на підході — підтримка з повітря.',3,true);}}else AATK.casT=40;}}
  if(aatkFoeOk()&&!foeBusy&&act<cap){
    if((AATK.stT-=dt)<=0){AATK.stT=rnd(C.st)*k;const h=aatkLaunch(G,'su25',aatkAttackAI,ref,{n:2,role:'strike'});if(h){AATK.stat.strike++;const a=Math.atan2(h.pos.z-ref.z,h.pos.x-ref.x),dir=typeof shCompass==='function'?shCompass(Math.cos(a),Math.sin(a)):'';aatkSay('Увага! Ворожі штурмовики Су-25'+(dir&&!h.scr?' з '+dir:'')+' — в укриття!',4,true);try{sfx('alert',null,.7,1);}catch(e){}}}
    else if((AATK.miT-=dt)<=0){AATK.miT=rnd(C.mi)*k;let busy=false;try{busy=typeof HELE!=='undefined'&&HELE.list.length>0;}catch(e){}
      if(busy)AATK.miT=45;else{const h=aatkLaunch(G,'mi24',aatkHeliAI,ref,{role:'hunt'});if(h){AATK.stat.hunt++;try{if(typeof HELE!=='undefined')HELE.spawnT=Math.max(HELE.spawnT,120);}catch(e){}aatkSay('Увага! Ворожий Мі-24 — в укриття!',4,true);try{sfx('alert',null,.7,1);}catch(e){}}}}
    else if((AATK.swT-=dt)<=0){AATK.swT=rnd(C.sw)*k;if(aatkAirTargets('enemy').length){const h=aatkLaunch(G,'mig29',aatkFighterAI,ref,{ammo:3,role:'sweep'});if(h){AATK.stat.sweep++;aatkSay('Увага! Ворожий винищувач МіГ-29 у повітрі.',3.4,true);}}else AATK.swT=35;}}
}
x43Mod('aatk',aatkInit,aatkStep);
