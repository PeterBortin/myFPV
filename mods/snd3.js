/* ===== 1141: звук на відстані, ляскіт кулі, глушіння від вибуху (прапорець SALT_FEAT.snd3) =====
   · Швидкість звуку 343 м/с: постріли ботів і гармат (sfx), вибухи й постріли зі звуків рушія приходять із запізненням d/343 (ближче 17 м — одразу).
     Вибух рушія (fx.explosion → подія explosion) видно одразу, а його звук рушія зсувається на той самий час; черга warLate, де затримка вже була, не подвоюється.
   · Надзвукова куля: коли ворожа куля проходить до 7 м від вуха, спершу ляскає її ударна хвиля (синтез N-хвилі з відлунням), потім доходить постріл.
   · Близький вибух: світ глухне на 2–4 с (фільтр нижніх частот до кількохсот герц і тихіше), повертається плавно; у вухах дзвенить.
   Як: усе, що в грі йшло прямо в динаміки (ctx.destination), іде через спільний вузол майстра — фільтр і гучність. З'єднання перехоплюються
   на рівні AudioNode.connect ще до старту рушія; з вимкненим прапорцем (?off=snd3) вони йдуть напряму, як раніше. */
const SND3={m:new Map(),dly:0,noDly:0,inES:0,esD:-1,raw:null,deafU:0,stat:{redir:0,delayed:0,evDefer:0,crack:0,deaf:0,ring:0}};
const SND3_GUN={rifle:1,mg:1,sniper:1,hound:1,arty:1,launch:1,bomb:1,ruin:1};
const SND3_ENG={explosion:1,explosion_big:1,gull_fire:1,hound_fire:1,container_bang:1,relay_cut:1,rifle_shot:1,pistol_shot:1};
function snd3Master(ctx){
  let M=SND3.m.get(ctx);if(M!==undefined)return M;M=null;
  try{if(typeof OfflineAudioContext!=='undefined'&&ctx instanceof OfflineAudioContext){SND3.m.set(ctx,null);return null;}
    const raw=SND3.raw,inp=ctx.createGain(),lp=ctx.createBiquadFilter(),g=ctx.createGain();lp.type='lowpass';lp.frequency.value=20000;lp.Q.value=-3;
    raw.call(inp,lp);raw.call(lp,g);raw.call(g,ctx.destination);M={inp:inp,lp:lp,g:g};}catch(e){M=null;}
  SND3.m.set(ctx,M);return M;
}
(function snd3Patch(){
  try{
    if(typeof AudioNode==='undefined'||AudioNode.prototype.__s3)return;
    const P=AudioNode.prototype,oc=P.connect,od=P.disconnect;P.__s3={oc:oc,od:od};SND3.raw=oc;
    const isDst=d=>!!d&&typeof AudioDestinationNode!=='undefined'&&d instanceof AudioDestinationNode;
    P.connect=function(d){
      if(isDst(d)&&SALT_FEAT.snd3!==false){const M=snd3Master(d.context);if(M){SND3.stat.redir++;const a=Array.prototype.slice.call(arguments);a[0]=M.inp;return oc.apply(this,a);}}
      return oc.apply(this,arguments);};
    P.disconnect=function(d){
      if(isDst(d)){const M=SND3.m.get(d.context);if(M){try{const a=Array.prototype.slice.call(arguments);a[0]=M.inp;return od.apply(this,a);}catch(e){}}}
      return od.apply(this,arguments);};
    /* відкладений старт буферів — лише поки синхронно обробляється далекий вибух рушія (SND3.dly) */
    const SP=typeof AudioBufferSourceNode!=='undefined'?AudioBufferSourceNode.prototype:null;
    if(SP&&!SP.__s3){const os=SP.start;SP.__s3=os;SP.start=function(w){
      if(SND3.dly>0&&SALT_FEAT.snd3!==false){const now=this.context.currentTime;if(!(+w>now+.005)){const a=Array.prototype.slice.call(arguments);a[0]=now+SND3.dly;SND3.stat.delayed++;return os.apply(this,a);}}
      return os.apply(this,arguments);};}
  }catch(e){}
})();
function snd3Lis(){try{return SALT.G.camera.position;}catch(e){return null;}}
/* затримка для sfx(): абсолютний час старту або 0 (одразу) */
function snd3Delay(name,pos,ctx){
  if(SALT_FEAT.snd3===false||!pos||SND3.noDly>0||SND3.dly>0||!SND3_GUN[name]||!ctx)return 0;
  const c=snd3Lis();if(!c)return 0;const d=Math.hypot(pos.x-c.x,pos.y-c.y,pos.z-c.z);if(d<17)return 0;SND3.stat.delayed++;return ctx.currentTime+Math.min(3,d/343);
}
function snd3Init(G){
  /* звуки рушія з місцем у світі (виклики з гри: warSnd) */
  const A=G.audio;if(A&&A.play&&!A.__s3){const op=A.play;A.__s3=op;A.play=function(name,o){
    if(SALT_FEAT.snd3!==false&&o&&o.pos&&!o.delay&&SND3.noDly<=0&&SND3.dly<=0&&SND3_ENG[name]){const c=snd3Lis();
      if(c){const p=o.pos,d=Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z);if(d>=17){o=Object.assign({},o,{delay:Math.min(3,d/343)});SND3.stat.delayed++;}}}
    return op.call(this,name,o);};}
  /* черга warLate уже чекає d/343 — усередині неї нічого не затримуємо вдруге */
  if(typeof warLate==='function'&&!warLate.__s3){const o=warLate;warLate=function(pos,fn){return o.call(this,pos,typeof fn==='function'?function(){SND3.noDly++;try{return fn.apply(this,arguments);}finally{SND3.noDly--;}}:fn);};warLate.__s3=1;}
  /* подія вибуху: спалах і уламки — одразу, звук рушія — через d/343 */
  const E=G.events;if(E&&E.emit&&!E.__s3){const oe=E.emit;E.__s3=oe;E.emit=function(name,p){
    if(name==='explosion'&&p&&p.pos&&SALT_FEAT.snd3!==false&&SND3.dly<=0&&SND3.noDly<=0){const c=snd3Lis();
      if(c){const d=Math.hypot(p.pos.x-c.x,p.pos.y-c.y,p.pos.z-c.z);if(d>=17){SND3.dly=Math.min(3,d/343);SND3.stat.evDefer++;try{return oe.apply(this,arguments);}finally{SND3.dly=0;}}}}
    return oe.apply(this,arguments);};}
  /* постріл ворога: куля повз вухо */
  const C=G.combat;if(C&&C.enemyShot&&!C.__s3){const oes=C.enemyShot;C.__s3=oes;C.enemyShot=function(i,s,opt){
    SND3.inES++;SND3.esD=-1;let r;try{r=oes.apply(this,arguments);}finally{SND3.inES--;}
    if(r!==true&&i&&s)try{snd3Near(i,s,SND3.esD>0?SND3.esD:((opt&&opt.range)||200),'enemy');}catch(e){}
    return r;};}
  E.on('impact',h=>{if(!h||!h.point||h.from!=='enemy')return;if(SND3.inES>0){SND3.esD=h.dist||-1;return;}
    if(h.dir&&h.dist>0)try{const d=h.dir,o={x:h.point.x-d.x*h.dist,y:h.point.y-d.y*h.dist,z:h.point.z-d.z*h.dist};snd3Near(o,d,h.dist,'enemy');}catch(e){}});
  E.on('explosion',h=>{if(SALT_FEAT.snd3===false||!h||!h.pos)return;const c=snd3Lis();if(!c)return;
    const d=Math.hypot(h.pos.x-c.x,h.pos.y-c.y,h.pos.z-c.z),s=+h.size||1,R=5+s*6;if(d>R)return;let k=(1-d/R)*Math.min(1.2,.55+s*.3);
    try{const T=G.THREE,a=SND3._a||(SND3._a=new T.Vector3()),b=SND3._b||(SND3._b=new T.Vector3());a.set(h.pos.x,h.pos.y+.4,h.pos.z);b.copy(c);if(!G.physics.lineOfSight(a,b))k*=.5;}catch(e){}
    snd3Deaf(k);});
}
function snd3Step(G,dt){}
/* найближча точка траси кулі до слухача; o — початок, d — одиничний напрям, len — довжина */
function snd3Near(o,d,len,from){
  const c=snd3Lis();if(!c)return;const px=c.x-o.x,py=c.y-o.y,pz=c.z-o.z,t=px*d.x+py*d.y+pz*d.z;if(t<3||t>len+.5)return;
  const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t,m=Math.hypot(x-c.x,y-c.y,z-c.z);if(m>7)return;
  if(typeof fire3Supp==='function')try{fire3Supp(.38*(1-m/7));}catch(e){}
  if(SALT_FEAT.snd3===false||t<22)return;                                        /* ближче — ляскіт зливається з пострілом */
  const ctx=x41Ctx(),b=snd3CrackBuf();if(!ctx||!b)return;SND3.stat.crack++;
  x41Play(b,{gain:Math.min(1,.35+.7*(1-m/7)),pos:{x:x,y:y,z:z},ref:3,when:ctx.currentTime+Math.min(.9,t/800),rate:.95+Math.random()*.1});
}
/* N-хвиля надзвукової кулі: різкий стрибок тиску, спад і зворотний стрибок (~2 мс), сухий шум і відлуння від будинків */
function snd3CrackBuf(){return x41Buf('crack',.16,(a,sr,n)=>{
  const T=Math.max(4,Math.round(sr*.0022)),N=(o,g)=>{for(let i=0;i<T&&o+i<n;i++)a[o+i]+=g*(1-2*i/T);};
  N(0,1);for(let i=0;i<n;i++)a[i]+=(Math.random()*2-1)*.5*Math.exp(-i/sr/.0035);
  for(const e of [[.019,.34],[.033,.22],[.052,.15],[.078,.09],[.11,.05]]){const o=Math.round(sr*e[0]);N(o,e[1]);for(let i=0;i<sr*.012&&o+i<n;i++)a[o+i]+=(Math.random()*2-1)*e[1]*.35*Math.exp(-i/sr/.004);}
  let y=0,xp=0;for(let i=0;i<n;i++){const x=a[i];y=.86*(y+x-xp);xp=x;a[i]=y;}});}
