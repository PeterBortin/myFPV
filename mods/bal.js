/* ===== 1141: балістика, пробиття й рикошет (прапорець SALT_FEAT.bal) =====
   Обгортка зовні combat.playerShot (лише кулі гравця; влучання ворогів не змінено):
   · до 100 м — миттєво, як і було;
   · далі куля летить: 800 м/с, тяжіння 9,81 м/с², легкий опір повітря. Щокадру — відрізок шляху тим самим променем рушія: влучання в ботів, тіла,
     техніку, судна, ракети працюють як раніше, маркер і звук влучання — коли куля долетіла (на 300 м — ~0,4 с і ~0,4 м падіння).
     Зброя з дальністю від 250 м б'є до 600 м. Трасер летить зі швидкістю кулі.
   · пробиття: дерев'яний паркан до 0,6 м і дошки до 0,45 м — шкода ×0,55; профнастил, тонкий метал до 0,35 м — ×0,6; скло — ×0,85;
     легковик наскрізь (до 2,6 м по траєкторії) — ×0,45. Бетон, цегла, броня, дерева, стовпи — ні. На виході — слід і звук. Не більше двох перешкод.
   · рикошет: від металу й бетону під гострим кутом (з поверхнею < 15°), не частіше одного на кулю: шкода ×0,45, іскри, трасер, звук рикошету.
   · по дорозі куля б'є шибки (glass). */
