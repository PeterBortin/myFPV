/* ===== 1143: літаки — наш винищувач, ворожий штурмовий захід, повітряний бій (прапорець SALT_FEAT.jet2) =====
   Модель — зразок користувача «багатоцільовий винищувач» (ml2 a_ftr), досі він лише пролітав ворожим і кидав КАБ (це лишилось як було).
   1. Наш винищувач «Привид». Виходить на чергування раз на 2,5–4,5 хв або одразу, коли в небі загроза (група шахедів, крилата ракета,
      ворожий літак чи гелікоптер). Ходить колом на 450–650 м, ракетами «повітря-повітря» (6 за виліт, до 3,8 км) збиває шахеди, крилаті ракети,
      розвідника, ворожий гелікоптер і літак. Відстрілявся або минув час — іде.
      Удар по землі за захватом гравця: тримаєш ціль у захваті 3,5 с, а озброєного гелікоптера поруч немає — «Привид» заходить і пускає дві
      керовані ракети (не частіше ніж раз на ~2 хв; якщо поруч із ціллю свої — відмовляється).
   2. Ворожий штурмовий захід. Раз на 3–5 хв літак заходить низько (150–190 м) на наші позиції чи техніку, з ~1 км дає залп із 10 некерованих
      ракет, відстрілює пастки й іде вгору. Радіо попереджає за кілька секунд. Його можна збити: кулі, ракети нашого гелікоптера й винищувача.
   3. Повітряний бій. Коли в небі і наш, і ворожий — вони б'ються: переслідування з упередженням, пуски ракет, зрив атаки віражем із пастками.
      Раз на 4–6 хв ворожий винищувач приходить сам «на вільне полювання» — наш піднімається назустріч. Збитий падає з димом і вибухає на землі.
   Ракети й пастки — спільний код із гелікоптерами (helx). Усі літаки видно в тепловізорі, ворожі беруться в захват («літак»). Вимкнути: ?off=jet2. */
const JET2={list:[],capT:150+Math.random()*90,runT:185+Math.random()*100,duelT:250+Math.random()*120,gsT:0,lockT:0,lockRef:null,lastOwn:-99,sayT:-99,
  heliWait:48,
  stat:{own:0,foe:0,run:0,duel:0,aam:0,rockets:0,strike:0,strikeNo:0,downOwn:0,downFoe:0,scr:0}};
function jet2Say(t,s,force){if(!force&&X43.t-JET2.sayT<8)return;JET2.sayT=X43.t;try{warRadio(t,s||3);}catch(e){}}
function jet2Ready(){return typeof ML2!=='undefined'&&ML2.g&&ML2.g.air&&typeof MLD!=='undefined'&&MLD.m&&MLD.m.a_ftr&&typeof ml2Air==='function';}
function jet2Buf(){return typeof x41Buf==='function'?x41Buf('jet2',2.4,(a,sr,n)=>{let l=0,l2=0,h=0;const f=x41BP(2600,3,sr);for(let i=0;i<n;i++){const t=i/sr,v=Math.random()*2-1;l+=(v-l)*.07;l2+=(l-l2)*.4;h=x41BPs(f,v);
    a[i]=l2*2.4*(.86+.14*Math.sin(t*6.2832*.83))+h*.16+Math.sin(t*6.2832*2900+Math.sin(t*7)*2.5)*.02+Math.sin(t*6.2832*66)*.16;}}):null;}
