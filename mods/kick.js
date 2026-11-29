/* ===== 1141: двері складів вибиваються (прапорець SALT_FEAT.kick) =====
   У порожнистих цехах із мапи (shed2) бічні двері були завжди відчинені. Тепер приблизно в половини складів вони зачинені (за хешем складу):
   сталева стулка з ручкою на петлях і колайдер у прорізі. E поруч (обличчям до дверей) — удар ногою: стулка з гуркотом розлітається всередину
   (або назовні, якщо б'єш зсередини), прохід вільний. Вибух поруч — стулку зриває з петель, вона летить і падає. Вибиті двері пам'ятаються:
   після перебудови ділянки склад має звичайну відчинену стулку. Зачинена брама й зачинені двері — склад відкривається силою або вибухом. */
const KICK={done:new Set(),live:[],hintT:0,hint:null,stat:{doors:0,kick:0,blast:0}};
function kickHash(s,k){let h=2166136261;s=String(s)+'#'+k;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return ((h>>>0)%10000)/10000;}
/* з shed2Build замість відчиненої стулки: true — двері зачинені, стулку поставить цей модуль */
function kickShed(D,hp,vx,vz,nx,nz,dh,f,by){
  if(SALT_FEAT.kick===false||!D||!D.key||KICK.done.has(D.key)||kickHash(D.key,9)>=.5)return false;
  D.kd={hx:hp[0],hz:hp[1],vx:vx,vz:vz,nx:nx,nz:nz,sg:(nx*vz-nz*vx)>=0?1:-1,h:dh-.06,w:1.34,y0:by+f,st:'closed',ang:0,tgt:0,o:null,box:null,av:0,fly:null};KICK.stat.doors++;return true;
}
function kickInit(G){
  addEventListener('keydown',e=>{if(e.code!=='KeyE'||e.repeat||!SALT.on||SALT_FEAT.kick===false)return;const G=SALT.G;if(!G||!G.game||G.game.state!=='playing'||x41Busy()||!G.player.alive)return;
    const d=kickNear(G,1.7);if(!d)return;e.preventDefault();e.stopImmediatePropagation();kickDo(G,d);},true);
  if(typeof saltOn==='function')saltOn('chunkDisposed',ch=>{for(const D of KICK.live)if(D.ch===ch)kickFree(D);KICK.live=KICK.live.filter(D=>D.ch!==ch);});
}
function kickYaw(x,z){return Math.atan2(-z,x);}
function kickMake(G,D){
  const T=G.THREE,K=D.kd,g=new T.Group(),mt=(SALT.t&&SALT.t.mats)?SALT.t.mats.get('paint_grey'):new T.MeshStandardMaterial({color:0x8a8f92,roughness:.6,metalness:.3});
  const leaf=new T.Mesh(new T.BoxGeometry(K.w,K.h,.05),mt);leaf.position.set(K.w/2,0,0);leaf.castShadow=true;leaf.receiveShadow=true;g.add(leaf);
  const hm=(SALT.t&&SALT.t.mats)?SALT.t.mats.get('steel_dark'):mt;for(const sd of [-1,1]){const h=new T.Mesh(new T.BoxGeometry(.03,.03,.12),hm);h.position.set(K.w-.12,-.05,sd*.05);g.add(h);
    const b=new T.Mesh(new T.CylinderGeometry(.012,.012,.11,12),hm);b.rotation.x=Math.PI/2;b.position.set(K.w-.12,-.05+.0,sd*.11);g.add(b);}
  {const p=new T.Mesh(new T.BoxGeometry(K.w-.1,.25,.056),hm);p.position.set(K.w/2,-K.h/2+.16,0);g.add(p);}                                   /* відбійна пластина */
  g.position.set(K.hx,K.y0+K.h/2,K.hz);g.rotation.y=kickYaw(K.vx,K.vz);g.userData.noMerge=true;g.name='x41-door';G.scene.add(g);K.o=g;
  /* колайдер прорізу */
  const xs=[],zs=[];for(const s of [-.2,.06])for(const t of [0,K.w]){xs.push(K.hx+K.nx*s+K.vx*t);zs.push(K.hz+K.nz*s+K.vz*t);}
  try{K.box=G.physics.addBox([Math.min.apply(0,xs),K.y0,Math.min.apply(0,zs)],[Math.max.apply(0,xs),K.y0+K.h,Math.max.apply(0,zs)],{surface:'metal',tag:'door'});}catch(e){K.box=null;}
}
function kickFree(D){const K=D.kd;if(!K)return;const G=SALT.G;if(K.o)try{G.scene.remove(K.o);}catch(e){}K.o=null;if(K.box)try{G.physics.removeBox(K.box);}catch(e){}K.box=null;}
function kickNear(G,r){
  const P=G.player.pos,f=G.player.forward||{x:-Math.sin(G.player.yaw),z:-Math.cos(G.player.yaw)};let best=null,bd=r;
  for(const D of KICK.live){const K=D.kd;if(!K||K.st!=='closed'||!K.o)continue;const cx=K.hx+K.vx*K.w/2,cz=K.hz+K.vz*K.w/2,dx=cx-P.x,dz=cz-P.z,d=Math.hypot(dx,dz);
    if(d>bd||Math.abs(P.y+.9-(K.y0+K.h/2))>1.6)continue;if((dx*f.x+dz*f.z)/(d||1)<.35)continue;bd=d;best=D;}
  return best;
}
function kickDo(G,D){
  const K=D.kd,P=G.player.pos,cx=K.hx+K.vx*K.w/2,cz=K.hz+K.vz*K.w/2,out=(P.x-cx)*K.nx+(P.z-cz)*K.nz>0;KICK.stat.kick++;
  try{G.player.addShake&&G.player.addShake(.18);if(typeof FEEL!=='undefined'&&FEEL.on)feelKick(FEEL.s.dip,-.05);}catch(e){}
  try{G.audio.play('container_bang',{pos:{x:cx,y:K.y0+1,z:cz},gain:1.1,pitch:1.15});G.audio.play('impact_metal',{pos:{x:cx,y:K.y0+.5,z:cz},gain:1,pitch:.8});}catch(e){}
  if(K.box)try{G.physics.removeBox(K.box);}catch(e){}K.box=null;K.st='swing';const sd=out?-K.sg:K.sg;K.tgt=sd*1.75;K.av=sd*(9+Math.random()*3);KICK.done.add(D.key);
  try{if(typeof BOTS!=='undefined')BOTS.heard={x:cx,y:K.y0,z:cz,t:LIFE.t,boom:false};}catch(e){}
}
function kickBlast(at,R){
  if(SALT_FEAT.kick===false)return;const G=SALT.G,T=G.THREE;
  for(const D of KICK.live){const K=D.kd;if(!K||!K.o||K.st==='gone'||K.st==='fly')continue;const cx=K.hx+K.vx*K.w/2,cz=K.hz+K.vz*K.w/2,d=Math.hypot(cx-at.x,cz-at.z);if(d>R)continue;
    if(K.box)try{G.physics.removeBox(K.box);}catch(e){}K.box=null;KICK.done.add(D.key);KICK.stat.blast++;
    const l=d||1,sp=6+8*(1-d/R),o=K.o,c=new T.Vector3(K.w/2,0,0).applyQuaternion(o.quaternion).add(o.position);
    /* стулка зривається з петель: центр мас — точка обертання */
    const g=new T.Group();g.position.copy(c);g.quaternion.copy(o.quaternion);for(const ch of o.children.slice()){ch.position.x-=K.w/2;g.add(ch);}G.scene.remove(o);g.userData.noMerge=true;G.scene.add(g);K.o=g;
    K.fly={v:new T.Vector3((cx-at.x)/l*sp,3+Math.random()*2,(cz-at.z)/l*sp),w:new T.Vector3((Math.random()-.5)*8,(Math.random()-.5)*10,(Math.random()-.5)*8),t:0};K.st='fly';}
}
function kickStep(G,dt){
  if(!x41Foot())return;const P=G.player.pos;
  /* живі склади з дверима: стулка й колайдер — коли гравець ближче 90 м */
  if((KICK.scan=(KICK.scan||0)-dt)<=0){KICK.scan=.7;if(typeof SHED2!=='undefined')for(const D of SHED2.live){if(!D.kd||D.kd.st==='gone')continue;const d=Math.hypot(D.cx-P.x,D.cz-P.z);
      if(d<90&&!D.kd.o&&KICK.live.indexOf(D)<0){if(D.kd.st==='closed'&&KICK.done.has(D.key))D.kd.st='open';kickMake(G,D);if(D.kd.st==='open'){D.kd.ang=D.kd.sg*1.25;if(D.kd.box)try{G.physics.removeBox(D.kd.box);}catch(e){}D.kd.box=null;D.kd.o.rotation.y=kickYaw(D.kd.vx,D.kd.vz)+D.kd.ang;}KICK.live.push(D);}}
    KICK.live=KICK.live.filter(D=>{const ok=D.live!==false&&D.ch&&SALT.chunks.get(saltChunkKey(D.ch.ix,D.ch.iz))===D.ch;if(!ok)kickFree(D);return ok;});}
  for(const D of KICK.live){const K=D.kd;if(!K||!K.o)continue;
    if(K.st==='swing'){K.ang+=K.av*dt;const t=K.tgt;if(t>0?K.ang>=t:K.ang<=t){K.ang=t;if(!K.bnc){K.bnc=1;K.av=-K.av*.2;}else K.av=0;}                      /* вдарилась в упор — відскок і тертя петель */
      K.av*=Math.exp(-dt*(K.bnc?5:1.2));if(K.bnc&&Math.abs(K.av)<.08)K.st='open';K.o.rotation.y=kickYaw(K.vx,K.vz)+K.ang;}
    else if(K.st==='fly'){const F=K.fly,o=K.o;F.t+=dt;F.v.y-=9.8*dt;o.position.addScaledVector(F.v,dt);o.rotation.x+=F.w.x*dt;o.rotation.y+=F.w.y*dt;o.rotation.z+=F.w.z*dt;
      let g=SALT.relief?saltY(o.position.x,o.position.z):saltH(o.position.x,o.position.z);if(D.floorY&&Math.abs(o.position.y-D.floorY)<2.5)g=Math.max(g,D.floorY);
      if(o.position.y<=g+.04||F.t>4){o.position.y=g+.03;const yw=o.rotation.y;o.rotation.set(-Math.PI/2,0,0);o.rotateZ(yw);K.st='gone';
        try{G.audio.play('impact_metal',{pos:o.position,gain:.9,pitch:.6});}catch(e){}}}}
  /* підказка */
  if((KICK.hintT-=dt)<=0){KICK.hintT=.4;const d=x41Busy()?null:kickNear(G,2.3);if(d&&KICK.hint!==d){KICK.hint=d;try{saltFlyMsg('E — вибити двері');}catch(e){}}else if(!d)KICK.hint=null;}
}