const BAL={HS:100,V:800,G:9.81,DRAG:.45,MAX:600,list:[],trFix:null,kind:new WeakMap(),px:new WeakMap(),stat:{scan:0,proj:0,phit:0,pen:0,ric:0}};
function balInit(G){
  const C=G.combat;if(!C||C.__bal)return;const o=C.playerShot;C.__bal=o;
  C.playerShot=function(i,s,opt){if(SALT_FEAT.bal===false||!i||!s)return o.apply(this,arguments);try{return balShot(G,o,this,i,s,opt||{});}catch(e){saltFeatFail('bal',e);return o.apply(this,arguments);}};
  const fx=G.fx;if(fx&&fx.tracer&&!fx.__bal){const ft=fx.tracer;fx.__bal=ft;fx.tracer=function(a,b,q){
    const F=BAL.trFix;if(F&&b&&Math.abs(b.x-F.x)<.02&&Math.abs(b.y-F.y)<.02&&Math.abs(b.z-F.z)<.02){BAL.trFix=null;q=Object.assign({},q||{},{speed:BAL.V});}
    return ft.call(this,a,b,q);};}
}
/* один відрізок променем рушія; extra — не новий постріл (лічильник пострілів не росте) */
function balSeg(G,o,self,org,dir,dmg,len,extra){
  const S=G.combat.stats,hasG=typeof GORE!=='undefined',g0=hasG?GORE.shot:false;if(hasG)GORE.shot=true;let r=null;
  try{r=o.call(self,org,dir,{damage:dmg,range:len});}finally{if(hasG)GORE.shot=g0;}
  if(extra&&S&&S.shots>0)S.shots--;return r;
}
function balShot(G,o,self,i,s,opt){
  const T=G.THREE,dmg=opt.damage!=null?+opt.damage:28,rng=opt.range!=null?+opt.range:300;BAL.stat.scan++;
  const org=new T.Vector3(i.x,i.y,i.z),dir=new T.Vector3(s.x,s.y,s.z).normalize(),near=Math.min(rng,BAL.HS);
  const r=balSeg(G,o,self,org,dir,dmg,near,false);
  balGlass(org,dir,r?r.dist:near);
  if(r){try{balAfter(G,o,self,org,dir,r,dmg,near);}catch(e){saltFeatFail('bal',e);}return r;}
  if(rng>BAL.HS+.5){const p0=org.clone().addScaledVector(dir,near);balLaunch(o,self,p0,dir,dmg,rng>=250?BAL.MAX:rng,near);BAL.trFix={x:p0.x,y:p0.y,z:p0.z};
    return {point:p0,normal:dir.clone().negate(),dist:near,surface:null,enemy:null,dir:s,from:'player',inFlight:true};}
  return r;
}
function balGlass(o,d,dist){if(typeof glsShot==='function'&&SALT_FEAT.glass!==false)try{glsShot(o,d,dist,1);}catch(e){saltFeatFail('glass',e);}}
/* після першого влучання: пробиття й рикошет у межах lim від початку */
function balAfter(G,o,self,org,dir,r,dmg,lim){
  let cur=r,O=org,D=dir,d=dmg,pen=0,ric=0,used=r.dist||0;
  for(let k=0;k<4&&cur;k++){
    const veh=cur.enemy&&cur.enemy.type==='vehicle'?balProxy(cur.enemy):null;
    if(typeof glsCar==='function'&&SALT_FEAT.glass!==false)try{glsCar(O,D,cur,veh);}catch(e){saltFeatFail('glass',e);}
    if(cur.enemy&&!veh)break;
    let P=null;if(pen<2)P=veh?(veh.kind==='car'?balExitBB(cur.point,D,balBB(veh),2.6,.45):null):balPen(cur,D);
    if(P){pen++;BAL.stat.pen++;d*=P.k;
      if(!veh)try{G.events.emit('impact',{point:P.exit,normal:D.clone(),dist:used+P.th,surface:cur.surface,enemy:null,dir:D,from:'player',box:cur.box,exit:true});}catch(e){}
      O=P.exit.clone().addScaledVector(D,.03);const rem=lim-used-P.th;if(rem<.5||d<3)break;
      cur=balSeg(G,o,self,O,D,d,rem,true);balGlass(O,D,cur?cur.dist:rem);used+=P.th+(cur?cur.dist:rem);continue;}
    if(cur.enemy)break;
    const R=ric<1?balRic(cur,D):null;
    if(R){ric++;BAL.stat.ric++;d*=.45;const p=cur.point.clone().addScaledVector(cur.normal,.03),rem=Math.min(120,Math.max(8,lim-used)),nx=balSeg(G,o,self,p,R,d,rem,true);
      const end=nx?nx.point:p.clone().addScaledVector(R,Math.min(rem,30));
      try{G.fx.sparks(cur.point,R,String(cur.surface)==='metal'?10:5);G.fx.tracer(p,end,{speed:420,trail:false});G.audio.play('ricochet',{pos:cur.point,gain:.85,jitter:.15});}catch(e){}
      balGlass(p,R,nx?nx.dist:rem);O=p;D=R;cur=nx;used+=nx?nx.dist:rem;continue;}
    break;
  }
}
/* вихід крізь фізичну коробку */
function balPen(h,D){
  const b=h.box;if(!b||!b.min)return null;const sf=String(h.surface||'').toLowerCase(),tag=b.tag||'';
  if(tag==='tree'||tag==='pole'||tag==='door'&&sf!=='metal')return null;const kind=balKind(b);if(kind==='armor')return null;
  let lim,k;if(kind==='car'){lim=2.6;k=.45;}else if(sf==='wood'){lim=tag==='fence'?.6:.45;k=.55;}else if(sf==='metal'){lim=.35;k=.6;}else if(sf==='glass'){lim=.25;k=.85;}else return null;
  return balExitBB(h.point,D,b,lim,k);
}
function balExitBB(p,D,b,lim,k){
  if(!b||!p)return null;let t1=1e9;for(const a of ['x','y','z']){const v=D[a];if(Math.abs(v)<1e-9)continue;const t=((v>0?b.max[a]:b.min[a])-p[a])/v;if(t<t1)t1=t;}
  if(!(t1>0)||t1>lim)return null;return {exit:p.clone().addScaledVector(D,t1+.01),th:t1,k:k};
}
function balKind(b){if(!b||typeof b!=='object')return null;let k=BAL.kind.get(b);if(k!==undefined)return k;k=null;
  try{for(const e of DEST.list)if(e.boxes&&e.boxes.indexOf(b)>=0){k=e.kind==='car'?'car':(e.kind==='armor'||e.name==='nrk')?'armor':null;break;}
    if(!k)for(const c of LIFE.cars)if(c.box===b){k='car';break;}}catch(e){}
  BAL.kind.set(b,k);return k;}
