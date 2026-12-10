/* ===== 1144: телефон — розміри гри після повороту й режим застосунку (прапорець SALT_FEAT.mfit) =====
   Чорна смуга зверху на iPhone (59 px — висота портретного рядка стану на iPhone з «островом»): після повороту телефона й у запуску
   з початкового екрана WebKit віддає старі розміри вікна, і гра лишалась зсунутою під смугу. Що зроблено:
   · мета-теги режиму застосунку (mods/app.head.html): apple-mobile-web-app-capable + рядок стану black-translucent — сторінка
     малюється на весь екран і під рядком стану, відступи HUD дають safe-area; маніфест assets/myfpv.webmanifest та іконки
     (помаранчевий квадрокоптер) — «Поділитися → На початковий екран» відкриває гру на весь екран без панелей Safari;
   · після повороту, зміни видимої області, повернення у вкладку розміри перемірюються ще тричі (через 0,06 / 0,35 / 1 с): якщо
     видима область змінилась — рушій і HUD отримують свіжий resize; сторінка повертається на верх, якщо її зсунуло.
   Нічого не замінює: власні обробники resize рушія лишаються, тут — лише додаткові «пізні» виклики. Вимкнути: ?off=mfit. */
const MFIT={syn:false,t:[],h:0,w:0,stat:{kick:0,fix:0,scroll:0}};
function mfitOn(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.mfit!==false;}
function mfitApply(){
  const vv=window.visualViewport,h=Math.round(vv?vv.height:innerHeight),w=Math.round(vv?vv.width:innerWidth);
  try{document.documentElement.style.setProperty('--mf-h',h+'px');}catch(e){}
  if(window.scrollY||window.scrollX){window.scrollTo(0,0);MFIT.stat.scroll++;}
  if(h!==MFIT.h||w!==MFIT.w){MFIT.h=h;MFIT.w=w;MFIT.stat.fix++;MFIT.syn=true;try{window.dispatchEvent(new Event('resize'));}catch(e){}MFIT.syn=false;}
}
function mfitKick(){
  if(!mfitOn())return;MFIT.stat.kick++;for(const t of MFIT.t)clearTimeout(t);
  MFIT.t=[60,350,1000].map(ms=>setTimeout(()=>{try{mfitApply();}catch(e){}},ms));
}
try{
  addEventListener('orientationchange',mfitKick);
  addEventListener('resize',()=>{if(!MFIT.syn)mfitKick();});
  if(window.visualViewport)visualViewport.addEventListener('resize',()=>{if(!MFIT.syn)mfitKick();});
  addEventListener('pageshow',mfitKick);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)mfitKick();});
  if(window.matchMedia)try{matchMedia('(orientation: portrait)').addEventListener('change',mfitKick);}catch(e){}
}catch(e){}
