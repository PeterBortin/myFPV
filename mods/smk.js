/* ===== 1141: димові гранати гравця (прапорець SALT_FEAT.smk) =====
   6 — кинути димову (з правої руки, та сама фізика польоту й відскоків, що й в осколкової, arms2). На старті 2, у схроні +2 (не більше 4); лічильник — поруч із гранатами.
   Через 1,4 с шашка шипить і дає хмару: за 3 с росте до ~7 м, тримається ~24 с, пливе за вітром рушія (fx.wind) і поволі тане.
   Крізь дим не бачать: боти (saltSee — і близько, не лише далі 10 м, як листя), дрони й роботи рушія (лінія видимості під час їхнього кроку).
   Кулі дим не зупиняє — стріляти навмання крізь нього можна, як і в житті. */
const SMK={n:2,max:4,list:[],cl:[],thr:0,inEn:0,el:null,stat:{thrown:0,clouds:0,cut:0}};
function smkInit(G){
  addEventListener('keydown',e=>{if(e.code!=='Digit6'||e.repeat||!SALT.on||SALT_FEAT.smk===false)return;const G=SALT.G;if(!G||!G.game||G.game.state!=='playing'||!x41Foot())return;e.preventDefault();smkThrow(G);},true);
  if(typeof saltSee==='function'&&!saltSee.__smk){const o=saltSee;saltSee=function(a,b){if(!o(a,b))return false;if(SALT_FEAT.smk===false||!SMK.cl.length)return true;try{return smkCut(a,b)<1.2;}catch(e){return true;}};saltSee.__smk=1;}
  const EN=G.enemies,PH=G.physics;
  if(EN&&EN.update&&!EN.__smk){const ou=EN.update;EN.__smk=ou;EN.update=function(){SMK.inEn++;try{return ou.apply(this,arguments);}finally{SMK.inEn--;}};}
  if(PH&&PH.lineOfSight&&!PH.__smk){const ol=PH.lineOfSight;PH.__smk=ol;PH.lineOfSight=function(a,b){const r=ol.apply(this,arguments);if(r&&SMK.inEn>0&&SMK.cl.length&&SALT_FEAT.smk!==false)try{if(smkCut(a,b)>=1.2){SMK.stat.cut++;return false;}}catch(e){}return r;};}
  if(typeof supOpen==='function'&&!supOpen.__smk){const o=supOpen;supOpen=function(G2,b){let add=0;if(SALT_FEAT.smk!==false){add=Math.min(2,SMK.max-SMK.n);SMK.n+=add;}
      const fm=saltFlyMsg;if(add>0)saltFlyMsg=function(s){return fm(String(s)+' · +'+add+' димові');};try{return o.apply(this,arguments);}finally{saltFlyMsg=fm;}};supOpen.__smk=1;}
  if(typeof armHud==='function'&&!armHud.__smk){const o=armHud;armHud=function(){const r=o.apply(this,arguments);try{smkHud();}catch(e){}return r;};armHud.__smk=1;}
}
/* скільки метрів відрізок a→b іде крізь хмари (на будь-якій відстані) */
function smkCut(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,L=Math.hypot(dx,dy,dz);if(L<.5)return 0;const ux=dx/L,uy=dy/L,uz=dz/L;let sum=0;
  for(const c of SMK.cl){if(c.r<.8)continue;const r=c.r*c.dens,px=c.x-a.x,py=c.y-a.y,pz=c.z-a.z,t=px*ux+py*uy+pz*uz,d2=px*px+py*py+pz*pz-t*t;if(d2>=r*r)continue;
    const hw=Math.sqrt(r*r-d2),t0=Math.max(.3,t-hw),t1=Math.min(L-.3,t+hw);if(t1>t0)sum+=t1-t0;}
  return sum;
}
function smkThrow(G){
  const P=G.player;if(SMK.thr>0||!P.alive||x41Busy())return;if(SMK.n<=0){try{saltFlyMsg('димових немає — шукай схрон');}catch(e){}return;}
  SMK.n--;SMK.thr=1;SMK.stat.thrown++;const T=G.THREE,d=new T.Vector3(),o=new T.Vector3();
  if(typeof armThrowDir==='function')armThrowDir(G,o,d);else{G.camera.getWorldDirection(d);d.y+=.22;d.normalize();o.copy(G.camera.position).addScaledVector(d,.45);}
  const m=smkMesh(G);m.position.copy(o);G.scene.add(m);SMK.list.push({m:m,p:o.clone(),v:d.multiplyScalar(17),st:{rest:false},t:0,fuse:1.4});
  try{sfx('wh',null,.6,1.05);warRadio('Дим!',1.2);}catch(e){}
  try{if(typeof BOTS!=='undefined')BOTS.heard={x:o.x,y:o.y,z:o.z,t:LIFE.t,boom:false};}catch(e){}
}
/* шашка: циліндр оливкового кольору, кришка, запал із кільцем (без написів) */
function smkMesh(G){
  const T=G.THREE,R=SMK.res||(SMK.res={b:new T.MeshStandardMaterial({color:0x4b5a3c,roughness:.55,metalness:.35}),c:new T.MeshStandardMaterial({color:0x2a2d2b,roughness:.4,metalness:.7}),r:new T.MeshStandardMaterial({color:0x9aa1a3,roughness:.3,metalness:.9})});
  const g=new T.Group(),body=new T.Mesh(new T.CylinderGeometry(.03,.03,.13,24),R.b);g.add(body);
  for(const y of [-.067,.067]){const k=new T.Mesh(new T.CylinderGeometry(.031,.031,.008,24),R.c);k.position.y=y;g.add(k);}
  const f=new T.Mesh(new T.CylinderGeometry(.012,.014,.03,16),R.c);f.position.y=.085;g.add(f);const ring=new T.Mesh(new T.TorusGeometry(.016,.0025,8,20),R.r);ring.position.set(.02,.095,0);ring.rotation.y=1.2;g.add(ring);
  g.traverse(q=>{if(q.isMesh)q.castShadow=true;});g.userData.noMerge=true;return g;
}
function smkStep(G,dt){
  SMK.thr=Math.max(0,SMK.thr-dt);const T=G.THREE;
  for(let i=SMK.list.length-1;i>=0;i--){const s=SMK.list[i];s.t+=dt;
    if(!s.st.rest){let r=0;if(typeof armGrenSim==='function'&&typeof ARM!=='undefined')r=armGrenSim(G,s.p,s.v,dt,s.st);else{s.v.y-=9.8*dt;s.p.addScaledVector(s.v,dt);const g=saltH(s.p.x,s.p.z)+.035;if(s.p.y<g){s.p.y=g;s.v.set(0,0,0);s.st.rest=true;}}
      if(r===1)try{sfx('wh',s.p,.5,1.8);}catch(e){}s.m.position.copy(s.p);s.m.rotation.x+=dt*8;s.m.rotation.z+=dt*5;}
    else if(!s.lay){s.lay=1;s.m.rotation.set(0,Math.random()*6.28,Math.PI/2);s.m.position.y=s.p.y+.0;}
    if(s.t>=s.fuse&&!s.cl){s.cl=smkCloud(G,s);}
    if(s.cl&&s.cl.dead||s.t>40){try{G.scene.remove(s.m);}catch(e){}SMK.list.splice(i,1);}
  }
  const W=G.fx&&G.fx.wind?G.fx.wind:{x:0,y:0,z:0};
  for(let i=SMK.cl.length-1;i>=0;i--){const c=SMK.cl[i];c.t+=dt;const life=c.life;
    /* хмара пливе за вітром, росте, наприкінці рідшає */
    c.x+=W.x*.55*dt+c.dx*dt;c.z+=W.z*.55*dt+c.dz*dt;c.r=Math.min(7.2,1+c.t*1.9)+Math.max(0,c.t-3)*.03;c.dens=c.t>life-5?Math.max(0,(life-c.t)/5):1;
    try{c.gy=SALT.relief?saltY(c.x,c.z):saltH(c.x,c.z);}catch(e){}c.y=c.gy+Math.min(2.2,.6+c.r*.25);
    smkVeil(c);
    if((c.em-=dt)<=0&&c.t<life-4){c.em=.07;const src=c.t<2.5,ox=src?c.sx:c.x+(Math.random()-.5)*c.r*1.3,oz=src?c.sz:c.z+(Math.random()-.5)*c.r*1.3;
      const oy=src?c.sy+.15:c.gy+.4+Math.random()*Math.min(3,c.r*.45);
      if(typeof vfxP==='function'&&typeof VFX!=='undefined'&&VFX.ok&&SALT_FEAT.vfx){const sh=.74+Math.random()*.06;
        vfxP(ox,oy,oz,W.x*.5+(Math.random()-.5)*.6,.12+Math.random()*.25,W.z*.5+(Math.random()-.5)*.6,6.5+Math.random()*3,1.6,src?4:6+Math.random()*2,sh,sh,sh*.97,.5,0,-.02,.25,0,0);}
      else if((c.em2=(c.em2||0)-1)<=0){c.em2=4;try{G.fx.smoke(new T.Vector3(ox,oy,oz),{size:2.6,life:6,rise:.25,count:1,color:0xd6d6d2,alpha:.55});}catch(e){}}}
    if(c.hiss&&c.t>life-6&&!c.hissOff){c.hissOff=1;try{const cx=x41Ctx();c.hiss.g.gain.setTargetAtTime(0,cx.currentTime,.8);c.hiss.src.stop(cx.currentTime+4);}catch(e){}}
    if(c.t>=life){c.dead=true;smkVeilDrop(c);SMK.cl.splice(i,1);}
  }
}
function smkCloud(G,s){
  const c={x:s.p.x,z:s.p.z,y:s.p.y,gy:s.p.y,sx:s.p.x,sy:s.p.y,sz:s.p.z,r:.6,dens:1,t:0,life:26,em:0,dx:(Math.random()-.5)*.25,dz:(Math.random()-.5)*.25,veil:null,dead:false};
  SMK.cl.push(c);SMK.stat.clouds++;
  try{const b=x41Buf('hiss',2,(a,sr,n)=>{const f=x41BP(3200,.6,sr);for(let i=0;i<n;i++)a[i]=x41BPs(f,Math.random()*2-1)*(.8+.2*Math.sin(i/sr*Math.PI*10));});
    c.hiss=x41Play(b,{pos:{x:s.p.x,y:s.p.y+.1,z:s.p.z},gain:.5,ref:3,loop:true});}catch(e){}
  return c;
}
/* хмара в ЗАВІСІ (veil, листя): та сама клітинка 24 м, переноситься, коли хмара перепливає */
function smkVeil(c){
  if(typeof VEIL==='undefined')return;const cs=VEIL.cs,k=(Math.floor(c.x/cs)+32768)*65536+(Math.floor(c.z/cs)+32768);
  if(!c.veil){c.veil={x:c.x,y:c.y,z:c.z,r:c.r,ch:{smoke:true,x41:true}};c.vk=null;}
  const v=c.veil;v.x=c.x;v.y=c.y;v.z=c.z;v.r=c.r*c.dens;
  if(c.vk!==k){smkVeilDrop(c);let l=VEIL.m.get(k);if(!l)VEIL.m.set(k,l=[]);l.push(v);c.vk=k;}
}
function smkVeilDrop(c){if(typeof VEIL==='undefined'||c.vk==null||!c.veil)return;const l=VEIL.m.get(c.vk);if(l){const i=l.indexOf(c.veil);if(i>=0)l.splice(i,1);if(!l.length)VEIL.m.delete(c.vk);}c.vk=null;}
function smkHud(){
  const h=typeof ARM!=='undefined'?ARM.el:null;if(!h||!h.classList.contains('on'))return;let s=h.querySelector('.x41smk');
  if(!s){s=document.createElement('span');s.className='x41smk';h.appendChild(s);SMK.hs='';}
  const t='<i>6</i>ДИМ <b>'+SMK.n+'</b>';if(SMK.hs!==t||s.innerHTML!==t){SMK.hs=t;s.innerHTML=t;}
}