/* проксі машини з кулі (saltHitsInit) → запис DEST або авто трафіку */
function balProxy(en){if(!en||typeof en!=='object')return null;let r=BAL.px.get(en);if(r!==undefined)return r;r=null;
  try{for(const e of DEST.list)if(e.px===en){r={e:e,kind:e.kind==='armor'||e.name==='nrk'?'armor':e.kind};break;}
    if(!r)for(const c of LIFE.cars)if(c.px===en){r={c:c,kind:'car'};break;}}catch(e){}
  BAL.px.set(en,r);return r;}
function balBB(v){if(v.e)return v.e.bb;const p=v.c.g.position,B=BAL._bb||(BAL._bb={min:{x:0,y:0,z:0},max:{x:0,y:0,z:0}});
  B.min.x=p.x-2.3;B.min.y=p.y;B.min.z=p.z-2.3;B.max.x=p.x+2.3;B.max.y=p.y+1.6;B.max.z=p.z+2.3;return B;}
/* рикошет: напрям відбиття з розкидом або null */
function balRic(h,D){
  const n=h.normal,sf=String(h.surface||'').toLowerCase();if(!n||!(sf==='metal'||sf==='concrete'))return null;
  const dn=D.x*n.x+D.y*n.y+D.z*n.z,lim=balKind(h.box)==='armor'?.4:.26;if(dn>=0||-dn>lim||Math.random()>.8)return null;
  const R=D.clone().addScaledVector(n,-2*dn);R.x+=(Math.random()-.5)*.08;R.y+=Math.random()*.05;R.z+=(Math.random()-.5)*.08;return R.normalize();
}
function balLaunch(o,self,p0,dir,dmg,max,trav){
  if(BAL.list.length>=40)BAL.list.shift();BAL.list.push({o:o,self:self,p:p0.clone(),v:dir.clone().multiplyScalar(BAL.V),dmg:dmg,trav:trav,max:max,age:0,wait:trav/BAL.V});BAL.stat.proj++;
}
function balStep(G,dt){
  const L=BAL.list;if(!L.length)return;const T=G.THREE,D=BAL._d||(BAL._d=new T.Vector3());
  for(let i=L.length-1;i>=0;i--){const b=L[i];b.age+=dt;if(b.wait>0){b.wait-=dt;continue;}                 /* перші 100 м куля пройшла миттєво — чекає свій час польоту */
    const v=b.v;v.multiplyScalar(Math.max(.5,1-BAL.DRAG*dt));v.y-=BAL.G*dt;const sp=v.length();if(!(sp>1)){L.splice(i,1);continue;}D.copy(v).multiplyScalar(1/sp);
    const len=Math.min(sp*dt,b.max-b.trav),dm=b.dmg*Math.max(.55,sp/BAL.V);
    const r=balSeg(G,b.o,b.self,b.p,D,dm,len,true);
    if(r){BAL.stat.phit++;balGlass(b.p,D,r.dist);try{G.fx.tracer(b.p.clone(),r.point.clone(),{speed:BAL.V,trail:false});}catch(e){}
      try{balAfter(G,b.o,b.self,b.p.clone(),D.clone(),r,dm,Math.min(60,b.max-b.trav));}catch(e){saltFeatFail('bal',e);}L.splice(i,1);continue;}
    balGlass(b.p,D,len);const p1=b.p.clone().addScaledVector(D,len);try{G.fx.tracer(b.p.clone(),p1,{speed:BAL.V,trail:false});}catch(e){}
    b.p.copy(p1);b.trav+=len;if(b.trav>=b.max-.01||b.age>2.5)L.splice(i,1);
  }
}
