/* ===== 1141: фізика бою й відчуття шутера — координатор (прапорці SALT_FEAT.bal, rag, blast2, glass, kick, move3, smk, snd3, fire3, snap) =====
   Модулі нижче: балістика, пробиття й рикошет (bal) · тіла з фізикою (rag) · вибухова хвиля й осколки (blast2) · скло будинків і машин (glass) ·
   двері складів, що вибиваються (kick) · рух бійця: витривалість, дихання, хитання прицілу, нахил з оком, драбини, жорстке приземлення (move3) ·
   димові гранати гравця (smk) · звук на відстані, ляскіт кулі, глушіння від вибуху (snd3) · гравець під вогнем (fire3) · чуйність і сигнал влучання (snap).
   Усе — обгортки поверх наявних функцій рушія й гри: з вимкненим прапорцем кожна пропускає виклик далі без змін. Збій модуля → saltFeatFail(назва).
   Порядок кадру: x41Step стоїть у saltLifeStep поруч із poi2Step — після рушія (гравець, зброя, вороги) і до ботів та рендера. */
const X41={init:false,t:0};
function x41On(k){return typeof SALT_FEAT==='undefined'||SALT_FEAT[k]!==false;}
function x41Run(k,f){if(!x41On(k))return;try{f();}catch(e){saltFeatFail(k,e);}}
function x41Foot(){return !SALT.droneOnly||!!SALT.mobFoot;}
function x41Busy(){return !!(SALT.fly&&SALT.fly.on)||(typeof DRV!=='undefined'&&!!DRV.on)||(typeof MG!=='undefined'&&!!MG.on);}
function x41Init(G){
  if(X41.init)return;X41.init=true;
  x41Run('snd3',()=>snd3Init(G));x41Run('fire3',()=>fire3Init(G));x41Run('snap',()=>snapInit(G));
  x41Run('bal',()=>balInit(G));x41Run('rag',()=>ragInit(G));x41Run('glass',()=>glsInit(G));x41Run('blast2',()=>bl2Init(G));
  x41Run('kick',()=>kickInit(G));x41Run('move3',()=>mv3Init(G));x41Run('smk',()=>smkInit(G));
}
function x41Step(G,dt){
  if(!X41.init)x41Init(G);if(!(dt>0))return;dt=Math.min(dt,.1);X41.t+=dt;const t0=performance.now();
  x41Run('snd3',()=>snd3Step(G,dt));x41Run('bal',()=>balStep(G,dt));x41Run('rag',()=>ragStep(G,dt));x41Run('glass',()=>glsStep(G,dt));
  x41Run('kick',()=>kickStep(G,dt));x41Run('smk',()=>smkStep(G,dt));x41Run('move3',()=>mv3Step(G,dt));x41Run('fire3',()=>fire3Step(G,dt));
  const ms=performance.now()-t0;X41.ms=X41.ms==null?ms:X41.ms*.95+ms*.05;if(ms>(X41.pk||0))X41.pk=ms;
}
/* ── спільне: звуковий контекст гри, синтезовані буфери (без файлів), відтворення ── */
const X41A={buf:new Map()};
function x41Ctx(){try{return (typeof SFX!=='undefined'&&SFX.ctx)||(SALT.G&&SALT.G.audio&&SALT.G.audio.ctx)||null;}catch(e){return null;}}
/* буфер за ключем: fn(a,sr,n) заповнює Float32Array; пік нормується до 0,92 */
function x41Buf(key,dur,fn){
  const c=x41Ctx();if(!c)return null;let b=X41A.buf.get(key);if(b)return b;
  const sr=c.sampleRate,n=Math.max(1,Math.round(sr*dur)),a=new Float32Array(n);fn(a,sr,n);
  let pk=0;for(let i=0;i<n;i++){const v=a[i]<0?-a[i]:a[i];if(v>pk)pk=v;}if(pk>0){const k=.92/pk;for(let i=0;i<n;i++)a[i]*=k;}
  b=c.createBuffer(1,n,sr);b.getChannelData(0).set(a);X41A.buf.set(key,b);return b;
}
/* o: gain, rate, pos (точка у світі — з панорамою), ref, roll, when (час контексту), loop, raw (повз приглушення: сигнали «у навушниках») */
function x41Play(buf,o){
  const c=x41Ctx();if(!c||!buf||window.__SALT_PAUSE)return null;o=o||{};
  try{if(c.state==='suspended')c.resume();}catch(e){}
  try{
    const s=c.createBufferSource();s.buffer=buf;s.loop=!!o.loop;s.playbackRate.value=o.rate||1;
    const g=c.createGain();g.gain.value=o.gain==null?1:o.gain;s.connect(g);let out=g;
    if(o.pos){const p=c.createPanner();p.panningModel='equalpower';p.distanceModel='inverse';p.refDistance=o.ref||4;p.maxDistance=900;p.rolloffFactor=o.roll||1;
      if(p.positionX){p.positionX.value=o.pos.x;p.positionY.value=o.pos.y;p.positionZ.value=o.pos.z;}else p.setPosition(o.pos.x,o.pos.y,o.pos.z);g.connect(p);out=p;}
    if(o.raw&&SND3.raw)SND3.raw.call(out,c.destination);else out.connect(c.destination);
    s.onended=()=>{try{s.disconnect();g.disconnect();if(out!==g)out.disconnect();}catch(e){}};
    s.start(o.when||0);return {src:s,g:g,out:out};
  }catch(e){return null;}
}
/* біквадратний смуговий фільтр для синтезу (RBJ, 0 дБ у піку) */
function x41BP(fc,q,sr){const w=2*Math.PI*fc/sr,al=Math.sin(w)/(2*q),a0=1+al;return {b0:al/a0,b2:-al/a0,a1:-2*Math.cos(w)/a0,a2:(1-al)/a0,x1:0,x2:0,y1:0,y2:0};}
function x41BPs(f,x){const y=f.b0*x+f.b2*f.x2-f.a1*f.y1-f.a2*f.y2;f.x2=f.x1;f.x1=x;f.y2=f.y1;f.y1=y;return y;}
