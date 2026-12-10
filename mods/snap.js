/* ===== 1141: чуйність і ясний сигнал влучання (прапорець SALT_FEAT.snap) =====
   · Миша без системного прискорення: requestPointerLock({unadjustedMovement:true}) там, де браузер це вміє (Windows, macOS, ChromeOS);
     відмова — звичайне захоплення, як і було. Згладжування погляду в рушії немає — рух миші йде в кут одразу.
   · Різкіший розгін і гальмування бійця (рушій: 34 / 26 → 44 / 34 м/с², у повітрі 9 → 10,5): рух відгукується майже миттєво.
   · Звуки влучання (синтез, «у навушниках», чути й оглушеним): тіло — глухий клац, голова — дзвінкий «дзень», машина-ворог (дрон, робот, броня, ракета) —
     металевий удар, вбивство — низький «тум» із клацом. Предмети й цивільні машини мовчать.
   Маркери влучання в голову (weak) і вбивства малює рушій — не дублюються. */
const SNAP={tun:null,raw:false,stat:{hit:0,head:0,kill:0,armor:0,lock:0,lockFail:0}};
function snapInit(G){
  try{const ud=navigator.userAgentData;SNAP.raw=!!(ud&&/Windows|macOS|Chrome OS|ChromeOS/i.test(ud.platform||''));}catch(e){SNAP.raw=false;}
  try{const E=Element.prototype,orq=E.requestPointerLock;if(orq&&!E.__snap){E.__snap=orq;
    E.requestPointerLock=function(opt){if(SALT_FEAT.snap===false||opt||!SNAP.raw)return orq.apply(this,arguments);let r;
      try{r=orq.call(this,{unadjustedMovement:true});}catch(e){SNAP.raw=false;return orq.call(this);}
      if(r&&typeof r.then==='function'){SNAP.stat.lock++;const el=this;return r.catch(()=>{SNAP.raw=false;SNAP.stat.lockFail++;return orq.call(el);});}
      return r;};}}catch(e){}
  const t=G.player&&G.player.tuning;if(t&&!SNAP.tun){SNAP.tun={ag:t.accelGround,dg:t.decelGround,aa:t.accelAir};t.accelGround=Math.max(t.accelGround||0,44);t.decelGround=Math.max(t.decelGround||0,34);t.accelAir=Math.max(t.accelAir||0,10.5);}
  G.events.on('player:hitEnemy',h=>{if(SALT_FEAT.snap===false||!h||!h.enemy)return;const e=h.enemy;if(e.type==='corpse'||e.type==='prop'&&!snapArmor(e)||e.type==='vehicle'||e.type==='swimmer')return;
    const flesh=!!e.side||e.type==='infantry'||e.type==='dog',head=flesh&&(h.part==='weak'||e.lastPart==='head');
    const k=h.killed?'kill':head?'head':flesh?'body':'armor';SNAP.stat.hit++;if(k==='kill')SNAP.stat.kill++;else if(k==='head')SNAP.stat.head++;else if(k==='armor')SNAP.stat.armor++;
    const b=snapBuf(k);if(b)x41Play(b,{gain:{body:.34,head:.42,armor:.3,kill:.5}[k],raw:true,rate:.97+Math.random()*.06});});
}
/* проксі предмета → броня ворога? (БТР, танк, НРК) */
function snapArmor(e){try{if(e.__ar!==undefined)return e.__ar;let r=false;for(const q of DEST.list)if(q.px===e){r=q.kind==='armor'||q.name==='nrk';break;}e.__ar=r;return r;}catch(_){return false;}}
function snapBuf(k){
  if(k==='body')return x41Buf('hs_body',.09,(a,sr,n)=>{const f=x41BP(2300,1.4,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=x41BPs(f,Math.random()*2-1)*Math.exp(-t/.012)*1.6+Math.sin(2*Math.PI*190*t)*Math.exp(-t/.018)*.8;}});
  if(k==='head')return x41Buf('hs_head',.16,(a,sr,n)=>{for(let i=0;i<n;i++){const t=i/sr;a[i]=(Math.sin(2*Math.PI*2650*t)+.6*Math.sin(2*Math.PI*3970*t)+.3*Math.sin(2*Math.PI*5310*t))*Math.exp(-t/.035)+(t<.002?(Math.random()*2-1):0);}});
  if(k==='armor')return x41Buf('hs_arm',.14,(a,sr,n)=>{const f=x41BP(1100,1.2,sr);for(let i=0;i<n;i++){const t=i/sr;a[i]=x41BPs(f,Math.random()*2-1)*Math.exp(-t/.02)*1.4+(Math.sin(2*Math.PI*520*t)+.7*Math.sin(2*Math.PI*790*t))*Math.exp(-t/.03)*.5;}});
  return x41Buf('hs_kill',.24,(a,sr,n)=>{let ph=0;for(let i=0;i<n;i++){const t=i/sr;ph+=2*Math.PI*(110-40*Math.min(1,t/.12))/sr;a[i]=Math.sin(ph)*Math.exp(-t/.06)+.55*Math.sin(2*Math.PI*1900*t)*Math.exp(-t/.022);}});
}