/* оглушення: k 0..1 */
function snd3Deaf(k){
  if(!(k>=.12))return;const c=x41Ctx(),M=c&&SND3.m.get(c);if(!M)return;
  const t=c.currentTime,kk=Math.min(1,k),dur=1.4+2.6*kk,hold=dur*.35,cut=Math.max(220,2400-2100*kk),gl=1-.6*kk;SND3.stat.deaf++;
  try{const f=M.lp.frequency,gg=M.g.gain,f0=Math.max(cut,Math.min(20000,f.value||20000)),g0=Math.max(.05,Math.min(1,gg.value));
    f.cancelScheduledValues(t);f.setValueAtTime(f0,t);f.exponentialRampToValueAtTime(cut,t+.04);f.setValueAtTime(cut,t+hold);f.exponentialRampToValueAtTime(20000,t+dur);
    gg.cancelScheduledValues(t);gg.setValueAtTime(g0,t);gg.linearRampToValueAtTime(gl,t+.04);gg.setValueAtTime(gl,t+hold);gg.linearRampToValueAtTime(1,t+dur);}catch(e){}
  SND3.deafU=Math.max(SND3.deafU,performance.now()+dur*1000);
  if(kk>.32)snd3Ring(c,kk,dur);
}
/* дзвін у вухах: дві близькі синусоїди (биття), повз приглушення */
function snd3Ring(c,k,dur){
  try{const raw=SND3.raw,t=c.currentTime,o1=c.createOscillator(),o2=c.createOscillator(),g=c.createGain(),f0=3500+Math.random()*900,a=Math.min(.05,.018+.03*k)*.5;   /* 1143: писк у вухах удвічі тихший */
    o1.type='sine';o2.type='sine';o1.frequency.value=f0;o2.frequency.value=f0*1.0035;o1.connect(g);o2.connect(g);raw.call(g,c.destination);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.06);g.gain.setValueAtTime(a,t+dur*.45);g.gain.exponentialRampToValueAtTime(.0005,t+dur*1.15);
    o1.start(t);o2.start(t);o1.stop(t+dur*1.2);o2.stop(t+dur*1.2);o1.onended=()=>{try{o1.disconnect();o2.disconnect();g.disconnect();}catch(e){}};SND3.stat.ring++;}catch(e){}
}
