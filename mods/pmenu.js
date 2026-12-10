/* ===== 1147: пауза, загибель і підсумок рушія — поверх усього; «Далі · Заново · На мапу»; кнопка паузи на телефоні (прапорець SALT_FEAT.pmenu) =====
   Запит: «пропрацюй відображення кнопок Далі, Заново і доопрацюй вихід в головне меню на мапу (для вибору іншої точки)».
   Обрано: поверх усього + кнопка паузи; «Далі · Заново · На мапу» (Налаштування й Керування — дрібніше нижче), на загибелі й підсумку — «Ще раз» і «На мапу»;
   «На мапу» — з підтвердженням.
   · Поки відкрита картка рушія (пауза, загибель, підсумок), на <body> клас pm-open: шар рушія піднімається над дотиковим керуванням, а HUD гри
     (кнопки, стіки, мітки цілей, капсули, рядки ефіру) ховається — на телефоні картку більше нічого не перекриває й не перехоплює дотиків.
   · Картка паузи: кнопки рушія не підмінюються, лише переставляються (його обробник ловить їх за data-act): «Далі», «Заново» (було «Почати знову»),
     нова «На мапу»; «Налаштування» й «Керування» — рядком нижче, дрібніше. Підказка про мишу на дотикових екранах прихована.
   · «На мапу» → у картці питання «Вийти з бою на мапу?» → кампанія зберігається, сторінка перезапускається без сцени заставки
     (sessionStorage myfpv.toMap), мапа відкривається на останній точці (cfg.coords) — можна обрати іншу.
   · Телефон: кнопка «Пауза» в кінці верхнього ряду (#t2-top); пауза — тим самим шляхом, що й утрата миші на десктопі (подія input:lock рушія).
   Вигляд — mods/pmenu.css. Вимкнути: ?off=pmenu. */
const PM={on:false,menu:null,obs:null,pz:false,pzT:0,stat:{pause:0,ask:0,map:0}};
function pmOn(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.pmenu!==false;}
function pmBtn(txt,k,cls){const b=document.createElement('button');b.type='button';b.className='btn '+(cls||'');b.dataset.pm=k;b.textContent=txt;return b;}
function pmAsk(){const d=document.createElement('div');d.className='pm-ask';
  d.innerHTML='<div class="m-k">Вихід з бою</div><p class="pm-q">Вийти з бою на мапу?</p><p class="pm-n">Бій не збережеться. Кампанія й захоплені квадрати лишаться.</p>'+
    '<div class="m-actions col pm-acts pm-two"><button type="button" class="btn primary" data-pm="go">На мапу</button><button type="button" class="btn" data-pm="no">Скасувати</button></div>';return d;}
function pmCards(m){
  const P=m.querySelector('[data-s="paused"]');
  if(P&&!P.dataset.pmc){const a=P.querySelector('.m-actions');if(a){P.dataset.pmc='1';
    const res=a.querySelector('[data-act="resume"]'),rst=a.querySelector('[data-act="restart"]'),set=a.querySelector('[data-act="settings"]'),ctl=a.querySelector('[data-act="controls"]');
    if(rst)rst.textContent='Заново';a.classList.add('pm-acts','pm-pause');
    if(res)a.appendChild(res);if(rst)a.appendChild(rst);a.appendChild(pmBtn('На мапу','map','pm-map'));
    const sec=document.createElement('div');sec.className='pm-sec';if(set)sec.appendChild(set);if(ctl)sec.appendChild(ctl);a.appendChild(sec);
    P.appendChild(pmAsk());}}
  for(const s of ['dead','complete']){const C=m.querySelector('[data-s="'+s+'"]');if(!C||C.dataset.pmc)continue;const a=C.querySelector('.m-actions');if(!a)continue;
    C.dataset.pmc='1';a.classList.add('pm-acts','pm-two');a.appendChild(pmBtn('На мапу','map','pm-map'));C.appendChild(pmAsk());}
}
function pmClick(e){const b=e.target.closest&&e.target.closest('button[data-pm]');if(!b||!PM.menu.contains(b))return;   /* лише наші кнопки; решту ловить обробник рушія */const k=b.dataset.pm,c=b.closest('[data-s]');
  e.preventDefault();e.stopPropagation();try{SALT.G.events.emit('ui:click',{});}catch(_){}
  if(k==='map'){if(c){c.classList.add('pm-asking');const go=c.querySelector('[data-pm="go"]');if(go)setTimeout(()=>{try{go.focus();}catch(_){}},30);}PM.stat.ask++;}
  else if(k==='no'){if(c){c.classList.remove('pm-asking');const mp=c.querySelector('[data-pm="map"]');if(mp)try{mp.focus();}catch(_){}}}
  else if(k==='go')pmToMap();}
function pmToMap(){PM.stat.map++;try{if(typeof campSave==='function')campSave();}catch(e){}try{sessionStorage.setItem('myfpv.toMap','1');}catch(e){}
  document.body.classList.add('pm-leave');setTimeout(()=>{try{location.reload();}catch(e){}},90);}
function pmSync(){const m=PM.menu;if(!m)return;const sc=m.getAttribute('data-screen')||'none',open=m.classList.contains('open')&&(sc==='paused'||sc==='dead'||sc==='complete');
  document.body.classList.toggle('pm-open',open);if(!open)m.querySelectorAll('.pm-asking').forEach(c=>c.classList.remove('pm-asking'));}
function pmPause(){const G=typeof SALT!=='undefined'&&SALT.G;if(!G||!G.game||G.game.state!=='playing'||!G.events)return false;PM.stat.pause++;
  try{G.events.emit('input:lock',{locked:true});G.events.emit('input:lock',{locked:false});}catch(e){console.warn('pmenu pause',e);return false;}return true;}
function pmPauseBtn(){const top=document.getElementById('t2-top');if(!top)return false;if(top.querySelector('[data-k="pmpause"]'))return true;
  const b=document.createElement('button');b.type='button';b.dataset.k='pmpause';b.className='t2-top pm-pz';b.setAttribute('aria-label','Пауза');b.title='Пауза';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>';top.appendChild(b);
  b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();b.classList.add('hit');});
  const up=e=>{e.preventDefault();e.stopPropagation();b.classList.remove('hit');};
  b.addEventListener('pointerup',e=>{up(e);pmPause();});b.addEventListener('pointercancel',up);
  ['touchstart','touchmove','touchend','contextmenu'].forEach(n=>b.addEventListener(n,e=>{e.preventDefault();e.stopPropagation();},{passive:false}));return true;}
function pmInit(G){if(PM.on||!pmOn())return;const m=document.querySelector('#salt .menu');if(!m)return;PM.menu=m;PM.on=true;document.documentElement.classList.add('pmenu');
  pmCards(m);m.addEventListener('click',pmClick,true);PM.obs=new MutationObserver(pmSync);PM.obs.observe(m,{attributes:true,attributeFilter:['class','data-screen']});pmSync();}
function pmStep(G,dt){if(!PM.on||PM.pz)return;if((PM.pzT-=dt)>0)return;PM.pzT=1;if(document.body.classList.contains('salt-t2'))PM.pz=pmPauseBtn();}
x43Mod('pmenu',pmInit,pmStep);
