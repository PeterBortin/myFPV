/* ===== 1144: телефон — капсули ефіру й завдання (прапорець SALT_FEAT.mhud) =====
   Було на телефоні: стрічка «Гніздо» з хвилею на третину ширини, рядок рації великим шрифтом посеред екрана («ПЕРЕХОПЛЕННЯ · …»),
   субтитри криків, картка завдання — разом закривали середину обзору.
   Стало (лише на телефоні, body.salt-mob; десктоп без змін):
   · під верхньою панеллю ліворуч — дві малі капсули: ◉ ефір (хвиля оживає, коли хтось говорить; лічильник непрочитаних)
     і ⌖ завдання (коротка назва, лічильник «0/2», таймер, «✓N» — скільки виконано);
   · нова репліка — короткий текст виїжджає під капсулами одним рядком на 3–4 с і ховається (довгий — прокручується);
     ворожі — іржава риска, наші й екіпажі — бурштинова, службові — світла; кілька підряд — по черзі, застарілі (9 с) відкидаються;
   · брифінг «Гнізда» — компактна картка на 2 рядки на 4 с, потім згортається в капсулу завдання (капсула блимає);
   · крик ворога ближче 40 м — дрібний рядок біля прицілу на 2 с (підказка, звідки він);
   · тап по капсулі — журнал: повне завдання, зір і захват, останні 10 реплік; тап поза журналом або 10 с — закривається.
   Як зроблено: рядки рації ловляться подією рушія radio:line, стрічка «Гніздо» і субтитри — спостерігачами DOM (MutationObserver),
   завдання — з WAR.task; самі старі елементи на телефоні лише сховані CSS (body.mh-on), їхня логіка й голос не змінені.
   Вимкнути: ?off=mhud. */
const MH={dom:false,root:null,caps:null,air:null,task:null,say:null,brief:null,log:null,near:null,q:[],cur:null,curEnd:0,gapEnd:0,briefEnd:0,foldEnd:0,nearEnd:0,
  hist:[],seen:[],pushed:new Map(),unread:0,posT:0,tkT:0,tkKey:'',tk:null,lastBrief:'',briefKey:'',lastSub:'',vis:null,lock:null,openEnd:0,obsB:null,obsS:null,ev:false,
  stat:{line:0,brief:0,near:0,own:0,tap:0,drop:0,dup:0,task:0}};
