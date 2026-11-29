/* ===== 1141: гравець під вогнем (прапорець SALT_FEAT.fire3) =====
   Придушення росте від куль повз вухо (snd3), влучань поруч, вибухів і влучань у самого гравця; за секунду тиші спадає.
   Що сильніше — то: розмиті краї кадру (те саме розмиття периферії, що й у прицілі рушія), блідіші кольори, сильніша хроматична аберація,
   сильніше хитання прицілу (move3) і здригання камери на кожну кулю повз (невеликий поштовх погляду + пружини feel.js).
   Мале здоров'я (< 38%): серцебиття «лаб-даб» (синтез), частішає, коли гірше; важке дихання — спільне з move3.
   Напрямок влучання (рушій) і здригання від влучання (feel.js) вже були — тут не дублюються. */
const FIRE3={S:0,Sd:0,last:-9,lo:0,beatT:0,base:{},set:{},stat:{supp:0,beat:0}};
function fire3Supp(a){
  if(SALT_FEAT.fire3===false||!(a>0))return;FIRE3.S=Math.min(1,FIRE3.S+a);FIRE3.last=X41.t;FIRE3.stat.supp++;
  try{const P=SALT.G.player;if(P&&P.alive&&a>.07&&!x41Busy()){const k=Math.min(1,a*2.2);P.pitch+=(.4+Math.random()*.6)*.0032*k;P.yaw+=(Math.random()-.5)*.0048*k;
    if(typeof FEEL!=='undefined'&&FEEL.on&&FEEL.s&&FEEL.s.fr){feelKick(FEEL.s.fr,(Math.random()<.5?-1:1)*.006*k);feelKick(FEEL.s.fp,.004*k);}}}catch(e){}
}
function fire3Init(G){
  const E=G.events;
  E.on('player:hit',h=>{fire3Supp(.22+Math.min(.5,((h&&h.amount)||8)/50));});
  E.on('explosion',h=>{if(!h||!h.pos)return;try{const d=h.pos.distanceTo(G.camera.position),R=12+(+h.size||1)*6;if(d<R)fire3Supp(.7*(1-d/R));}catch(e){}});
  E.on('impact',h=>{if(!h||!h.point||h.from!=='enemy')return;try{const d=h.point.distanceTo(G.camera.position);if(d<3.5)fire3Supp(.18*(1-d/3.5));}catch(e){}});
}
/* значення, яке рушій не переписує щокадру: своя база (якщо хтось змінив — нова база) */
function fire3Own(o,k,fn){const F=FIRE3,cur=o[k];let b=F.base[k];if(b===undefined||cur!==F.set[k])b=F.base[k]=cur;const v=fn(b);o[k]=v;F.set[k]=v;}
function fire3Step(G,dt){
  const F=FIRE3,P=G.player;if(X41.t-F.last>.9)F.S=Math.max(0,F.S-dt*.42);if(!P.alive||x41Busy())F.S=Math.max(0,F.S-dt*2);
  F.Sd+=(F.S-F.Sd)*Math.min(1,dt*(F.S>F.Sd?10:3));if(F.Sd<.002)F.Sd=0;
  const s=F.Sd,R=G.render;
  if(R&&R.post){if(s>0)R.post.ads=Math.max(R.post.ads||0,s*.7);if(typeof R.post.saturation==='number')fire3Own(R.post,'saturation',b=>b*(1-.32*s));}
  if(R&&R.tune&&typeof R.tune.ca==='number')fire3Own(R.tune,'ca',b=>b+s*.0032);
  /* серцебиття при малому здоров'ї */
  const h=P.alive&&!x41Busy()?P.health/(P.maxHealth||100):1;F.lo=Math.max(0,Math.min(1,(.38-h)/.3));
  if(F.lo>0){if((F.beatT-=dt)<=0){F.beatT=60/(72+62*F.lo);const b=fire3BeatBuf();if(b){x41Play(b,{gain:.22+.5*F.lo,raw:true});F.stat.beat++;}}}else F.beatT=0;
}
function fire3BeatBuf(){return x41Buf('beat',.42,(a,sr,n)=>{
  const th=(t0,f0,f1,dur,g)=>{const o=Math.round(t0*sr),m=Math.round(dur*sr);let ph=0;for(let i=0;i<m&&o+i<n;i++){const k=i/m;ph+=2*Math.PI*(f0+(f1-f0)*k)/sr;a[o+i]+=Math.sin(ph)*Math.sin(Math.PI*Math.min(1,k*4))*Math.exp(-k*4.5)*g;}};
  th(0,62,38,.12,1);th(.18,55,34,.1,.7);
  let y=0;for(let i=0;i<n;i++){const t=i/sr,e=Math.exp(-((t-.03)*(t-.03))/.0004)+.6*Math.exp(-((t-.2)*(t-.2))/.0003);y=y*.97+(Math.random()*2-1)*.03;a[i]+=y*e*1.5;}});}
