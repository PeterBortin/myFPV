/* ===== 1141: вибухова хвиля й осколки (прапорець SALT_FEAT.blast2) =====
   Поверх saltBlast (усі вибухи гри: гранати, РПГ, міни, ракети, техніка, бочки):
   · стіна між вибухом і бійцем захищає: за перешкодою шкода хвилі ×0,15 (лінія видимості від центру вибуху до грудей);
   · хвиля штовхає тіла (rag), зокрема ті, що вже лежать; предмети й уламки — як і було (push, DEST);
   · осколки: 20–40 видимих променів на всі боки — сліди на стінах, машинах, деревах, іскри на металі, б'ють шибки; поранення рахуються чесно:
     скільки осколків у середньому прилетить у ціль на цій відстані (площа тіла / площа сфери), за перешкодою — жодного; кожен — як куля (може бути
     поранення чи смерть від влучання в голову); гравцю — слабше. Свої (ЗСУ) осколками не ранені, як і хвилею;
   · вікна в радіусі ×1,8 б'ються (glass), зачинені двері складу поруч вилітають (kick).
   Повторний виклик того самого вибуху (граната кличе saltBlast двічі) осколків і скла вдруге не дає. */
const BL2={last:[],stat:{blast:0,frag:0,fragHit:0,cover:0,decal:0}};
function bl2Init(G){
  if(typeof saltBlast==='function'&&!saltBlast.__bl2){const o=saltBlast;saltBlast=function(at,rad,dmg,chain){
      if(SALT_FEAT.blast2===false||!at)return o.apply(this,arguments);let pre=null;try{pre=bl2Pre(at,rad||5);}catch(e){}
      const r=o.apply(this,arguments);try{bl2Post(SALT.G,at,rad||5,dmg||80,chain,pre);}catch(e){saltFeatFail('blast2',e);}return r;};saltBlast.__bl2=1;}
  if(typeof saltBotsBlast==='function'&&!saltBotsBlast.__bl2){const o=saltBotsBlast;saltBotsBlast=function(at,rad,dmg){
      if(SALT_FEAT.blast2===false||!at)return o.apply(this,arguments);let L=null;
      try{L=[];for(const b of LIFE.bots){if(!b.alive||b.side==='zsu')continue;const d=b.pos.distanceTo(at);if(d<rad)L.push([b,d,bl2Cover(at,b)]);}}catch(e){L=null;}
      if(!L)return o.apply(this,arguments);
      for(const q of L){const b=q[0];if(!b.alive)continue;if(q[2]<1)BL2.stat.cover++;try{b.damage(dmg*(1-q[1]/rad)*q[2],at,null,'body');}catch(e){}}};saltBotsBlast.__bl2=1;}
}
/* перешкода між центром вибуху й грудьми бійця */
function bl2Cover(at,b){
  try{const G=SALT.G,T=G.THREE,a=BL2._a||(BL2._a=new T.Vector3()),c=BL2._c||(BL2._c=new T.Vector3());a.set(at.x,Math.max(at.y,saltH(at.x,at.z))+.7,at.z);
    c.set(b.pos.x,b.pos.y+1.2,b.pos.z);if(G.physics.lineOfSight(a,c))return 1;c.y=b.pos.y+1.65;return G.physics.lineOfSight(a,c)?1:.15;}catch(e){return 1;}
}
function bl2Pre(at,rad){const L=[];for(const b of LIFE.bots)if(b.alive&&b.pos.distanceTo(at)<rad*1.6+1)L.push(b);return L;}
function bl2Post(G,at,rad,dmg,chain,pre){
  const now=X41.t;BL2.last=BL2.last.filter(q=>now-q.t<.25);const dup=BL2.last.some(q=>Math.hypot(q.x-at.x,q.y-at.y,q.z-at.z)<.8);
  if(pre)for(const b of pre)if(!b.alive)b._rgBlast={x:at.x,y:at.y,z:at.z,rad:rad,dmg:dmg,t:LIFE.t};
  if(dup)return;BL2.last.push({x:at.x,y:at.y,z:at.z,t:now});BL2.stat.blast++;
  if(typeof ragBlast==='function')try{ragBlast(at.x,at.y,at.z,rad,dmg);}catch(e){saltFeatFail('rag',e);}
  if(typeof glsBlast==='function'&&SALT_FEAT.glass!==false)try{glsBlast(at,rad*1.8,rad);}catch(e){saltFeatFail('glass',e);}
  if(typeof kickBlast==='function'&&SALT_FEAT.kick!==false)try{kickBlast(at,4.5+rad*.2);}catch(e){saltFeatFail('kick',e);}
  if(rad>=3&&!chain)bl2Frags(G,at,rad,dmg);
}
function bl2Frags(G,at,rad,dmg){
  const T=G.THREE,N=Math.round(Math.max(20,Math.min(40,rad*4))),R=rad*3.2,o=new T.Vector3(),d=new T.Vector3();let dec=0;
  for(let k=0;k<N;k++){const y=-.35+Math.random()*1.25,a=Math.random()*6.283,s=Math.sqrt(Math.max(0,1-y*y));d.set(Math.cos(a)*s,y,Math.sin(a)*s).normalize();
    o.set(at.x,at.y+.25,at.z).addScaledVector(d,.15);let h=null;try{h=G.physics.raycast(o,d,R);}catch(e){}BL2.stat.frag++;
    if(h&&h.box&&h.dist>.5&&dec<18){dec++;BL2.stat.decal++;const sf=String(h.surface||'');
      try{G.fx.decal(h.point,h.normal,sf==='metal'?'bullet_metal':sf==='wood'?'bullet_wood':'bullet_concrete');if(sf==='metal'&&Math.random()<.5)G.fx.sparks(h.point,h.normal,2);}catch(e){}}
    if(typeof glsShot==='function'&&SALT_FEAT.glass!==false)try{glsShot(o,d,h?h.dist:R,.8);}catch(e){}}
  /* поранення: очікувана кількість осколків у ціль, розподіл Пуассона */
  const Nf=120+rad*30,pois=l=>{let n=0,p=Math.exp(-l),s=p;const u=Math.random();while(u>s&&n<3){n++;p*=l/n;s+=p;}return n;},a3=new T.Vector3(at.x,at.y+.3,at.z),c=new T.Vector3();
  for(const b of LIFE.bots){if(!b.alive||b.side==='zsu')continue;const dd=b.pos.distanceTo(at);if(dd<rad*.5||dd>R)continue;
    const n=pois(Nf*(b.crouch||b.prone?.45:.75)/(4*Math.PI*dd*dd));if(!n)continue;c.set(b.pos.x,b.pos.y+1.1,b.pos.z);try{if(!G.physics.lineOfSight(a3,c))continue;}catch(e){}
    for(let i=0;i<n&&b.alive;i++){const pt=new T.Vector3(b.pos.x+(Math.random()-.5)*.4,b.pos.y+.3+Math.random()*1.45,b.pos.z+(Math.random()-.5)*.4),dir=pt.clone().sub(a3).normalize();
      BL2.stat.fragHit++;try{b.damage(8+10*(1-dd/R),pt,dir,null);}catch(e){}}}
  const P=G.player;if(P&&P.alive&&!P.invulnerable){const dd=P.pos.distanceTo(at);if(dd>rad*.6&&dd<R){const n=pois(Nf*(P.crouching?.45:.75)/(4*Math.PI*dd*dd));
    if(n){c.set(P.pos.x,P.pos.y+1.1,P.pos.z);let ok=true;try{ok=G.physics.lineOfSight(a3,c);}catch(e){}if(ok){BL2.stat.fragHit+=n;try{P.damage(n*(5+6*(1-dd/R)),at);}catch(e){}}}}}
}