function jet2Snd(G,j){
  if(!j.snd){if(window.__SALT_PAUSE||typeof x41Play!=='function')return;const b=jet2Buf();if(!b)return;const q=x41Play(b,{loop:true,gain:0,pos:j.pos,ref:130,roll:1});if(q)j.snd={q:q,k:.94+Math.random()*.12};return;}
  try{const q=j.snd.q,c=q.g.context,cam=G.camera.position,p=j.pos,dx=p.x-cam.x,dy=p.y-cam.y,dz=p.z-cam.z,d=Math.hypot(dx,dy,dz)||1,vr=(j.vel.x*dx+j.vel.y*dy+j.vel.z*dz)/d,P=q.out;
    if(P&&P.positionX){P.positionX.setTargetAtTime(p.x,c.currentTime,.05);P.positionY.setTargetAtTime(p.y,c.currentTime,.05);P.positionZ.setTargetAtTime(p.z,c.currentTime,.05);}
    q.src.playbackRate.setTargetAtTime(j.snd.k*Math.max(.62,Math.min(1.5,343/(343+vr))),c.currentTime,.1);q.g.gain.setTargetAtTime(window.__SALT_PAUSE?0:2.2,c.currentTime,.3);}catch(e){}
}
function jet2SndOff(j){const s=j.snd;if(!s)return;j.snd=null;try{const c=s.q.g.context;s.q.g.gain.setTargetAtTime(0,c.currentTime,.2);setTimeout(()=>{try{s.q.src.stop();}catch(e){}},900);}catch(e){}}
/* розпізнавальний знак: маленький прапор на кілі з обох боків (без написів) */
function jet2Mark(T,j){
  try{const own=j.side==='own',k=own?'fo':'fe',c=JET2[k]||(JET2[k]=(()=>{const fc=document.createElement('canvas');fc.width=48;fc.height=30;const f=fc.getContext('2d');
      if(own){f.fillStyle='#1f57b0';f.fillRect(0,0,48,15);f.fillStyle='#f2c51c';f.fillRect(0,15,48,15);}else{f.fillStyle='#e8e8e8';f.fillRect(0,0,48,10);f.fillStyle='#2146a0';f.fillRect(0,10,48,10);f.fillStyle='#b8242c';f.fillRect(0,20,48,10);}
      return new T.MeshStandardMaterial({map:x42Tex(T,fc),roughness:.7,side:T.DoubleSide});})()),bb=j.M.bb,G0=JET2.fg||(JET2.fg=new T.PlaneGeometry(.9,.56));
    const P=JET2.fin;if(!P)return;for(const q of P){const m=new T.Mesh(G0,c);m.position.set(q[0],q[1],q[2]);m.rotation.y=Math.PI/2;if(q[3])m.rotation.x=q[3];j.g.add(m);}}catch(e){}
}
function jet2Make(G,side,pos,dir,role){
  if(!jet2Ready())return null;const T=G.THREE,A=ml2Air('a_ftr');A.g.rotation.order='YXZ';A.g.position.copy(pos);
  const j=Object.assign(A,{side:side,role:role,pos:A.g.position,vel:dir.clone().multiplyScalar(225),spd:225,u:dir.clone().normalize(),t:0,cd:2.5,ammo:side==='own'?6:3,flareT:0,st:'in',bank:0,yaw:Math.atan2(dir.x,dir.z),
    life:80+Math.random()*30,alt:450+Math.random()*200,R:1300+Math.random()*400,dirS:Math.random()<.5?1:-1,w:new T.Vector3(),scanT:.3});
  ml2AirDest(j,420,'ml2_jet',7);j.e.ml2cb=()=>jet2Down(j,'gun');j.hp0=420;jet2Mark(T,j);JET2.list.push(j);JET2.stat[side==='own'?'own':'foe']++;if(side==='own')JET2.lastOwn=X43.t;
  j._tg=helxHeliTarget(j);j._tg.kind='jet';j._tg.alive=()=>!j.down&&!j.gone;j._tg.hit=(at)=>{try{if(j.e&&!j.e.dead){j.e.hp-=470;if(j.e.hp<=0)saltDestKill(j.e,at,true);}}catch(e){}if(!j.down)jet2Down(j,'aam');};
  return j;
}
function jet2Down(j,how){
  if(j.down)return;j.down=true;j.vx=j.vel.x*.7;j.vz=j.vel.z*.7;j.fv=null;jet2SndOff(j);try{SALT.G.fx.explosion(j.pos.clone(),2.6);}catch(e){}
  if(j.side==='own'){JET2.stat.downOwn++;jet2Say('Нашого «Привида» збито…',3.2,true);}else{JET2.stat.downFoe++;jet2Say(j.role==='run'?'Ворожий штурмовик збито!':'Ворожий винищувач збито!',3.2,true);try{sfx('taskOk',null,.6,1.1);}catch(e){}}
}
function jet2Drop(j){jet2SndOff(j);try{ml2AirDrop(j);}catch(e){}j.gone=true;const i=JET2.list.indexOf(j);if(i>=0)JET2.list.splice(i,1);}
/* політ: поворот вектора швидкості до want не швидше, ніж дозволяє перевантаження; крен — від кутової швидкості */
function jet2Fly(j,dt,vWant,gLim,minAgl){
  const u=j.u,w=j.w,p=j.pos;let gy=saltH(p.x,p.z);try{gy=Math.max(gy,saltH(p.x+u.x*j.spd*2.5,p.z+u.z*j.spd*2.5));}catch(e){}
  if(p.y<gy+(minAgl||90)){w.y=Math.max(w.y,.3+(gy+(minAgl||90)-p.y)*.01);}w.normalize();
  const y0=Math.atan2(u.x,u.z),dot=Math.max(-1,Math.min(1,u.x*w.x+u.y*w.y+u.z*w.z)),ang=Math.acos(dot),wm=Math.min(.8,(gLim||6)*9.8/Math.max(j.spd,90))*dt;
  if(ang>1e-4){const k=Math.min(1,wm/ang);u.x+=(w.x-u.x)*k;u.y+=(w.y-u.y)*k;u.z+=(w.z-u.z)*k;u.normalize();}
  j.spd+=(vWant-j.spd)*Math.min(1,dt*.45);j.vel.copy(u).multiplyScalar(j.spd);p.addScaledVector(j.vel,dt);
  const y1=Math.atan2(u.x,u.z),rate=(((y1-y0+9.4248)%6.2832)-3.1416)/Math.max(dt,1e-3),bT=Math.max(-1.35,Math.min(1.35,-Math.atan(rate*j.spd/9.8)));
  j.bank+=(bT-j.bank)*Math.min(1,dt*3.2);j.yaw=y1;j.g.rotation.set(-Math.asin(Math.max(-1,Math.min(1,u.y))),y1,j.bank);ml2AirBox(j,7);
}
function jet2Aim(j,x,y,z){j.w.set(x-j.pos.x,y-j.pos.y,z-j.pos.z).normalize();}
function jet2Off(j,x,y,z){const dx=x-j.pos.x,dy=y-j.pos.y,dz=z-j.pos.z,l=Math.hypot(dx,dy,dz)||1;return Math.acos(Math.max(-1,Math.min(1,(dx*j.u.x+dy*j.u.y+dz*j.u.z)/l)));}
/* повітряні цілі нашого винищувача */
function jet2Scan(G,j){
  const p=j.pos;let best=null,bd=4600;const look=t=>{if(!t||!t.alive()||(t.ref&&HELM.tgd.has(t.ref)))return;const d=p.distanceTo(t.pos());if(d<bd){bd=d;best=t;}};
  for(const o of JET2.list)if(o.side!==j.side&&!o.down&&!o.gone)look(o._tg);
  try{for(const h of HELE.list)if(!h.dead&&!h.gone&&h.st!=='down'&&h.t>JET2.heliWait)look(h._tg||(h._tg=helxHeliTarget(h,'ворожий гелікоптер')));}catch(e){}   // гелікоптеру дають зробити перший захід: винищувач не збиває його ще на підльоті
  try{const J=ML2.air.jet;if(J&&!J.down)look(J._tg2||(J._tg2={kind:'jet',ref:J,pos:()=>J.g.position,vel:()=>JET2._v.set(J.ux*J.v,0,J.uz*J.v),alive:()=>ML2.air.jet===J&&!J.down,hit:(at)=>{try{saltDestKill(J.e,at,true);}catch(e){}J.down=true;}}));}catch(e){}
  try{if(typeof helmTarget==='function'){HELM._v=HELM._v||new G.THREE.Vector3();for(const s of SH.list)if(!s.dead&&s.mode!=='fall')look(s._tg2||(s._tg2=helmTarget('sh',s)));
      for(const m of WAR.msl)if(m.kind==='cruise'&&!m.own&&!m.dead&&m.hp>0&&m.hp<1e8)look(m._tg2||(m._tg2=helmTarget('msl',m)));
      if(ML2.air.rec&&!ML2.air.rec.down)look(helmTarget('rec',ML2.air.rec));}}catch(e){}
  return best;
}
function jet2Threat(G,ref){
  try{let n=0;for(const s of SH.list)if(!s.dead&&s.mode!=='fall'&&Math.hypot(s.pos.x-ref.x,s.pos.z-ref.z)<2200)n++;if(n>=3)return 'sh';}catch(e){}
  try{for(const m of WAR.msl)if(m.kind==='cruise'&&!m.own&&!m.dead)return 'msl';}catch(e){}
  try{if(HELE.list.some(h=>!h.dead&&!h.gone&&h.st!=='down'&&h.t>JET2.heliWait))return 'heli';}catch(e){}
  if(JET2.list.some(o=>o.side==='enemy'&&!o.down))return 'jet';return null;
}
function jet2Spawn(G,side,role,ref,o){
  const T=G.THREE;o=o||{};const a=o.a!=null?o.a:Math.random()*6.283,d=o.d||3600,g0=saltH(ref.x,ref.z),alt=g0+(o.alt||(role==='run'?150+Math.random()*40:500+Math.random()*180));
  const pos=new T.Vector3(ref.x+Math.cos(a)*d,alt,ref.z+Math.sin(a)*d),dir=new T.Vector3(ref.x-pos.x,0,ref.z-pos.z).normalize(),j=jet2Make(G,side,pos,dir,role);if(j){j.a0=a;j.altA=alt;}return j;
}
function jet2Init(G){
  JET2._v=new G.THREE.Vector3();try{if(typeof WAR_LBL!=='undefined')WAR_LBL.jet='літак';}catch(e){}
  if(typeof warTargets==='function'){const o=warTargets;warTargets=function(G2){const out=o.apply(this,arguments);try{if(SALT_FEAT.jet2!==false)for(const j of JET2.list)if(j.side==='enemy'&&!j.down&&!j.gone)out.push({ref:j,kind:'jet',h:4,w:14,c:()=>WAR._c.copy(j.pos)});}catch(e){}return out;};}
  try{(HELM.tsrc||(HELM.tsrc=[])).push(()=>{const L=[];for(const j of JET2.list)if(j.side==='enemy'&&!j.down&&!j.gone&&j.pos.y-saltH(j.pos.x,j.pos.z)<900){j._tg.say='Борт: ворожий літак — пуск!';L.push(j._tg);}return L;});}catch(e){}
}
function jet2Step(G,dt){
  if(!jet2Ready()){try{if(typeof ml2Load==='function')ml2Load('air');}catch(e){}return;}
  const T=G.THREE,ref=typeof warRef==='function'?warRef():G.player.pos,play=typeof WAR!=='undefined'&&SALT_FEAT.war!==false,lite=!!SALT.lite;
  helxCore(G,dt);if(!JET2.fin)jet2Fin();
  const own=JET2.list.find(j=>j.side==='own'&&!j.down),foe=JET2.list.find(j=>j.side==='enemy'&&!j.down);
  /* чергування нашого й виліт на загрозу */
  if(play&&!own){JET2.capT-=dt;const thr=X43.t-JET2.lastOwn>75?jet2Threat(G,ref):null;
    if(JET2.capT<=0||thr){JET2.capT=(150+Math.random()*120)*(lite?1.5:1);const j=jet2Spawn(G,'own','cap',ref);if(j){if(thr){JET2.stat.scr++;jet2Say(thr==='sh'?'«Привид» іде на перехоплення шахедів.':thr==='msl'?'«Привид» піднявся по крилатій ракеті.':thr==='heli'?'«Привид» іде по ворожому гелікоптеру.':'«Привид» іде на перехоплення!',3.2,true);}else jet2Say('«Привид» у повітрі — прикриває район.',3);}}}
  /* ворожий штурмовий захід */
  if(play&&(JET2.runT-=dt)<=0){JET2.runT=(180+Math.random()*130)*(lite?1.5:1);if(!foe){const tg=typeof heleTarget==='function'?heleTarget(G,null):{x:ref.x,z:ref.z},a=Math.random()*6.283,j=jet2Spawn(G,'enemy','run',{x:tg.x,z:tg.z},{a:a,d:3400});
      if(j){j.tgp=tg;JET2.stat.run++;j.warn=false;}}}
  /* ворожий винищувач «на вільному полюванні» → повітряний бій */
  if(play&&(JET2.duelT-=dt)<=0){JET2.duelT=(240+Math.random()*130)*(lite?1.6:1);if(!foe){const a=Math.random()*6.283,j=jet2Spawn(G,'enemy','duel',ref,{a:a,d:4200,alt:520+Math.random()*160});
      if(j){JET2.stat.duel++;j.life=75;jet2Say('У небі ворожий винищувач!',3,true);if(!own){const o2=jet2Spawn(G,'own','cap',ref,{a:a+Math.PI,d:3800});if(o2)jet2Say('«Привид» піднявся назустріч.',2.6);}}}}
  /* удар по землі за захватом гравця */
  JET2.gsT-=dt;
  try{const L=WAR.lock;if(L&&L.ref&&!HELX_AIR[L.kind]&&helxAlive(L.ref)){if(JET2.lockRef!==L.ref){JET2.lockRef=L.ref;JET2.lockT=0;}JET2.lockT+=dt;
      const heli=typeof HELM!=='undefined'&&HELM.list.some(h=>!h.dead&&!h.gone&&h.st!=='down'&&h.st!=='out'&&!h.land&&(h.agm>0||h.nar>0));
      if(play&&JET2.lockT>3.5&&JET2.gsT<=0&&!heli&&(HELX.claim.get(L.ref)||0)<X43.t){const c=L.c(),tx=c.x,tz=c.z;
        if(!helxSafe(G,tx,tz,30)){JET2.gsT=12;JET2.stat.strikeNo++;jet2Say('«Привид»: свої поруч із ціллю — не працюю.',3,true);}
        else{let j=own&&own.st!=='out'&&own.st!=='strike'?own:null;if(!j)j=jet2Spawn(G,'own','cap',{x:tx,z:tz},{d:3000,alt:420});
          if(j){JET2.gsT=115;j.st='strike';j.stg=helxGroundTarget(L.ref,L.kind,()=>L.c());j.sk=0;j.life=Math.max(j.life,j.t+45);HELX.claim.set(L.ref,X43.t+25);JET2.stat.strike++;jet2Say('«Привид»: ціль прийняв, заходжу. Тримай захват!',3.2,true);}}}}
    else{JET2.lockRef=null;JET2.lockT=0;}}catch(e){}
  for(let i=JET2.list.length-1;i>=0;i--){const j=JET2.list[i];j.t+=dt;
    if(j.down){let done=false;try{done=ml2Fall(j,dt,true);}catch(e){done=true;}if(done)jet2Drop(j);continue;}
    try{jet2Update(G,j,dt,ref);}catch(e){jet2Drop(j);throw e;}
    if(!j.gone){jet2Snd(G,j);if(Math.hypot(j.pos.x-ref.x,j.pos.z-ref.z)>5600&&j.t>12)jet2Drop(j);}}
}
/* де на моделі кілі: найвищі точки задньої третини (один раз) */
function jet2Fin(){
  JET2.fin=[];try{const A=ml2Air('a_ftr'),T=SALT.G.THREE,bb=A.M.bb,zr=bb[2]+(bb[5]-bb[2])*.3,v=new T.Vector3();let top=-1e9,P=[];A.g.updateMatrixWorld(true);
    A.g.traverse(m=>{if(!m.isMesh||!m.geometry||!m.geometry.attributes.position)return;const a=m.geometry.attributes.position;for(let i=0;i<a.count;i+=3){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);if(v.z<zr){P.push([v.x,v.y,v.z]);if(v.y>top)top=v.y;}}});
    const hi=P.filter(q=>q[1]>top-.9);let l=hi.filter(q=>q[0]<-.25),r=hi.filter(q=>q[0]>.25),c=hi.filter(q=>Math.abs(q[0])<=.25);const av=L=>{let x=0,y=0,z=0;for(const q of L){x+=q[0];y+=q[1];z+=q[2];}return [x/L.length,y/L.length,z/L.length];};
    if(l.length>4&&r.length>4&&l.length+r.length>c.length){const a=av(l),b=av(r);JET2.fin=[[a[0]-.06,a[1]-.55,a[2]],[b[0]+.06,b[1]-.55,b[2]]];}
    else if(hi.length){const a=av(hi);JET2.fin=[[a[0]-.09,a[1]-.6,a[2]],[a[0]+.09,a[1]-.6,a[2]]];}
    JET2.bb=bb;SALT.G.scene.remove(A.g);}catch(e){}
}
function jet2Update(G,j,dt,ref){
  const T=G.THREE,p=j.pos,gy=saltH(p.x,p.z);let v=225,g=5.5,minA=90;
  /* по мені пустили ракету → пастки й зрив */
  if(!j.wchk||X43.t-j.wchk>.4){j.wchk=X43.t;const m=HELM.tgd.get(j);if(m&&!j.warned){j.warned=m;j.brk=X43.t;try{helxFlares(G,j,6);}catch(e){}}else if(!m)j.warned=null;}
  const brk=j.brk&&X43.t-j.brk<2.6;
  if(j.side==='own'){
    if(j.st==='strike'){const tg=j.stg;if(!tg||!tg.alive()||j.sk>=2){if(j.sk>=2)jet2Say('«Привид»: відпрацював по цілі.',2.6);else if(j.sk===0)jet2Say('«Привид»: ціль втрачено, відбій.',2.6);j.st='cap';j.stg=null;}
      else{const tp=tg.pos(),d=Math.hypot(tp.x-p.x,tp.z-p.z),ty=tp.y+Math.max(160,Math.min(420,d*.16));jet2Aim(j,tp.x,d<1900?tp.y+40:ty,tp.z);v=215;minA=70;
        const off=jet2Off(j,tp.x,tp.y,tp.z);j.cd-=dt;
        if(d<1750&&d>520&&off<.3&&j.cd<=0){if(!helxSafe(G,tp.x,tp.z,30)){j.sk=2;jet2Say('«Привид»: свої поруч — не пускаю.',2.6,true);}else{j.cd=.4;j.sk++;const s=p.clone().addScaledVector(j.u,6);s.y-=1.2;helxRocket(G,s,new T.Vector3(tp.x,tp.y+.8,tp.z),tg,'agm','own',j.vel);if(j.sk===1)jet2Say('«Привид»: пуск по цілі!',2.4,true);}}
        if(d<=520){j.sk=Math.max(j.sk,2);}}}
    if(j.st!=='strike'){
      if((j.scanT-=dt)<=0){j.scanT=.5;j.tg=j.ammo>0?jet2Scan(G,j):null;}
      if(j.t>j.life||j.ammo<=0&&j.st!=='out'){if(j.st!=='out'){j.st='out';if(j.ammo<=0)jet2Say('«Привид»: відстрілявся, йду на базу.',2.6);}}
      if(j.st==='out'){const dx=p.x-ref.x,dz=p.z-ref.z,l=Math.hypot(dx,dz)||1;j.w.set(dx/l,.12,dz/l);v=250;}
      else if(j.tg&&j.tg.alive()){const tp=j.tg.pos(),tv=j.tg.vel(),d=p.distanceTo(tp),tgo=d/600,ax=tp.x+tv.x*tgo,ay=Math.max(tp.y+tv.y*tgo,gy+110),az=tp.z+tv.z*tgo;jet2Aim(j,ax,ay,az);g=7;v=240;
        const off=jet2Off(j,tp.x,tp.y,tp.z);j.cd-=dt;
        if(j.cd<=0&&d<3800&&d>260&&off<.5){j.cd=2+Math.random();j.ammo--;JET2.stat.aam++;const s=p.clone().addScaledVector(j.u,5);s.y-=1;helxLaunch(G,s,j.vel.clone().addScaledVector(j.u,40),j.tg,j,null);
          jet2Say(j.tg.kind==='sh'?'«Привид»: пуск по шахеду.':j.tg.kind==='msl'?'«Привид»: пуск по ракеті.':j.tg.kind==='jet'?'«Привид»: пуск по літаку!':j.tg.kind==='heli'?'«Привид»: пуск по гелікоптеру!':'«Привид»: пуск.',2.2);j.tg=null;j.scanT=.8;}
        if(d<420){j.brk=X43.t;}}
      else{const dx=p.x-ref.x,dz=p.z-ref.z,d=Math.hypot(dx,dz)||1,tx=-dz/d*j.dirS,tz=dx/d*j.dirS,k=Math.max(-1,Math.min(1,(j.R-d)/500));j.w.set(tx+dx/d*k,Math.max(-.25,Math.min(.25,(gy+j.alt-p.y)*.004)),tz+dx/d*0+dz/d*k);}}
    if(brk&&j.st!=='strike'){const a=j.yaw+1.35*j.dirS;j.w.set(Math.sin(a),.18,Math.cos(a));g=8;}
  }else{
    const ownJ=JET2.list.find(o=>o.side==='own'&&!o.down&&!o.gone);
    if(j.role==='run'){const tg=j.tgp||{x:ref.x,z:ref.z},d=Math.hypot(tg.x-p.x,tg.z-p.z),ty=saltH(tg.x,tg.z);v=210;minA=80;
      if(j.st==='in'){jet2Aim(j,tg.x,ty+Math.max(40,Math.min(170,d*.13)),tg.z);
        if(!j.warn&&d<2300){j.warn=true;try{const dir=typeof shCompass==='function'?shCompass(Math.cos(j.a0),Math.sin(j.a0)):'';warRadio('Штурмовик заходить'+(dir?' з '+dir:'')+'! В укриття!',3.6);sfx('alert',null,.7,1);}catch(e){}}
        if(d<1150&&d>520&&jet2Off(j,tg.x,ty,tg.z)<.2){j.st='fire';j.fk=0;j.ft=0;}else if(d<=520){j.st='egress';try{helxFlares(G,j,6);}catch(e){}}}
      else if(j.st==='fire'){jet2Aim(j,tg.x,ty+30,tg.z);j.ft-=dt;if(j.ft<=0&&j.fk<10){j.ft=.09;j.fk++;JET2.stat.rockets++;const s=p.clone().addScaledVector(j.u,5),sd=j.fk%2?1:-1;s.x+=j.u.z*sd*2.2;s.z-=j.u.x*sd*2.2;s.y-=.9;
          const ax=tg.x+(Math.random()-.5)*26,az=tg.z+(Math.random()-.5)*26;try{helxRocket(G,s,new T.Vector3(ax,saltH(ax,az)+.4,az),null,'nar','enemy',j.vel);}catch(e){}}
        if(j.fk>=10||d<430){j.st='egress';try{helxFlares(G,j,8);}catch(e){}}}
      else{const a=j.yaw+(j.dirS*.5);j.w.set(Math.sin(a),.34,Math.cos(a));v=250;g=6;}}
    else{/* duel */
      if(j.t>j.life&&j.st!=='out')j.st='out';
      let tg=null;if(j.st!=='out'){if(ownJ)tg=ownJ._tg;else if(j.ammo>0&&j.t>8){try{const h=HELM.list.find(q=>!q.dead&&!q.gone&&q.st!=='down'&&!(q.land&&q.land.st==='ground'));if(h)tg=h._tg3||(h._tg3=helxHeliTarget(h));}catch(e){}}}
      if(j.st==='out'||!tg){const dx=p.x-ref.x,dz=p.z-ref.z,l=Math.hypot(dx,dz)||1;if(j.st==='out'||j.t>20){j.st='out';j.w.set(dx/l,.1,dz/l);v=250;}else{const tx=-dz/l*j.dirS,tz=dx/l*j.dirS,k=Math.max(-1,Math.min(1,(1500-l)/500));j.w.set(tx+dx/l*k,Math.max(-.2,Math.min(.2,(gy+600-p.y)*.004)),tz+dz/l*k);}}
      else{const tp=tg.pos(),tv=tg.vel(),d=p.distanceTo(tp),tgo=d/600;jet2Aim(j,tp.x+tv.x*tgo,Math.max(tp.y+tv.y*tgo,gy+110),tp.z+tv.z*tgo);g=7;v=240;const off=jet2Off(j,tp.x,tp.y,tp.z);j.cd-=dt;
        if(j.cd<=0&&d<3200&&d>300&&off<.42&&j.ammo>0&&!HELM.tgd.has(tg.ref)){j.cd=5+Math.random()*3;j.ammo--;JET2.stat.aam++;const s=p.clone().addScaledVector(j.u,5);s.y-=1;helxLaunch(G,s,j.vel.clone().addScaledVector(j.u,40),tg,j,null);
          if(tg.ref&&tg.ref.side==='own'&&tg.kind==='jet')jet2Say('По «Привиду» пуск! Маневруй!',2.4);else if(tg.ref&&tg.ref.side==='own')try{helxFlares(G,tg.ref,8);helxSay('Ворожий літак пустив ракету по нашому борту!',3,true);}catch(e){}}
        if(d<420)j.brk=X43.t;}
      if(brk){const a=j.yaw-1.35*j.dirS;j.w.set(Math.sin(a),.15,Math.cos(a));g=8;}}
  }
  jet2Fly(j,dt,v,g,minA);
}
x43Mod('jet2',jet2Init,jet2Step);