function mhOn(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.mhud!==false;}
function mhAct(){return mhOn()&&document.body.classList.contains('salt-mob');}
function mhNow(){return performance.now()/1000;}
function mhKey(s){return String(s||'').toLowerCase().replace(/[^a-zа-яіїєґ0-9]+/g,' ').trim();}
function mhClock(){const d=new Date(),p=v=>('0'+v).slice(-2);return p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds());}
/* той самий текст щойно був (рядок рації «Операція…» і брифінг командира з тим самим завданням) */
function mhDup(txt){
  const k=mhKey(txt).slice(0,60),now=mhNow();if(!k)return true;MH.seen=MH.seen.filter(q=>now-q[1]<6);
  for(const q of MH.seen)if(q[0].indexOf(k)>=0||k.indexOf(q[0].slice(0,60))>=0)return true;
  MH.seen.push([mhKey(txt),now]);return false;
}
/* коротка назва завдання для капсули */
function mhShort(txt){
  let s=String(txt||'').trim();const i=s.indexOf(':');if(i>2&&i<26)s=s.slice(0,i);
  if(s.length>20){let o='';for(const w of s.split(' ')){if((o+' '+w).trim().length>17)break;o=(o+' '+w).trim();}s=(o||s.slice(0,17))+'…';}
  return s;
}
function mhDom(){
  if(MH.dom)return;MH.dom=true;const D=document,r=MH.root=D.createElement('div');r.id='mh';
  r.innerHTML='<div class="mh-caps"><button type="button" class="mh-cap mh-air" aria-label="Ефір: журнал реплік"><i class="mh-dot"></i><span class="mh-wave"><b></b><b></b><b></b><b></b><b></b></span><em class="mh-n"></em></button>'+
    '<button type="button" class="mh-cap mh-task" aria-label="Завдання"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.2"/><path d="M8 .8v3.4M8 11.8v3.4M.8 8h3.4M11.8 8h3.4"/></svg><span class="mh-tk"></span><span class="mh-sb"></span><span class="mh-tm"></span><span class="mh-dn"></span></button></div>'+
    '<div class="mh-say" role="status" aria-live="polite"><span></span></div><div class="mh-brief"><small>Гніздо</small><p></p></div>'+
    '<div class="mh-log" role="dialog" aria-label="Журнал ефіру"><div class="lt"><small>Завдання</small><b></b><span></span></div><ol></ol></div>';
  D.body.appendChild(r);
  const n=MH.near=D.createElement('div');n.id='mh-near';D.body.appendChild(n);
  MH.caps=r.querySelector('.mh-caps');MH.air=r.querySelector('.mh-air');MH.task=r.querySelector('.mh-task');MH.say=r.querySelector('.mh-say');MH.brief=r.querySelector('.mh-brief');MH.log=r.querySelector('.mh-log');
  /* дотики по капсулах і журналу — не в джойстики й не в огляд */
  const stop=e=>{e.stopPropagation();};
  for(const b of [MH.air,MH.task]){
    b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();mhToggle();});
    ['touchstart','touchmove','touchend'].forEach(t=>b.addEventListener(t,e=>{e.preventDefault();e.stopPropagation();},{passive:false}));}
  ['pointerdown','touchstart','touchmove','touchend'].forEach(t=>MH.log.addEventListener(t,e=>{stop(e);MH.openEnd=mhNow()+10;},{passive:true}));
  D.addEventListener('pointerdown',e=>{if(MH.log.classList.contains('open')&&!MH.root.contains(e.target))mhToggle(false);},true);
}
/* журнал */
function mhToggle(f){
  const open=f==null?!MH.log.classList.contains('open'):f;MH.log.classList.toggle('open',open);
  if(open){MH.stat.tap++;MH.unread=0;MH.openEnd=mhNow()+10;mhLogFill();MH.say.classList.remove('on');}
}
function mhLogFill(){
  const L=MH.log,tk=typeof WAR!=='undefined'?WAR.task:null,b=L.querySelector('.lt b'),s=L.querySelector('.lt span'),st=[];
  b.textContent=tk?tk.txt:'Завдання немає — вільний пошук';
  if(tk){try{if(tk.sub)st.push(tk.sub());}catch(e){}const left=Math.max(0,tk.lim-tk.t);st.push(Math.floor(left/60)+':'+('0'+Math.floor(left%60)).slice(-2));}
  try{if(WAR.done)st.push('виконано: '+WAR.done);if(WAR.vis)st.push('зір: '+WAR_VIS[WAR.vis]);if(WAR.lock)st.push('захват: '+(WAR_LBL[WAR.lock.kind]||WAR.lock.kind));}catch(e){}
  s.textContent=st.join(' · ');
  const ol=L.querySelector('ol');ol.innerHTML='';
  for(const h of MH.hist.slice(-10).reverse()){const li=document.createElement('li');li.className='k-'+h.k;const i=document.createElement('i');i.textContent=h.at;li.appendChild(i);li.appendChild(document.createTextNode(h.t));ol.appendChild(li);}
  if(!MH.hist.length){const li=document.createElement('li');li.textContent='В ефірі поки тихо.';ol.appendChild(li);}
}
/* нова репліка: в журнал і в чергу рядка під капсулами */
function mhPush(txt,k){
  txt=String(txt||'').trim();if(!txt)return;MH.hist.push({t:txt,k:k,at:mhClock()});if(MH.hist.length>14)MH.hist.shift();
  if(MH.log&&MH.log.classList.contains('open')){mhLogFill();return;}
  MH.unread=Math.min(99,MH.unread+1);MH.q.push({t:txt,k:k,at:mhNow()});if(MH.q.length>4){MH.q.shift();MH.stat.drop++;}
}
/* рядок рації: ловимо в мить відправки (разом із голосом), а не коли до нього дійде черга показу рушія; подія radio:line — для решти шляхів */
function mhRadioPush(text){const t=String(text||'').trim();if(!t||!mhAct())return;MH.pushed.set(t,mhNow());if(MH.pushed.size>40){for(const [k,v] of MH.pushed)if(mhNow()-v>60)MH.pushed.delete(k);}mhRadio(t);}
function mhRadioEv(text){const t=String(text||'').trim(),p=MH.pushed.get(t);if(p!=null&&mhNow()-p<60)return;mhRadio(t);}
function mhRadio(text){
  if(!mhAct())return;let t=String(text||'').trim(),k='sys';if(!t)return;
  if(/^ПЕРЕХОПЛЕННЯ/i.test(t)){k='foe';t=t.replace(/^ПЕРЕХОПЛЕННЯ\s*·\s*/i,'');}
  else if(/^«[^»]{1,24}»\s*:/.test(t)||/^(Борт|Відділення)\b/.test(t))k='own';
  if(mhDup(t)){MH.stat.dup++;return;}MH.stat.line++;mhPush(t,k);
}
/* стрічка «Гніздо» ожила → компактна картка */
/* картка брифінгу — без позивних і «Як зрозумів? Прийом»: голос каже повністю, на екрані — суть */
function mhCore(txt){
  let t=String(txt||'').trim();try{const C=VX.C||{};for(const p of [].concat(C.pre||[],C.rep||[]))if(p&&t.indexOf(p.trim())===0){t=t.slice(p.trim().length).trim();break;}
    for(const e of C.end||[])if(e&&t.endsWith(e.trim())){t=t.slice(0,t.length-e.trim().length).trim();break;}}catch(e){}
  return t.replace(/^«[^»]{1,20}»,?\s*(я\s*«[^»]{1,20}»\.?\s*)?/,'').replace(/\s*(Як зрозумів\?\s*)?Прийом\.?$/,'').trim()||String(txt||'').trim();
}
function mhBand(){
  const B=VX.band,txt=(VX.bp&&VX.bp.textContent||'').trim();if(!B||!/\bon\b/.test(B.className)||!txt)return;
  if(txt===MH.lastBrief&&mhNow()<MH.briefEnd+2)return;MH.lastBrief=txt;
  MH.briefKey=mhKey(txt);MH.seen.push([MH.briefKey,mhNow()]);MH.hist.push({t:txt,k:'cmd',at:mhClock()});if(MH.hist.length>14)MH.hist.shift();
  if(!mhAct())return;MH.stat.brief++;
  const lab=(VX.bh&&VX.bh.textContent||'Гніздо').trim();MH.brief.querySelector('small').textContent=/\brep\b/.test(B.className)?lab+' · повтор':lab;
  MH.brief.querySelector('p').textContent=mhCore(txt);MH.brief.className='mh-brief on';MH.briefEnd=mhNow()+4;MH.foldEnd=0;
  const inB=q=>MH.briefKey.indexOf(mhKey(q.t).slice(0,60))>=0;                       // рядок рації з тим самим завданням уже в картці — не повторюємо
  MH.q=MH.q.filter(q=>!inB(q));MH.say.classList.remove('on');if(MH.cur){if(!inB(MH.cur))MH.q.unshift(MH.cur);MH.cur=null;}
}
/* субтитр крику: ворог поруч → біля прицілу, свій → у капсули */
function mhSub(){
  const S=VX.sub;if(!S||!/\bon\b/.test(S.className))return;const txt=(S.textContent||'').trim();if(!txt||txt===MH.lastSub)return;MH.lastSub=txt;
  if(!mhAct())return;
  if(/\bown\b/.test(S.className)){MH.stat.own++;if(!mhDup(txt))mhPush(txt,'own');return;}
  MH.stat.near++;MH.near.textContent=txt;MH.near.classList.add('on');MH.nearEnd=mhNow()+2;MH.hist.push({t:txt,k:'foe',at:mhClock()});if(MH.hist.length>14)MH.hist.shift();
}
function mhObs(){
  if(typeof VX==='undefined'||typeof MutationObserver==='undefined')return;
  if(!MH.obsB&&VX.band&&VX.bp){MH.obsB=new MutationObserver(()=>{try{mhBand();}catch(e){}});MH.obsB.observe(VX.band,{attributes:true,attributeFilter:['class']});MH.obsB.observe(VX.bp,{childList:true,characterData:true,subtree:true});}
  if(!MH.obsS&&VX.sub){MH.obsS=new MutationObserver(()=>{try{mhSub();}catch(e){}});MH.obsS.observe(VX.sub,{attributes:true,attributeFilter:['class'],childList:true,characterData:true,subtree:true});}
}
/* рядок під капсулами: показати наступну репліку */
function mhShow(it,now){
  const S=MH.say,sp=S.querySelector('span');MH.cur=it;sp.style.animation='none';S.classList.remove('mq');sp.textContent=it.t;S.className='mh-say on k-'+it.k;
  void sp.offsetWidth;const over=sp.offsetWidth-(S.clientWidth-18);let dur=MH.q.length?2.4:Math.max(3,Math.min(4.2,2.8+it.t.length*.025));
  sp.style.animation='';if(over>4){S.style.setProperty('--mx',-(over+6)+'px');S.style.setProperty('--md',(over/44).toFixed(2)+'s');S.classList.add('mq');dur=Math.max(dur,.8+over/44+1.1);}
  MH.curEnd=now+dur;
}
function mhTask(){
  const tk=typeof WAR!=='undefined'?WAR.task:null,done=(typeof WAR!=='undefined'&&WAR.done)||0;let lab='',sb='',tm='';
  if(tk){lab=mhShort(tk.txt);try{sb=tk.sub?String(tk.sub()):'';}catch(e){}const left=Math.max(0,tk.lim-tk.t);tm=Math.floor(left/60)+':'+('0'+Math.floor(left%60)).slice(-2);}
  if(tk!==MH.tk){if(tk){MH.stat.task++;MH.task.classList.remove('ping');void MH.task.offsetWidth;MH.task.classList.add('ping');}MH.tk=tk;}
  const key=lab+'|'+sb+'|'+tm+'|'+done;if(key===MH.tkKey)return;MH.tkKey=key;
  const E=MH.task;E.querySelector('.mh-tk').textContent=lab||(done?'':'—');E.querySelector('.mh-sb').textContent=sb;E.querySelector('.mh-tm').textContent=tm;E.querySelector('.mh-dn').textContent=done?'✓'+done:'';
  E.classList.toggle('idle',!tk);E.setAttribute('aria-label',tk?('Завдання: '+tk.txt+(tm?', лишилось '+tm:'')):'Завдання немає');
  if(MH.log.classList.contains('open'))mhLogFill();
}
/* капсули — у вільному куті; якщо на одному рівні з верхньою панеллю їм тісно — під панеллю */
function mhPlace(){
  const fly=document.getElementById('salt-fly');let top='';
  if(fly&&getComputedStyle(fly).display!=='none'){const fr=fly.getBoundingClientRect(),cr=MH.caps.getBoundingClientRect();if(fr.width>0&&cr.left+cr.width+10>fr.left&&cr.left<fr.right)top=Math.round(fr.bottom+6)+'px';}
  if(MH.root.style.top!==top)MH.root.style.top=top;
}
function mhLive(){
  let on=false;try{const c=document.querySelector('#salt .comms');on=!!(c&&c.classList.contains('on'));}catch(e){}
  if(!on&&typeof VX!=='undefined'&&(VX.talk||(VX.sub&&/\bon\b/.test(VX.sub.className))))on=true;
  if(!on)try{on=!!(window.speechSynthesis&&speechSynthesis.speaking);}catch(e){}
  return on;
}
function mhInit(G){
  if(MH.ev)return;MH.ev=true;
  try{G.events.on('radio:line',e=>{try{mhRadioEv(e&&e.text);}catch(er){}});}catch(e){}
  try{const h=G.hud;if(h&&typeof h.radio==='function'){const r1=h.radio;h.radio=function(t){try{mhRadioPush(t);}catch(e){}return r1.apply(this,arguments);};}}catch(e){}
  try{if(typeof W2!=='undefined'&&typeof W2.rd0==='function'){const r2=W2.rd0;W2.rd0=function(t){try{mhRadioPush(t);}catch(e){}return r2.apply(this,arguments);};}}catch(e){}
}
function mhStep(G,dt){
  const act=mhAct();document.body.classList.toggle('mh-on',act);if(!act)return;
  mhDom();mhObs();const now=mhNow();
  if((MH.posT-=dt)<=0){MH.posT=.5;try{mhPlace();}catch(e){}
    try{const v=WAR.vis||0,lk=WAR.lock?WAR.lock.ref:null;
      if(MH.vis!==null&&v!==MH.vis)mhPush('Зір: '+WAR_VIS[v],'sys');
      if(MH.lock!==null&&lk&&lk!==MH.lock)mhPush('Захват: '+(WAR_LBL[WAR.lock.kind]||WAR.lock.kind),'sys');
      MH.vis=v;MH.lock=lk||0;}catch(e){}}
  if((MH.tkT-=dt)<=0){MH.tkT=.25;try{mhTask();}catch(e){}MH.air.classList.toggle('live',mhLive());const n=MH.air.querySelector('.mh-n'),u=MH.unread&&!MH.say.classList.contains('on')?String(MH.unread):'';if(n.textContent!==u)n.textContent=u;}
  /* брифінг: 4 с, потім згортається в капсулу завдання */
  if(MH.briefEnd&&now>MH.briefEnd&&!MH.foldEnd){MH.brief.className='mh-brief fold';MH.foldEnd=now+.45;MH.task.classList.remove('ping');void MH.task.offsetWidth;MH.task.classList.add('ping');}
  if(MH.foldEnd&&now>MH.foldEnd){MH.brief.className='mh-brief';MH.foldEnd=0;MH.briefEnd=0;MH.gapEnd=now+.3;}
  if(MH.nearEnd&&now>MH.nearEnd){MH.near.classList.remove('on');MH.nearEnd=0;}
  if(MH.log.classList.contains('open')){if(now>MH.openEnd)mhToggle(false);return;}
  if(MH.cur&&now>MH.curEnd){MH.say.classList.remove('on');MH.cur=null;MH.gapEnd=now+.3;}
  if(!MH.cur&&MH.q.length&&now>MH.gapEnd&&!MH.briefEnd){MH.q=MH.q.filter(q=>now-q.at<9);const it=MH.q.shift();if(it){MH.unread=Math.max(0,MH.unread-1);mhShow(it,now);}}
}
x43Mod('mhud',mhInit,mhStep);
