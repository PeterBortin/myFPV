/* ═════ 1145–1146 splash: заставка запуску «ПЕРЕХОПЛЕННЯ FPV» (прапорець splash; вимкнути — ?off=splash) ═════
   За мотивами «ПЕРЕХОПЛЕННЯ-3D» ПЛЮСІКа (v4.99.1, файл користувача), перероблено під myFPV:
   · день: світле небо, купчасті хмари під шахедом, унизу — степ із полями й лісосмугами, на полях — тіні від хмар;
   · шахед-136 — модель і текстура з гри (SHD; написи прибрані), карти нормалей і ORM — з ПЛЮСІКа (та сама розгортка, написів у них немає);
   · перехоплювач (1146) — «чайка» з оригінального Saltline: біла броня, чотири гвинти в кільцях, камера-куля, строби; без вихлопу й шлейфу.
     Летить у кадрі ззаду шахеда (між камерою й ним), наздоганяє й б'є в хвіст. Трасерів і пуску з землі немає;
   · після влучання (1146) погляд переходить на епіцентр і камера лише відʼїжджає назад — уламки чотирма пучками лягають «X» у площині кадру;
   · просто над вибухом з епіцентру вилітають чотири ротори фавікона й складаються в логотип (#ffb347), сцена тим часом темнішає до тла (#0b0d0f),
     лого пливе в центр, під ним «myFPV» (#e8e4da); далі — репліки суржиком і смужка, поки не готовий екран мапи.
   Розкадрування (с): 0–0,4 проявлення з темного (дрон уже в кадрі під шахедом); ≈0,8 дрон кидається вперед; 1,6 — влучання в хвіст (спалах,
   вогняна куля, крила відлітають, уламки чотирма пучками); 1,6–2,75 — відʼїзд камери назад; 2,2–2,56 ротори вилітають з епіцентру;
   2,25–2,95 сцена закривається в темне; 2,3–3,0 лого пливе в центр; 3,0 — «myFPV»; 3,6 — кінець сцени. Тап — пропустити сцену; ще тап — закрити.
   Рисується у Worker (OffscreenCanvas + three r128 з того самого CDN, що й гра) — головний потік вільний, поки браузер розбирає 22-МБ файл;
   запасний шлях — головний потік (коли підвантажиться three); без WebGL, при «зменшеному русі» і під автотестами — одразу кінцевий кадр.
   Ховає заставку екран мапи (s2.js, tt4Splash → window.mfSplashOut), але не раніше кінця сцени; запасні виходи — load+2,5 с і 45 с.
   Для тестів: ?splash=1|hold|worker|main|static (hold — лишити кінцевий кадр; main — без Worker; static — запасний кадр без 3D); window.__splash.seek(мс), .state(), .ready. */
(function(){var e=document.getElementById('mf-splash');if(!e)return;
  var Q=location.search||'';function noop(){}
  var toMap=false;try{toMap=sessionStorage.getItem('myfpv.toMap')==='1';if(toMap)sessionStorage.removeItem('myfpv.toMap')}catch(x){}   // 1147: «На мапу» з паузи — без сцени, одразу кадр із лого, поки збирається мапа
  if(/[?&]off=[\w,]*\bsplash\b/.test(Q)||/[?&]nosplash\b/.test(Q)){e.parentNode.removeChild(e);window.mfSplashOut=noop;return}
  var auto=false;try{auto=!!navigator.webdriver&&!/[?&]splash=(1|hold|worker|main|static)\b/.test(Q)}catch(x){}
  var stat=/[?&]splash=static\b/.test(Q),hold=stat||/[?&]splash=hold\b/.test(Q),forceMain=/[?&]splash=main\b/.test(Q);
  var gl=document.getElementById('mfs-gl'),ov=document.getElementById('mfs-ov'),ic=e.querySelector('.mfs-ic'),tc=e.querySelector('.mfs-c'),tt=e.querySelector('.mfs-t'),msg=e.querySelector('.mfs-msg');
  var want=false,ended=false,doneAt=0,gone=false,started=false,stopped=false,mode='none',wk=null,S=null,raf=0,last={},ct=0,mt=0,rdyF=noop,HOLD=toMap?150:550;
  var M=['Розкручуєм пропелери, пальці прибери','Шукаєм сигнал, задираєм антену','Заряджаєм акуми до хрусту','Протираєм камеру від пилюки',
    'Тягнем мапу з інтернетів, не сци','Будим пацанів, хай чай допивають','Перевіряєм, шо крило не відвалиться','Ше секунду, шнурки зав\'язую'],mi=0;
  if(toMap)M.unshift('Вертаєм на мапу — тицяй нову точку');
  function cls(c,on){if(e)e.classList[on===false?'remove':'add'](c)}
  function msgGo(){if(mt||!msg)return;msg.textContent=M[mi];mt=setInterval(function(){if(gone||!msg)return;msg.classList.add('sw');setTimeout(function(){if(!msg)return;mi=(mi+1)%M.length;msg.textContent=M[mi];msg.classList.remove('sw')},250)},1700)}
  function stop(){stopped=true;if(raf)cancelAnimationFrame(raf);raf=0;if(wk){try{wk.postMessage({k:'stop'});wk.terminate()}catch(x){}wk=null}if(S){try{S.dispose()}catch(x){}S=null}}
  function out(){if(gone)return;gone=true;clearTimeout(ct);cls('out');stop();clearInterval(mt);setTimeout(function(){if(e&&e.parentNode)e.parentNode.removeChild(e);e=null;msg=null},650)}
  function check(){if(gone||hold||!want||!ended)return;clearTimeout(ct);ct=setTimeout(out,Math.max(0,doneAt+HOLD-Date.now()))}
  function txt(){cls('txt')}
  function end(){if(ended)return;ended=true;doneAt=Date.now();txt();cls('pre',false);cls('slow',false);cls('wait');msgGo();check()}
  function fb(why){if(why&&!api.fail)api.fail=why;stop();cls('fb');rdyF(false);end()}          // кінцевий кадр без 3D: фавікон у DOM
  window.mfSplashOut=function(){want=true;check()};
  e.addEventListener('click',function(){if(gone)return;if(!ended){skip();return}out()});
  function skip(){if(!started){fb();return}
    if(mode==='worker'&&wk)wk.postMessage({k:'seek',ms:E.T.END*1000});
    else if(mode==='main'&&S){stopped=true;if(raf)cancelAnimationFrame(raf);raf=0;try{S.frame(E.T.END);last=S.state();last.mode='main'}catch(x){}}
    end()}
  addEventListener('load',function(){setTimeout(function(){window.mfSplashOut()},2500)});                  // запасний: екран мапи вимкнено (?off=title4) або не покликав
  setTimeout(function(){want=true;if(!ended)fb('45s');check()},45000);                                       // запасний вихід: мапа так і не з'явилась

/* ===== рушій: самодостатня функція — рядком іде у Worker; three потрібен лише S3D ===== */
function ENGINE3D(G){'use strict';
function cl(x){return x<0?0:x>1?1:x}
function lerp(a,b,u){return a+(b-a)*u}
function ss(a,b,x){x=cl((x-a)/(b-a));return x*x*(3-2*x)}
function eio(u){u=cl(u);return u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2}
function eo(u){u=cl(u);return 1-Math.pow(1-u,3)}
function backE(u){u=cl(u);var c1=1.25,c3=c1+1;return 1+c3*Math.pow(u-1,3)+c1*Math.pow(u-1,2)}
function RNG(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
var PERM=new Uint8Array(512);
(function(){var r=RNG(9127),p=[],i;for(i=0;i<256;i++)p[i]=i;for(i=255;i>0;i--){var j=(r()*(i+1))|0,t=p[i];p[i]=p[j];p[j]=t}for(i=0;i<512;i++)PERM[i]=p[i&255]})();
var GX=[1,-1,1,-1,1,-1,0,0],GZ=[1,1,-1,-1,0,0,1,-1];
function pn(x,y){var X=Math.floor(x),Y=Math.floor(y);x-=X;y-=Y;X&=255;Y&=255;
  var u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),a=PERM[X]+Y,b=PERM[X+1]+Y,h;
  h=PERM[a]&7;var n00=GX[h]*x+GZ[h]*y;h=PERM[b]&7;var n10=GX[h]*(x-1)+GZ[h]*y;
  h=PERM[a+1]&7;var n01=GX[h]*x+GZ[h]*(y-1);h=PERM[b+1]&7;var n11=GX[h]*(x-1)+GZ[h]*(y-1);
  var i0=n00+(n10-n00)*u,i1=n01+(n11-n01)*u;return i0+(i1-i0)*v}
/* рельєф: степ із пологими пагорбами, м (замість альпійських хребтів ПЛЮСІКа) */
function hgt(x,z){return 150+42*pn(x/9000+3.1,z/9000-1.7)+16*pn(x/2600-5.3,z/2600+7.9)+5*pn(x/650+.7,z/650-2.2)}

/* ---------- таймлайн (реальні секунди; симуляційний час = реальний) ---------- */
var T={IMP:1.6,X0:2.2,X1:2.56,X2:3.0,F0:2.3,F1:2.95,TXT:3.0,END:3.6};
var TI=T.IMP;
/* поле зору (як у ПЛЮСІКа): задумано для портрета 9:16 (55° по висоті); по ширині — не ширше 64° і не вужче 30° */
function fovV(base,asp){var k=base/55,tb=Math.tan(base*Math.PI/360),hMax=Math.tan(32*Math.PI/180)*k,hMin=Math.tan(15*Math.PI/180)*k;
  if(tb*asp>hMax)tb=hMax/asp;if(tb*asp<hMin)tb=hMin/asp;tb=Math.max(tb,Math.tan(15*Math.PI/180));return Math.atan(tb)*360/Math.PI}

/* ---------- GLSL: денне небо, повітряна перспектива ---------- */
var GL_COM=[
'uniform vec3 uSun;uniform vec3 uSunC;uniform float uFogA;uniform float uFogB;uniform sampler2D uNoise;',
'vec3 skyCol(vec3 d){float e=d.y;vec2 hd=normalize(d.xz+vec2(1e-5));float az=dot(hd,normalize(uSun.xz));float sd=max(dot(d,uSun),0.0);float eu=max(e,0.0);',
' vec3 zen=vec3(0.055,0.13,0.40);vec3 horS=vec3(0.62,0.68,0.77);vec3 horA=vec3(0.40,0.50,0.68);',
' vec3 hor=mix(horA,horS,pow(0.5+0.5*az,2.0));vec3 mid=mix(vec3(0.16,0.29,0.60),vec3(0.26,0.41,0.71),pow(0.5+0.5*az,2.0));vec3 c=mix(hor,mid,smoothstep(0.0,0.18,eu));c=mix(c,zen,smoothstep(0.15,0.8,eu));',
' if(e<0.0)c=mix(hor,hor*vec3(0.84,0.88,0.94),smoothstep(0.0,-0.3,e));',
' c+=uSunC*(pow(sd,8.0)*0.1+pow(sd,90.0)*0.35+pow(sd,1400.0)*5.0);return c;}',
'float fogAmt(vec3 wp){vec3 v=wp-cameraPosition;float d=length(v);float h0=cameraPosition.y;float dh=wp.y-h0;float e0=exp(-uFogB*h0);',
' float od=abs(dh)<1.0?uFogA*d*e0:uFogA*d*(e0-exp(-uFogB*wp.y))/(uFogB*dh);return 1.0-exp(-od);}',
'vec3 fogCol(vec3 wp){vec3 vd=normalize(wp-cameraPosition);return skyCol(normalize(vec3(vd.x,max(vd.y,0.0)*0.2+0.002,vd.z)));}',
'vec3 aerial(vec3 c,vec3 wp){return mix(c,fogCol(wp),fogAmt(wp));}',
'float fbm(vec2 p){float s=0.0,a=0.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<5;i++){s+=a*texture2D(uNoise,p).r;p=m*p+vec2(0.13,0.27);a*=0.5;}return s/0.97;}'].join('\n');
var TM='\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';
function mkCanvas(w,h){if(typeof document!=='undefined'){var c=document.createElement('canvas');c.width=w;c.height=h;return c}return new OffscreenCanvas(w,h)}

/* ---------- логотип: старий фавікон myFPV (квадрокоптер), поле 20×20 ---------- */
var ICD='M4.475 20C3.225 20 2.16667 19.5583 1.3 18.675C0.433333 17.7917 0 16.725 0 15.475C0 14.225 0.433333 13.1667 1.3 12.3C2.16667 11.4333 3.225 11 4.475 11C4.84167 11 5.19583 11.0417 5.5375 11.125C5.87917 11.2083 6.2 11.325 6.5 11.475C6.73333 10.9917 6.85833 10.4917 6.875 9.975C6.89167 9.45833 6.8 8.95833 6.6 8.475C6.28333 8.64167 5.95 8.76667 5.6 8.85C5.25 8.93333 4.88333 8.975 4.5 8.975C3.25 8.975 2.1875 8.5375 1.3125 7.6625C0.4375 6.7875 0 5.725 0 4.475C0 3.225 0.4375 2.16667 1.3125 1.3C2.1875 0.433333 3.25 0 4.5 0C5.75 0 6.8125 0.433333 7.6875 1.3C8.5625 2.16667 9 3.225 9 4.475C9 4.85833 8.95417 5.225 8.8625 5.575C8.77083 5.925 8.64167 6.25833 8.475 6.575C8.95833 6.775 9.45833 6.87083 9.975 6.8625C10.4917 6.85417 10.9917 6.73333 11.475 6.5C11.325 6.2 11.2083 5.87917 11.125 5.5375C11.0417 5.19583 11 4.84167 11 4.475C11 3.225 11.4333 2.16667 12.3 1.3C13.1667 0.433333 14.225 0 15.475 0C16.725 0 17.7917 0.433333 18.675 1.3C19.5583 2.16667 20 3.225 20 4.475C20 5.725 19.5583 6.79167 18.675 7.675C17.7917 8.55833 16.725 9 15.475 9C15.075 9 14.6958 8.95 14.3375 8.85C13.9792 8.75 13.6333 8.60833 13.3 8.425C13.0833 8.925 12.9833 9.4375 13 9.9625C13.0167 10.4875 13.1417 11.0083 13.375 11.525C13.6917 11.3583 14.025 11.2292 14.375 11.1375C14.725 11.0458 15.0917 11 15.475 11C16.725 11 17.7917 11.4333 18.675 12.3C19.5583 13.1667 20 14.225 20 15.475C20 16.725 19.5583 17.7917 18.675 18.675C17.7917 19.5583 16.725 20 15.475 20C14.225 20 13.1667 19.5583 12.3 18.675C11.4333 17.7917 11 16.725 11 15.475C11 15.0917 11.0458 14.725 11.1375 14.375C11.2292 14.025 11.3583 13.6917 11.525 13.375C11.0083 13.1417 10.4875 13.0125 9.9625 12.9875C9.4375 12.9625 8.925 13.0583 8.425 13.275C8.60833 13.6083 8.75 13.9583 8.85 14.325C8.95 14.6917 9 15.075 9 15.475C9 16.725 8.55833 17.7917 7.675 18.675C6.79167 19.5583 5.725 20 4.475 20ZM15.475 7C16.175 7 16.7708 6.75417 17.2625 6.2625C17.7542 5.77083 18 5.175 18 4.475C18 3.775 17.7542 3.1875 17.2625 2.7125C16.7708 2.2375 16.175 2 15.475 2C14.775 2 14.1875 2.2375 13.7125 2.7125C13.2375 3.1875 13 3.775 13 4.475C13 4.60833 13.0125 4.74583 13.0375 4.8875C13.0625 5.02917 13.0917 5.16667 13.125 5.3L14.625 3.8C14.825 3.6 15.0583 3.5 15.325 3.5C15.5917 3.5 15.825 3.6 16.025 3.8C16.225 4 16.325 4.23333 16.325 4.5C16.325 4.76667 16.225 5 16.025 5.2L14.475 6.775C14.625 6.85833 14.7833 6.91667 14.95 6.95C15.1167 6.98333 15.2917 7 15.475 7ZM4.5 6.975C4.66667 6.975 4.825 6.95833 4.975 6.925C5.125 6.89167 5.26667 6.85 5.4 6.8L3.8 5.2C3.6 5 3.5 4.76667 3.5 4.5C3.5 4.23333 3.6 4 3.8 3.8C4 3.6 4.23333 3.5 4.5 3.5C4.76667 3.5 5 3.6 5.2 3.8L6.825 5.4C6.875 5.26667 6.91667 5.12083 6.95 4.9625C6.98333 4.80417 7 4.64167 7 4.475C7 3.775 6.75833 3.18333 6.275 2.7C5.79167 2.21667 5.2 1.975 4.5 1.975C3.8 1.975 3.20833 2.21667 2.725 2.7C2.24167 3.18333 2 3.775 2 4.475C2 5.175 2.24167 5.76667 2.725 6.25C3.20833 6.73333 3.8 6.975 4.5 6.975ZM15.475 18C16.175 18 16.7708 17.7542 17.2625 17.2625C17.7542 16.7708 18 16.175 18 15.475C18 14.775 17.7542 14.1875 17.2625 13.7125C16.7708 13.2375 16.175 13 15.475 13C15.3083 13 15.15 13.0125 15 13.0375C14.85 13.0625 14.7083 13.1 14.575 13.15L16.225 14.8C16.425 15 16.525 15.2333 16.525 15.5C16.525 15.7667 16.425 16 16.225 16.2C16.0083 16.4 15.7667 16.5 15.5 16.5C15.2333 16.5 15 16.4 14.8 16.2L13.175 14.575C13.125 14.7083 13.0833 14.85 13.05 15C13.0167 15.15 13 15.3083 13 15.475C13 16.175 13.2375 16.7708 13.7125 17.2625C14.1875 17.7542 14.775 18 15.475 18ZM4.475 18C5.175 18 5.77083 17.7542 6.2625 17.2625C6.75417 16.7708 7 16.175 7 15.475C7 15.2917 6.98333 15.1125 6.95 14.9375C6.91667 14.7625 6.85833 14.6 6.775 14.45L5.025 16.2C4.825 16.4 4.5875 16.5 4.3125 16.5C4.0375 16.5 3.8 16.4 3.6 16.2C3.4 16 3.3 15.7667 3.3 15.5C3.3 15.2333 3.4 15 3.6 14.8L5.275 13.125C5.14167 13.0917 5.00833 13.0625 4.875 13.0375C4.74167 13.0125 4.60833 13 4.475 13C3.775 13 3.1875 13.2375 2.7125 13.7125C2.2375 14.1875 2 14.775 2 15.475C2 16.175 2.2375 16.7708 2.7125 17.2625C3.1875 17.7542 3.775 18 4.475 18ZM10 11C10.2833 11 10.5208 10.9042 10.7125 10.7125C10.9042 10.5208 11 10.2833 11 10C11 9.71667 10.9042 9.47917 10.7125 9.2875C10.5208 9.09583 10.2833 9 10 9C9.71667 9 9.47917 9.09583 9.2875 9.2875C9.09583 9.47917 9 9.71667 9 10C9 10.2833 9.09583 10.5208 9.2875 10.7125C9.47917 10.9042 9.71667 11 10 11Z';
var ICP=(function(){var t=ICD.match(/[MCLZ]|[\d.]+/g),o=[],c=null;for(var i=0;i<t.length;i++){var k=t[i];if(/[MCLZ]/.test(k)){c=[k];o.push(c)}else c.push(+k)}return o})();
function icon(g){g.beginPath();for(var i=0;i<ICP.length;i++){var c=ICP[i],k=c[0],j;
  if(k==='M'){g.moveTo(c[1],c[2]);for(j=3;j+1<c.length;j+=2)g.lineTo(c[j],c[j+1])}
  else if(k==='L'){for(j=1;j+1<c.length;j+=2)g.lineTo(c[j],c[j+1])}
  else if(k==='C'){for(j=1;j+5<c.length;j+=6)g.bezierCurveTo(c[j],c[j+1],c[j+2],c[j+3],c[j+4],c[j+5])}
  else g.closePath()}}
/* розкладка кінцевого кадру (CSS-пікселі): S — бік фавікона, центр (cx, cy); під ним «myFPV» (кегль fs, верх ty), репліка й смужка; група — по центру екрана */
function logoBox(w,h){var S=Math.round(Math.max(56,Math.min(w*.34,h*.3,190))),fs=Math.round(Math.max(26,Math.min(60,S*.3))),gap=Math.round(S*.13),gh=S+gap+fs+56,top=Math.max(6,(h-gh)/2);
  return {S:S,fs:fs,cx:w/2,cy:top+S/2,ty:top+S+gap}}
/* логотип (1146): чотири ротори-чверті фавікона вилітають з епіцентру вибуху (ep — його точка на екрані) по діагоналях — уздовж «X» уламків —
   просто над сценою, поки вона темнішає до тла; складене лого пливе з епіцентру в центр. Гарячі біло-жовті → бурштин #ffb347, жарина в епіцентрі;
   на темному тлі — м'яке світіння. Після T.X2 — цілий фавікон одним шаром (без швів). */
function logo2D(g2,w,h,d,t,ep){g2.setTransform(d,0,0,d,0,0);g2.clearRect(0,0,w,h);if(t<T.X0-.06)return;
  var L=logoBox(w,h),S=L.S,k=S/20,ue=cl((t-T.X0)/(T.X1-T.X0)),sp=eo(ue),sc=lerp(.42,1,eo(ue))*k,ua=ss(T.X1-.14,T.X1+.2,t),cr=lerp(4.75,11,ua),
      uc=eio((t-T.X0-.08)/(T.X2-T.X0-.08)),hot=1-ss(T.X0+.12,T.X2,t),al=ss(T.X0-.06,T.X0+.08,t),am=cl((t-T.X0-.05)/.6);
  if(!ep||!isFinite(ep[0])||!isFinite(ep[1]))ep=[L.cx,L.cy];
  var cx=lerp(ep[0],L.cx,uc),cy=lerp(ep[1],L.cy,uc),col='rgba(255,'+Math.round(lerp(244,179,am))+','+Math.round(lerp(214,71,am))+','+al.toFixed(3)+')';
  var ug=ss(T.X0-.06,T.X0+.16,t)*(1-ss(T.X1-.1,T.X2,t));
  if(ug>.01){var gr=S*lerp(.3,.95,eo(ue)),gw=g2.createRadialGradient(cx,cy,0,cx,cy,gr);gw.addColorStop(0,'rgba(255,226,170,'+(.55*ug).toFixed(3)+')');gw.addColorStop(.35,'rgba(255,160,70,'+(.24*ug).toFixed(3)+')');gw.addColorStop(1,'rgba(255,140,50,0)');
    g2.fillStyle=gw;g2.fillRect(cx-gr,cy-gr,gr*2,gr*2)}
  g2.shadowColor='rgba(255,150,50,'+(.32*al).toFixed(3)+')';g2.shadowBlur=Math.max(4,S*.1)*d;
  if(ua>=1&&uc>=1){g2.save();g2.translate(L.cx-10*k,L.cy-10*k);g2.scale(k,k);g2.fillStyle=col;icon(g2);g2.fill();g2.restore();g2.shadowBlur=0;return}
  var QD=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(var q=0;q<4;q++){var sx=QD[q][0],sy=QD[q][1],px=cx+sx*5.5*k*sp,py=cy+sy*5.5*k*sp,rx=10+sx*5.5,ry=10+sy*5.5;
    if(hot>.02){var g3=S*.3,gq=g2.createRadialGradient(px,py,0,px,py,g3);gq.addColorStop(0,'rgba(255,214,140,'+(.42*hot*al).toFixed(3)+')');gq.addColorStop(1,'rgba(255,150,60,0)');g2.fillStyle=gq;g2.fillRect(px-g3,py-g3,g3*2,g3*2)}
    g2.save();g2.translate(px,py);g2.scale(sc,sc);g2.translate(-rx,-ry);g2.beginPath();g2.rect(sx<0?-1:9.97,sy<0?-1:9.97,11.03,11.03);g2.clip();
    g2.beginPath();g2.arc(rx,ry,cr,0,Math.PI*2);g2.clip();                       // спершу лише кільце ротора, далі руки проростають до центру
    g2.fillStyle=col;icon(g2);g2.fill();g2.restore()}
  g2.shadowBlur=0}

/* ================================================================== */
function S3D(cv,ov,opt){opt=opt||{};var THREE=G.THREE,V3=THREE.Vector3;
/* ---------- шахед: кінематика (як у ПЛЮСІКа, без ухилення від трасерів) ---------- */
  var VD=52,ALT=2400,YUP=new V3(0,1,0);
  var _d1=new V3(),_d2=new V3(),_d3=new V3();
  function dpos(s,o){o.x=.7*Math.sin(2*s+.3)-.7*Math.sin(2*TI+.3);o.y=ALT+1.1*Math.sin(.7*s)-1.1*Math.sin(.7*TI);o.z=-VD*(s-TI);return o}
  function dvel(s,o){var h=.004;dpos(s+h,_d1);dpos(s-h,_d2);return o.copy(_d1).sub(_d2).multiplyScalar(1/(2*h))}
  function dacc(s,o){var h=.03;dpos(s+h,_d1);dpos(s-h,_d2);dpos(s,_d3);return o.copy(_d1).add(_d2).addScaledVector(_d3,-2).multiplyScalar(1/(h*h))}
  var _f=new V3(),_r=new V3(),_u=new V3(),_a=new V3(),_x=new V3(),_p=new V3();
  function dmat(s,m){dvel(s,_f).normalize();dacc(s,_a);_r.crossVectors(_f,YUP).normalize();_u.crossVectors(_r,_f);
    var bank=Math.max(-.6,Math.min(.6,Math.atan2(_a.dot(_r),9.81)*.5))+.03*Math.sin(s*3.1+.3),cb=Math.cos(bank),sb=Math.sin(bank),aoa=.03;
    var ux=_u.x*cb+_r.x*sb,uy=_u.y*cb+_r.y*sb,uz=_u.z*cb+_r.z*sb,rx=_r.x*cb-_u.x*sb,ry=_r.y*cb-_u.y*sb,rz=_r.z*cb-_u.z*sb;
    var ca=Math.cos(aoa),sa=Math.sin(aoa),fx=_f.x*ca+ux*sa,fy=_f.y*ca+uy*sa,fz=_f.z*ca+uz*sa;ux=ux*ca-_f.x*sa;uy=uy*ca-_f.y*sa;uz=uz*ca-_f.z*sa;
    m.set(-rx,ux,fx,0,-ry,uy,fy,0,-rz,uz,fz,0,0,0,0,1);dpos(s,_p);m.setPosition(_p);return m}
  /* точка влучання — хвіст (втулка гвинта) шахеда в мить TI */
  var M0=new THREE.Matrix4();dmat(TI,M0);var PI_=new V3(0,-.04,-1.86).applyMatrix4(M0);

/* ---------- камера (без тремтіння): ззаду-зверху облітає справа наліво з наїздом; після влучання погляд переходить на епіцентр і камера
   лише відʼїжджає назад уздовж лінії погляду (1146: без підйому й без погляду згори — уламки лягають «X» у площині кадру) ---------- */
  var _cF=new V3(),_cR=new V3(),_cP=new V3(),_cA=new V3(),_cQ=new V3(),_cM=new THREE.Matrix4();
  function camPose(t,CP,TGT,UPV){var sA=Math.min(t,TI);dmat(sA,_cM);var e=_cM.elements;_cF.set(e[8],0,e[10]).normalize();_cR.crossVectors(_cF,YUP).normalize();dpos(sA,_cP);
    _cA.copy(_cP).lerp(PI_,eio((t-T.IMP)/.6));
    var uc=eio(t/1.25),ub=eio((t-1.08)/.52),back=lerp(lerp(14,10.2,uc),9.4,ub),up=lerp(lerp(2.2,3.55,uc),3.2,ub)+.15*Math.sin(Math.min(t,TI+.4)*1.3),rt=lerp(lerp(3.4,-.3,eio(t/1.3)),-.3,ub),lookD=lerp(1.6,2.4,ub);
    CP.copy(_cA).addScaledVector(_cF,-back).addScaledVector(YUP,up).addScaledVector(_cR,rt);TGT.copy(_cA).addScaledVector(_cF,15).addScaledVector(YUP,-lookD).addScaledVector(_cR,-rt*.8+.4*ub);
    var ul=eio((t-T.IMP)/.7);if(ul>0)TGT.lerp(PI_,ul);
    var u3=eo((t-T.IMP)/1.15);if(u3>0){_cQ.copy(CP).sub(PI_);CP.copy(PI_).addScaledVector(_cQ,1+1.75*u3)}
    UPV.copy(YUP);var ui=t-T.IMP;return lerp(55,52,ub)+(ui>0?4*eo(ui/.35)*(1-eio((ui-.35)/1.1)):0)}

/* ---------- дрон-перехоплювач («чайка» Saltline): до TI тримається в кадрі між камерою й шахедом (нижче й трохи лівіше від центру кадру), з ≈0,2 с
   поступово, а з ≈0,8 с різко відривається вперед і б'є в хвіст. Модель «чайки» — у масштабі 0,52 (≈0,56 м у кільцях; рідна ≈1,1 м),
   за 4,6 м від камери: у кадрі ≈1,3× від дрона збірки 1145 (так попросили). Положення — функція часу (через базову позу камери), тож seek детермінований. ---------- */
  var FSC=.52,ASP=1,_iC=new V3(),_iT=new V3(),_iU=new V3(),_iV=new V3(),_iW=new V3(),_iX=new V3(),_iY=new V3(),_i1=new V3(),_i2=new V3(),_i3=new V3(),_i4=new V3(),_iM=new THREE.Matrix4();
  function iw(s){return Math.pow(cl((s-.15)/(TI-.15)),2.3)}
  function ipos(s,o){var fv=camPose(s,_iC,_iT,_iU),vh=Math.atan(Math.tan(fovV(fv,ASP)*Math.PI/360)),hh=Math.atan(Math.tan(vh)*ASP);
    _iV.copy(_iT).sub(_iC).normalize();_iX.crossVectors(_iV,YUP).normalize();_iY.crossVectors(_iX,_iV);
    var D=4.6,w=iw(s);o.copy(_iC).addScaledVector(_iV,D).addScaledVector(_iY,-D*Math.tan(vh*.74)).addScaledVector(_iX,-D*Math.tan(hh*.36)+.12*Math.sin(s*2.3));
    o.y+=.05*Math.sin(s*3.7+1.1);
    _iW.copy(PI_).sub(dpos(TI,_i4)).add(dpos(s,_i4));                    // хвіст шахеда в мить s
    o.lerp(_iW,w);o.addScaledVector(_iX,.7*Math.sin(Math.PI*w));return o}
  function ivel(s,o){var h=.004;ipos(s+h,_i1);ipos(s-h,_i2);return o.copy(_i1).sub(_i2).multiplyScalar(1/(2*h))}
  var _jf=new V3(),_jr=new V3(),_ju=new V3(),_ja=new V3(),_jb=new V3();
  function imat(s,m){ivel(s,_jf);var h=.03;ivel(s+h,_ja);ivel(s-h,_jb);_ja.sub(_jb).multiplyScalar(1/(2*h));_jf.normalize();
    _jr.crossVectors(_jf,YUP).normalize();_ju.crossVectors(_jr,_jf);
    var p=.42,cp=Math.cos(p),sp=Math.sin(p),fx=_jf.x*cp-_ju.x*sp,fy=_jf.y*cp-_ju.y*sp,fz=_jf.z*cp-_ju.z*sp,ux=_ju.x*cp+_jf.x*sp,uy=_ju.y*cp+_jf.y*sp,uz=_ju.z*cp+_jf.z*sp;   // ніс униз ≈24°
    var bk=Math.max(-.5,Math.min(.5,Math.atan2(_ja.dot(_jr),9.81)*.8)),cb=Math.cos(bk),sb=Math.sin(bk),rx=_jr.x*cb-ux*sb,ry=_jr.y*cb-uy*sb,rz=_jr.z*cb-uz*sb;
    ux=ux*cb+_jr.x*sb;uy=uy*cb+_jr.y*sb;uz=uz*cb+_jr.z*sb;
    var lx=uy*fz-uz*fy,ly=uz*fx-ux*fz,lz=ux*fy-uy*fx,k=FSC;
    m.set(lx*k,ux*k,fx*k,0,ly*k,uy*k,fy*k,0,lz*k,uz*k,fz*k,0,0,0,0,1);ipos(s,_p);m.setPosition(_p);return m}       // модель «чайки»: z — уперед, y — угору, x = y × z

  /* періодичний value-noise 256² (R:16 клітин, G:32, B:64, A:8) */
  function noiseTex(){var N=256,d=new Uint8Array(N*N*4),r=RNG(77),PS=[16,32,64,8],L=PS.map(function(P){var a=new Float32Array(P*P);for(var i=0;i<P*P;i++)a[i]=r();return a});
    for(var y=0;y<N;y++)for(var x=0;x<N;x++)for(var c=0;c<4;c++){var P=PS[c],A=L[c],fx=x/N*P,fy=y/N*P,ix=Math.floor(fx),iy=Math.floor(fy),tx=fx-ix,ty=fy-iy;tx=tx*tx*(3-2*tx);ty=ty*ty*(3-2*ty);
      var x0=ix%P,x1=(ix+1)%P,y0=iy%P,y1=(iy+1)%P;d[(y*N+x)*4+c]=(lerp(lerp(A[y0*P+x0],A[y0*P+x1],tx),lerp(A[y1*P+x0],A[y1*P+x1],tx),ty)*255)|0}
    var t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
  /* білий шум 64² — колір і межі полів (без згладжування) */
  function hashTex(){var N=64,d=new Uint8Array(N*N*4),r=RNG(5151);for(var i=0;i<d.length;i++)d[i]=(r()*256)|0;
    var t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;return t}
  /* атлас «клубів» диму 2×2 (щільність в альфі) */
  function puffTex(){var N=256,d=new Uint8Array(N*N*4);
    for(var vy=0;vy<2;vy++)for(var vx=0;vx<2;vx++){var o=(vy*2+vx)*17.3+3;
      for(var y=0;y<128;y++)for(var x=0;x<128;x++){var u=(x+.5)/128-.5,v=(y+.5)/128-.5,rr=Math.sqrt(u*u+v*v)*2,n=0,a=.5,f=3.2;
        for(var k=0;k<5;k++){n+=a*pn(u*f+o+k*1.3,v*f-o*.7);a*=.5;f*=2.1}
        var dn=cl((1-rr)*1.45+n*1.25-.28);dn=dn*dn*(3-2*dn)*(1-ss(.8,1,rr));var i=((vy*128+y)*N+vx*128+x)*4;d[i]=d[i+1]=d[i+2]=255;d[i+3]=(dn*255)|0}}
    var t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
  function glowTex(){var N=64,d=new Uint8Array(N*N*4);for(var y=0;y<N;y++)for(var x=0;x<N;x++){var u=(x+.5)/N*2-1,v=(y+.5)/N*2-1,r=Math.sqrt(u*u+v*v),a=Math.exp(-r*r*5)*(1-ss(.85,1,r));var i=(y*N+x)*4;d[i]=d[i+1]=d[i+2]=255;d[i+3]=(a*255)|0}
    var t=new THREE.DataTexture(d,N,N,THREE.RGBAFormat);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t}
  function b64(s){var b=atob(s),n=b.length,u=new Uint8Array(n);for(var i=0;i<n;i++)u[i]=b.charCodeAt(i);return u.buffer}
  /* сітка з гри (SHD): позиції Uint16 у межах lo..hi, нормалі Int8, UV Uint16; v віддзеркалено — текстури з flipY=false (і для ImageBitmap у Worker) */
  function decodeQ(D){var n=D.n,q=new Uint16Array(b64(D.p)),uq=new Uint16Array(b64(D.uv)),nq=new Int8Array(b64(D.nm)),ix=new Uint16Array(b64(D.ix)),P=new Float32Array(n*3),UV=new Float32Array(n*2),N=new Float32Array(n*3),i,k;
    for(i=0;i<n;i++){for(k=0;k<3;k++){P[i*3+k]=D.lo[k]+q[i*3+k]/65535*(D.hi[k]-D.lo[k]);N[i*3+k]=nq[i*3+k]/127}UV[i*2]=uq[i*2]/65535;UV[i*2+1]=1-uq[i*2+1]/65535}
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));var ua=new THREE.BufferAttribute(UV,2);g.setAttribute('uv',ua);g.setAttribute('uv2',ua);
    g.setIndex(new THREE.BufferAttribute(ix,1));return g}

  var self={T:T,dur:T.END,TI:TI},W=1,H=1,DPR=1;
  var R=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:false,powerPreference:'high-performance'}),lastT=0;
  R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.0;R.setClearColor(0x0b0d0f,1);R.autoClear=false;
  var scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(55,1,.4,170000);
  var oscene=new THREE.Scene(),ocam=new THREE.OrthographicCamera(-1,1,1,-1,0,10);ocam.position.z=1;
  var g2=ov?ov.getContext('2d'):null;
  var SUN=new V3(.5,.7,-.5).normalize();
  var U={uSun:{value:SUN},uSunC:{value:new V3(2.5,2.4,2.22)},uFogA:{value:1.0e-4},uFogB:{value:7.5e-4},uNoise:{value:noiseTex()}};
  var PUFF=puffTex(),GLOW=glowTex(),HASH=hashTex();

  /* --- небо --- */
  var sky=new THREE.Mesh(new THREE.SphereGeometry(1,48,24),new THREE.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:false,side:THREE.BackSide,
    vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position*1000.0+cameraPosition,1.0);gl_Position=p;gl_Position.z=p.w*0.99999;}',
    fragmentShader:GL_COM+'\nvarying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=skyCol(d);'+
      'if(d.y>0.0){vec2 cp=d.xz/(d.y+0.05);float n=texture2D(uNoise,cp*vec2(0.035,0.16)+vec2(0.31,0.17)).r*0.62+texture2D(uNoise,cp*vec2(0.11,0.5)+vec2(0.7,0.2)).g*0.38;'+
      'float ci=smoothstep(0.6,0.88,n)*smoothstep(0.0,0.07,d.y)*smoothstep(0.75,0.25,d.y);vec3 cc=mix(vec3(0.80,0.84,0.92),vec3(1.25,1.2,1.12),pow(max(dot(d,uSun),0.0),3.0));c=mix(c,cc,ci*0.45);}'+
      'gl_FragColor=vec4(c,1.0);'+TM+'}'}));
  sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky);

  /* --- рельєф: полярна сітка навколо точки влучання; поля, лісосмуги, тіні від хмар нижнього шару --- */
  var CL1={y:1650,cov:.40,sc:1/21000,ox:.13,oy:.71};
  (function(){var NA=360,NR=190,A0=180,LL=5.8,RMAX=72000,sc=RMAX/(A0*(Math.exp(LL)-1)),nv=1+NA*NR,P=new Float32Array(nv*3),i,j,k;
    P[0]=0;P[1]=hgt(0,0);P[2]=0;
    for(i=1;i<=NR;i++){var r=A0*(Math.exp(i/NR*LL)-1)*sc;for(j=0;j<NA;j++){var a=(j/NA)*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r;k=1+(i-1)*NA+j;P[k*3]=x;P[k*3+1]=hgt(x,z);P[k*3+2]=z}}
    var ix=new Uint32Array(NA*3+(NR-1)*NA*6),q=0;for(j=0;j<NA;j++){ix[q++]=0;ix[q++]=1+(j+1)%NA;ix[q++]=1+j}
    for(i=1;i<NR;i++)for(j=0;j<NA;j++){var a0=1+(i-1)*NA+j,a1=1+(i-1)*NA+(j+1)%NA,b0=a0+NA,b1=a1+NA;ix[q++]=a0;ix[q++]=a1;ix[q++]=b0;ix[q++]=a1;ix[q++]=b1;ix[q++]=b0}
    var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setIndex(new THREE.BufferAttribute(ix,1));g.computeVertexNormals();
    var m=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:Object.assign({},U,{uHash:{value:HASH},uCl:{value:new THREE.Vector4(CL1.y,CL1.cov,CL1.sc,0)},uClO:{value:new THREE.Vector2(CL1.ox,CL1.oy)}}),extensions:{derivatives:true},
      vertexShader:'varying vec3 vW;varying vec3 vN;void main(){vW=position;vN=normal;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0);}',
      fragmentShader:GL_COM+'\nuniform sampler2D uHash;uniform vec4 uCl;uniform vec2 uClO;varying vec3 vW;varying vec3 vN;void main(){vec3 N=normalize(vN);'+
        'vec2 wv=(texture2D(uNoise,vW.xz*0.00006).rg-0.5)*600.0;vec2 rid=floor((vW.xz+wv)/2400.0);vec4 hr=texture2D(uHash,(rid+0.5)/64.0+vec2(0.37,0.61));float an=(hr.r-0.5)*1.5;float ca=cos(an),sa=sin(an);vec2 q=vec2(ca*vW.x-sa*vW.z,sa*vW.x+ca*vW.z)+hr.gb*997.0;'+
        'vec2 g=q/vec2(380.0,170.0);vec2 id=floor(g);vec2 f=fract(g);vec4 hs=texture2D(uHash,(id+0.5)/64.0);'+
        'vec3 alb=hs.r<0.27?vec3(0.07,0.125,0.042):hs.r<0.48?vec3(0.36,0.30,0.14):hs.r<0.66?vec3(0.15,0.105,0.068):hs.r<0.79?vec3(0.31,0.27,0.075):vec3(0.115,0.165,0.065);alb*=0.85+0.3*hs.g;'+
        'vec2 fw=fwidth(g);float lod=smoothstep(0.06,0.3,max(fw.x,fw.y));'+
        'float ex=1.0-smoothstep(0.028-fw.x,0.028+fw.x,min(f.x,1.0-f.x));float ez=1.0-smoothstep(0.06-fw.y,0.06+fw.y,min(f.y,1.0-f.y));'+
        'float tree=max(ex*step(0.5,hs.b),ez*step(0.55,hs.a));alb=mix(alb,vec3(0.032,0.055,0.028),tree*(1.0-lod));alb=mix(alb,vec3(0.17,0.165,0.085),lod);'+
        'alb*=0.82+0.36*texture2D(uNoise,vW.xz*0.00021).g;'+
        'vec3 pc=vW+uSun*((uCl.x-vW.y)/uSun.y);float cn=fbm(pc.xz*uCl.z+uClO);float cs=1.0-0.7*smoothstep(uCl.y,uCl.y+0.3,cn);'+
        'float dif=max(dot(N,uSun),0.0);vec3 amb=mix(vec3(0.10,0.11,0.10),vec3(0.30,0.38,0.50),0.5+0.5*N.y);'+
        'vec3 c=alb*(uSunC*dif*cs+amb);c=aerial(c,vW);gl_FragColor=vec4(c,1.0);'+TM+'}'}));
    m.frustumCulled=false;scene.add(m)})();

  /* --- хмари: розірваний нижній шар (купчасті) + рідкі клапті ближче до шахеда; освітлені сонцем, тіньові боки — блакитнуваті --- */
  function cloudLayer(y,cov,sc,den,ox,oy){var u=Object.assign({},U,{uCov:{value:cov},uSc:{value:sc},uDen:{value:den},uOff:{value:new THREE.Vector2(ox,oy)}});
    var m=new THREE.Mesh(new THREE.PlaneGeometry(240000,240000).rotateX(-Math.PI/2).translate(0,y,0),new THREE.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:'varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.0);}',
      fragmentShader:GL_COM+'\nuniform float uCov;uniform float uSc;uniform float uDen;uniform vec2 uOff;varying vec3 vW;'+
        'void main(){vec2 p=vW.xz*uSc+uOff;float n=fbm(p);float c=smoothstep(uCov,uCov+0.3,n);if(c<0.004)discard;'+
        'float n2=fbm(p+normalize(uSun.xz)*0.03);float lit=clamp(0.62+(n-n2)*4.5,0.45,1.5);float th=smoothstep(uCov,uCov+0.45,n);'+
        'vec3 col=uSunC*lit*0.38+vec3(0.40,0.47,0.60)*(1.0-0.3*th);vec3 vd=normalize(vW-cameraPosition);col+=uSunC*pow(max(dot(vd,uSun),0.0),6.0)*(1.0-th)*0.35;'+
        'col=mix(col,fogCol(vW),fogAmt(vW)*0.9);gl_FragColor=vec4(col,c*uDen);'+TM+'}'}));
    m.frustumCulled=false;scene.add(m);return m}
  var c1=cloudLayer(CL1.y,CL1.cov,CL1.sc,1.0,CL1.ox,CL1.oy);c1.renderOrder=1;
  var c2=cloudLayer(2060,.62,1/8600,.88,.52,.33);c2.renderOrder=2;

  /* --- оточення для PBR (рівнокутна панорама денного неба) --- */
  var env;(function(){var ec=mkCanvas(512,256),g=ec.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
    gr.addColorStop(0,'#4f7cc0');gr.addColorStop(.3,'#86a9da');gr.addColorStop(.47,'#cfdbe8');gr.addColorStop(.5,'#e4e9ee');gr.addColorStop(.53,'#d3d8dc');gr.addColorStop(.66,'#a7ab9c');gr.addColorStop(1,'#7d8270');
    g.fillStyle=gr;g.fillRect(0,0,512,256);var su=Math.atan2(SUN.z,SUN.x)/(2*Math.PI)+.5,sv=Math.asin(SUN.y)/Math.PI+.5,sx=su*512,sy=(1-sv)*256;
    [[0,1],[-512,1],[512,1]].forEach(function(o){var rg=g.createRadialGradient(sx+o[0],sy,0,sx+o[0],sy,60);rg.addColorStop(0,'rgba(255,250,238,.95)');rg.addColorStop(.25,'rgba(255,246,230,.45)');rg.addColorStop(1,'rgba(255,246,230,0)');g.fillStyle=rg;g.fillRect(0,0,512,256)});
    var et=new THREE.CanvasTexture(ec);et.mapping=THREE.EquirectangularReflectionMapping;et.encoding=THREE.sRGBEncoding;var pm=new THREE.PMREMGenerator(R);env=pm.fromEquirectangular(et).texture;pm.dispose()})();
  var sunL=new THREE.DirectionalLight(0xfff2df,2.3);sunL.position.copy(SUN).multiplyScalar(100);scene.add(sunL);scene.add(sunL.target);
  var boomL=new THREE.PointLight(0xff8a3a,0,90,2);scene.add(boomL);

  /* --- шахед: тіло (3 частини для руйнування), гвинт, диск розмиття --- */
  var drone={ok:false,parts:[],prop:null,disc:null};
  function loadTex(uri){var c=uri.indexOf(','),mime=uri.slice(5,uri.indexOf(';')),bin=atob(uri.slice(c+1)),u8=new Uint8Array(bin.length);for(var k=0;k<bin.length;k++)u8[k]=bin.charCodeAt(k);
    function mk(src){var t=new THREE.Texture(src);t.flipY=false;t.needsUpdate=true;return t}
    function img(){return new Promise(function(res,rej){if(typeof Image==='undefined'){rej(new Error('img'));return}var im=new Image();im.onload=function(){res(mk(im))};im.onerror=rej;im.src=uri})}
    if(typeof createImageBitmap!=='function'||typeof Blob==='undefined')return img();var bl=new Blob([u8],{type:mime});
    return createImageBitmap(bl,{colorSpaceConversion:'none',premultiplyAlpha:'none'}).catch(function(){return createImageBitmap(bl)}).then(mk,img)}
  var ready=Promise.all([loadTex(opt.tex.bc),loadTex(opt.tex.n),loadTex(opt.tex.orm)]).then(function(tx){
    var bc=tx[0],nm=tx[1],orm=tx[2];bc.encoding=THREE.sRGBEncoding;[bc,nm,orm].forEach(function(t){t.anisotropy=Math.min(4,R.capabilities.getMaxAnisotropy());t.needsUpdate=true});
    var mat=new THREE.MeshStandardMaterial({map:bc,normalMap:nm,aoMap:orm,roughnessMap:orm,metalnessMap:orm,metalness:1,roughness:1,envMap:env,envMapIntensity:1.0,side:THREE.DoubleSide});
    var gb=decodeQ(opt.mesh.body),pa=gb.attributes.position.array,ix=gb.index.array,L=[[],[],[]],C=[new V3(),new V3(),new V3()],NC=[0,0,0],k;
    for(var t=0;t<ix.length;t+=3){var a=ix[t],b=ix[t+1],c=ix[t+2],cx=(pa[a*3]+pa[b*3]+pa[c*3])/3;k=cx<-.42?1:cx>.42?2:0;L[k].push(a,b,c);
      C[k].x+=cx;C[k].y+=(pa[a*3+1]+pa[b*3+1]+pa[c*3+1])/3;C[k].z+=(pa[a*3+2]+pa[b*3+2]+pa[c*3+2])/3;NC[k]++}
    for(k=0;k<3;k++){var g=new THREE.BufferGeometry();['position','normal','uv','uv2'].forEach(function(n){g.setAttribute(n,gb.attributes[n])});g.setIndex(L[k]);
      var grp=new THREE.Group();grp.matrixAutoUpdate=false;var me=new THREE.Mesh(g,mat);me.frustumCulled=false;grp.add(me);scene.add(grp);
      drone.parts.push({grp:grp,c:C[k].multiplyScalar(1/Math.max(1,NC[k]))})}
    var gp=decodeQ(opt.mesh.prop),hub=opt.mesh.pc,piv=new THREE.Group();piv.position.set(hub[0],hub[1],hub[2]);
    var pm=new THREE.Mesh(gp,mat);pm.frustumCulled=false;piv.add(pm);
    var dc=mkCanvas(128,128),dg=dc.getContext('2d'),rg=dg.createRadialGradient(64,64,0,64,64,64);rg.addColorStop(0,'rgba(60,44,34,0)');rg.addColorStop(.14,'rgba(60,44,34,0)');rg.addColorStop(.2,'rgba(58,44,36,.30)');
    rg.addColorStop(.7,'rgba(70,54,42,.2)');rg.addColorStop(.93,'rgba(80,62,48,.1)');rg.addColorStop(1,'rgba(110,86,64,0)');dg.fillStyle=rg;dg.fillRect(0,0,128,128);
    var dt=new THREE.CanvasTexture(dc);dt.encoding=THREE.sRGBEncoding;
    var disc=new THREE.Mesh(new THREE.CircleGeometry(.43,40),new THREE.MeshBasicMaterial({map:dt,transparent:true,depthWrite:false,side:THREE.DoubleSide,opacity:1}));disc.position.z=-.005;disc.renderOrder=3;piv.add(disc);
    drone.parts[0].grp.add(piv);drone.prop=piv;drone.blade=pm;drone.disc=disc;drone.ok=true;
    R.compile(scene,cam);return self});

  /* --- «чайка» — дрон оригінального Saltline (WS у assets/saltline.js; 1146: «той, що з кільцями на двигунах»): біла броня з помаранчевим,
     чотири гвинти в кільцях-тунелях на трьох розтяжках, камера-куля на підвісі з лінзою й лампою, двостволка, строби (червоні, зелені, білий).
     Ті самі розміри, кольорові множники й «підсвітка згори» вершин, що в Saltline; броня й метал — заміна пресетів armor_white / gunmetal для r128.
     Напис «G-…» не беремо (правило: без написів на моделях); конус світла від лампи — теж (удень не видно). --- */
  var fpv=new THREE.Group(),frot=[];fpv.matrixAutoUpdate=false;(function(){
    var AL=Math.PI/2,_mm=new THREE.Matrix4(),_qq=new THREE.Quaternion(),_ee=new THREE.Euler(),_pv=new V3(),_sv=new V3(),_up=new V3(0,1,0);
    function XE(g,x,y,z,rx,ry,rz,sc){_ee.set(rx||0,ry||0,rz||0);_qq.setFromEuler(_ee);_pv.set(x,y,z);if(sc==null)sc=1;if(typeof sc==='number')_sv.set(sc,sc,sc);else _sv.set(sc[0],sc[1],sc[2]);_mm.compose(_pv,_qq,_sv);g.applyMatrix4(_mm);return g}
    function VT(a,b,h,n){return new THREE.CylinderGeometry(a,b,h,n||16,1)}
    function MS(a,b,h,n){return VT(a,b,h,n||12)}
    function UO(a,b,h,n){return VT(a,b,h,n||12).rotateZ(-AL)}
    function KI(a,b,h,n){return VT(a,b,h,n||12).rotateX(AL)}
    function UA(r,w,h,sx,sy,sz){var g=new THREE.SphereGeometry(r,w||14,h||10);g.scale(sx||1,sy||1,sz||1);return g}
    function TT(w,h,d,r){r=Math.min(r==null?.008:r,w/2-1e-4,h/2-1e-4,d/2-1e-4);var g=new THREE.BoxGeometry(w,h,d,3,3,3),P=g.attributes.position,N=g.attributes.normal,c=w/2,u=h/2,f=d/2,v=new V3();   // заокруглений брусок (Ei Saltline)
      function H(q,dd){var m=Math.abs(q),x=Math.sign(q);return m>dd-1e-5?x*dd:x*(dd-r)}
      for(var i=0;i<P.count;i++){var X=H(P.getX(i),c),Y=H(P.getY(i),u),Z=H(P.getZ(i),f),qx=Math.max(-(c-r),Math.min(c-r,X)),qy=Math.max(-(u-r),Math.min(u-r,Y)),qz=Math.max(-(f-r),Math.min(f-r,Z));
        v.set(X-qx,Y-qy,Z-qz);if(v.lengthSq()>1e-10){v.normalize();if((Math.abs(X)>c-1e-5?1:0)+(Math.abs(Y)>u-1e-5?1:0)+(Math.abs(Z)>f-1e-5?1:0)>=2){X=qx+v.x*r;Y=qy+v.y*r;Z=qz+v.z*r;N.setXYZ(i,v.x,v.y,v.z)}}
        P.setXYZ(i,X,Y,Z)}return g}
    function BN(pts,r,seg,closed,ten){var P=pts.map(function(q){return new V3(q[0],q[1],q[2])}),cu=new THREE.CatmullRomCurve3(P,!!closed,'catmullrom',ten||0),L=cu.getLength(),n=Math.max(2,Math.ceil(L/Math.max(.08,(r||.03)*3)));
      return new THREE.TubeGeometry(cu,Math.min(n,400),r||.03,seg||8,!!closed)}
    function VH(a,b,r1,r2,n){var A=new V3(a[0],a[1],a[2]),B=new V3(b[0],b[1],b[2]),g=VT(r2==null?r1:r2,r1,A.distanceTo(B),n||8);_qq.setFromUnitVectors(_up,B.clone().sub(A).normalize());_mm.compose(A.clone().add(B).multiplyScalar(.5),_qq,new V3(1,1,1));return g.applyMatrix4(_mm)}
    function JY(x,y,z){return XE(MS(.0075,.0075,.006,6),x,y,z)}
    var SH=[],ME=[],GL=[],LE=[];
    function A_(arr,g,col,off,shade){if(off)g.translate(off[0],off[1],off[2]);arr.push([g,col,shade!==false])}
    function mk(L,mat){var nv=0,i,k,gs=L.map(function(e){var g=e[0].index?e[0].toNonIndexed():e[0];nv+=g.attributes.position.count;return g});
      var P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),o=0;
      for(i=0;i<gs.length;i++){var g=gs[i],pa=g.attributes.position,na=g.attributes.normal,col=L[i][1],sh=L[i][2];
        for(k=0;k<pa.count;k++){var j=(o+k)*3,dd=sh?.74+.26*(na.getY(k)*.5+.5):1;P[j]=pa.getX(k);P[j+1]=pa.getY(k);P[j+2]=pa.getZ(k);N[j]=na.getX(k);N[j+1]=na.getY(k);N[j+2]=na.getZ(k);C[j]=col[0]*dd;C[j+1]=col[1]*dd;C[j+2]=col[2]*dd}o+=pa.count}
      var G2=new THREE.BufferGeometry();G2.setAttribute('position',new THREE.BufferAttribute(P,3));G2.setAttribute('normal',new THREE.BufferAttribute(N,3));G2.setAttribute('color',new THREE.BufferAttribute(C,3));
      var me=new THREE.Mesh(G2,mat);me.frustumCulled=false;return me}
    var mShell=new THREE.MeshStandardMaterial({color:new THREE.Color(0xaeb5b8).convertSRGBToLinear(),roughness:.5,metalness:.05,vertexColors:true,envMap:env}),
        mMetal=new THREE.MeshStandardMaterial({color:new THREE.Color(0x2a2d31).convertSRGBToLinear(),roughness:.36,metalness:.85,vertexColors:true,envMap:env}),
        mGlow=new THREE.MeshBasicMaterial({vertexColors:true}),mLens=new THREE.MeshBasicMaterial({color:new THREE.Color(0xffa040).convertSRGBToLinear().multiplyScalar(6)}),
        mDisc=new THREE.MeshBasicMaterial({color:0x0c0e0f,transparent:true,opacity:.42,depthWrite:false,side:THREE.DoubleSide});
    var Bs=[1.15,1.15,1.15],Hs=[1,.34,.08],oc=[.1,.11,.12],F5=[.95,.96,.97],rl=[.035,.035,.038],V1=[1,.7,.07],k0=[.45,.46,.48],Bn=[2.4,2.5,2.6],Os=[1,1,1];
    var R5=[[.33,.035,.3],[-.33,.035,.3],[.33,.035,-.3],[-.33,.035,-.3]],GY=[0,-.095,.275],BA=[0,-.167,.275],LA=[0,-.233,.3],GU=[0,-.085,-.1];
    A_(SH,XE(UA(1,20,12,.118,.074,.27),0,.02,0),Bs);
    A_(SH,XE(VT(1,.9,1,20),0,.02,.165,AL,0,0,[.094,.05,.06]),Hs);
    A_(SH,XE(VT(1,1,1,20),0,.02,-.02,AL,0,0,[.121,.012,.0765]),oc);
    A_(SH,XE(TT(.118,.014,.2,.005),0,.089,-.03),F5);A_(SH,XE(TT(.03,.006,.2,.002),0,.0975,-.03),Hs);
    [-.05,.05].forEach(function(l){[-.12,.06].forEach(function(c){A_(ME,JY(l,.097,c),Bn)})});
    A_(ME,XE(TT(.175,.06,.37,.016),0,-.035,-.005),k0);A_(ME,XE(TT(.12,.075,.11,.014),0,.005,-.265),Os);A_(SH,XE(TT(.124,.02,.03,.005),0,.03,-.3),Hs);
    A_(GL,XE(TT(.05,.006,.003,.001),0,0,-.321),[.3,1.6,.4],null,false);
    [1,-1].forEach(function(l){for(var c=0;c<4;c++)A_(ME,XE(TT(.004,.01,.06,.001),l*.0885,-.045+c*.016,-.06),[.2,.2,.2]);
      A_(ME,BN([[l*.075,-.055,.13],[l*.135,-.175,.16],[l*.135,-.192,.11],[l*.135,-.192,-.14],[l*.135,-.175,-.19],[l*.075,-.055,-.15]],.0085,6,false,.5),Bn);
      [.07,-.1].forEach(function(c){A_(SH,XE(KI(.0135,.0135,.07,8),l*.135,-.192,c),rl)});
      A_(ME,VH([l*.04,.07,-.17],[l*.085,.37,-.27],.004,.002,5),k0);A_(ME,XE(MS(.008,.01,.025,6),l*.04,.078,-.17),Bn)});
    A_(ME,XE(MS(.007,.007,.04,6),0,.105,.1),Bn);A_(SH,XE(MS(.034,.036,.018,14),0,.132,.1),Bs);A_(ME,XE(TT(.07,.03,.09,.008),0,-.075,.235),Os);
    var duct=new THREE.LatheGeometry([[.176,-.036],[.196,-.032],[.206,0],[.202,.03],[.19,.04],[.178,.032],[.173,0],[.176,-.036]].map(function(e){return new THREE.Vector2(e[0],e[1])}),28);
    for(var l=0;l<4;l++){var c=R5[l][0],u=R5[l][1],f=R5[l][2],h=Math.sign(c),p=Math.sign(f),m,x;
      A_(ME,VH([h*.07,0,p*.09],[c,u-.05,f],.017,.015,8),k0);
      A_(SH,XE(TT(.07,.045,.07,.014),h*.085,0,p*.1,0,h*p*.74,0),Bs);
      A_(SH,BN([[h*.09,.02,p*.12],[h*.18,.012,p*.19],[c-h*.05,u-.03,f-p*.04]],.005,5),rl);
      A_(ME,XE(MS(.04,.03,.075,12),c,u-.05,f),k0);A_(ME,XE(MS(.042,.042,.012,12),c,u-.02,f),Bn);
      A_(SH,XE(duct.clone(),c,u,f),Bs);A_(SH,XE(new THREE.TorusGeometry(.196,.0085,6,28),c,u+.036,f,AL,0,0),Hs);
      for(m=0;m<3;m++){x=m*2.094+.5+l;A_(ME,XE(TT(.145,.007,.016,.002),c+Math.cos(x)*.105,u-.022,f-Math.sin(x)*.105,0,x,0),k0)}
      for(m=-1;m<=1;m++){x=Math.atan2(p,h)+m*.2;A_(SH,XE(TT(.012,.05,.036,.003),c+Math.cos(x)*.205,u,f+Math.sin(x)*.205,0,-x,0),m===0?oc:V1)}
      var RS=[],RM=[];                                                                      // гвинт (крутиться): у власних координатах
      RM.push([XE(MS(.017,.02,.03,8),0,-.002,0),Bn,true]);RM.push([XE(TT(.158,.0035,.03,.001),.088,.008,0,.22,0,0),k0,true]);RM.push([XE(TT(.158,.0035,.03,.001),-.088,.008,0,-.22,0,0),k0,true]);
      RS.push([XE(TT(.02,.004,.031,.001),.158,.008,0,.22,0,0),V1,true]);RS.push([XE(TT(.02,.004,.031,.001),-.158,.008,0,-.22,0,0),V1,true]);
      var rg=new THREE.Group();rg.position.set(c,u,f);rg.add(mk(RS,mShell));rg.add(mk(RM,mMetal));fpv.add(rg);frot.push(rg);
      var dg=new THREE.RingGeometry(.03,.168,24,1);dg.rotateX(-AL);var dm=new THREE.Mesh(XE(dg,c,u+.008,f),mDisc);dm.renderOrder=4;dm.frustumCulled=false;fpv.add(dm)}
    A_(GL,XE(UA(.012,8,6),.33+.215,.035,.3),[10,.4,.2],null,false);A_(GL,XE(UA(.012,8,6),.33+.215,.035,-.3),[10,.4,.2],null,false);
    A_(GL,XE(UA(.012,8,6),-.33-.215,.035,.3),[.3,9,1],null,false);A_(GL,XE(UA(.012,8,6),-.33-.215,.035,-.3),[.3,9,1],null,false);A_(GL,XE(UA(.011,8,6),0,.05,-.325),[9,9,9],null,false);
    A_(ME,XE(MS(.036,.036,.014,12),0,-.004,0),k0,GY);A_(ME,XE(TT(.156,.01,.03,.003),0,-.014,0),Os,GY);[1,-1].forEach(function(l){A_(ME,XE(TT(.009,.075,.03,.003),l*.0735,-.05,0),Os,GY)});
    A_(ME,XE(UA(.06,18,12),0,0,0),k0,BA);A_(ME,XE(UO(.013,.013,.142,8),0,0,0),Bn,BA);A_(ME,XE(KI(.031,.036,.03,14),0,.004,.048),Os,BA);A_(LE,XE(KI(.025,.025,.004,14),0,.004,.0645),[1,1,1],BA,false);
    A_(ME,XE(KI(.012,.012,.01,8),.03,.036,.04),[.1,.12,.2],BA);A_(ME,XE(KI(.019,.023,.045,10),0,-.066,.003),k0,BA);A_(GL,XE(KI(.016,.016,.003,10),0,0,.001),[11,9.8,7.6],LA,false);
    A_(ME,XE(TT(.05,.03,.05,.006),0,.012,0),Os,GU);A_(ME,XE(UO(.012,.012,.07,8),0,-.005,0),Bn,GU);A_(ME,XE(TT(.052,.046,.13,.008),0,-.032,0),Os,GU);A_(SH,XE(TT(.054,.012,.05,.003),0,-.02,-.03),Hs,GU);
    [-.014,.014].forEach(function(l){A_(ME,XE(KI(.0085,.0085,.2,8),l,-.032,.16),k0,GU);A_(ME,XE(KI(.012,.012,.03,8),l,-.032,.255),Os,GU)});
    A_(ME,XE(TT(.045,.012,.012,.002),0,-.032,.2),Bn,GU);A_(ME,XE(TT(.03,.05,.05,.006),.04,-.035,-.02),k0,GU);
    fpv.add(mk(SH,mShell));fpv.add(mk(ME,mMetal));fpv.add(mk(GL,mGlow));fpv.add(mk(LE,mLens));
    fpv.visible=false;scene.add(fpv)})();

  /* --- стрічки-шлейфи (камерно-орієнтовані, обʼємне освітлення труби) --- */
  function Ribbons(maxV){var g=new THREE.BufferGeometry(),P=new Float32Array(maxV*3),TG=new Float32Array(maxV*3),PR=new Float32Array(maxV*4),CO=new Float32Array(maxV*4),IX=new Uint32Array(maxV*3);
    var aP=new THREE.BufferAttribute(P,3).setUsage(THREE.DynamicDrawUsage),aT=new THREE.BufferAttribute(TG,3).setUsage(THREE.DynamicDrawUsage),aR=new THREE.BufferAttribute(PR,4).setUsage(THREE.DynamicDrawUsage),aC=new THREE.BufferAttribute(CO,4).setUsage(THREE.DynamicDrawUsage),aI=new THREE.BufferAttribute(IX,1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position',aP);g.setAttribute('tng',aT);g.setAttribute('prm',aR);g.setAttribute('col',aC);g.setIndex(aI);
    var mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:'attribute vec3 tng;attribute vec4 prm;attribute vec4 col;varying vec2 vUV;varying float vA;varying vec3 vW;varying vec3 vR;varying vec3 vV;varying vec4 vC;'+
        'void main(){vec3 V=normalize(cameraPosition-position);vec3 Rr=cross(tng,V);float l=length(Rr);Rr=l>1e-4?Rr/l:vec3(1.0,0.0,0.0);vec3 w=position+Rr*prm.x*prm.y*0.5;'+
        'vUV=vec2(prm.w,prm.x);vA=prm.z;vW=w;vR=Rr;vV=V;vC=col;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.0);}',
      fragmentShader:GL_COM+'\nvarying vec2 vUV;varying float vA;varying vec3 vW;varying vec3 vR;varying vec3 vV;varying vec4 vC;'+
        'void main(){float s=vUV.y;float n=texture2D(uNoise,vec2(vUV.x*0.045,s*0.2+0.37)).r*0.62+texture2D(uNoise,vec2(vUV.x*0.17,s*0.55+0.1)).g*0.38;float pr=1.0-s*s;'+
        'float a=vA*smoothstep(0.0,0.5,pr-(1.0-n)*0.5);if(a<0.004)discard;vec3 N=normalize(vR*s+vV*sqrt(max(pr,0.0)));float l=clamp(0.5+0.5*dot(N,uSun),0.0,1.0);'+
        'float bk=pow(max(dot(-vV,uSun),0.0),5.0);vec3 c=vC.rgb*(uSunC*(0.22+0.78*l)*0.5+vec3(0.34,0.41,0.54));c+=uSunC*bk*(1.0-pr)*0.5*vC.rgb;c+=vec3(3.4,1.3,0.32)*vC.a*(0.3+0.7*n);'+
        'c=aerial(c,vW);gl_FragColor=vec4(c,a);'+TM+'}'});
    var mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=5;scene.add(mesh);var nv=0,ni=0;
    return {mesh:mesh,begin:function(){nv=0;ni=0},
      /* n точок: f(k,o) → o={x,y,z,w(ширина),a(альфа),u(відстань),r,g,b,e(жар)} */
      strip:function(n,f){if(n<2||nv+n*2>maxV)return;var o={},v0=nv,k,i,pts=[];for(k=0;k<n;k++){o={};f(k,o);pts.push(o)}
        for(k=0;k<n;k++){var p=pts[k],pa=pts[Math.max(0,k-1)],pb=pts[Math.min(n-1,k+1)],tx=pb.x-pa.x,ty=pb.y-pa.y,tz=pb.z-pa.z,tl=Math.sqrt(tx*tx+ty*ty+tz*tz)||1;
          for(var sd=-1;sd<=1;sd+=2){i=nv++;P[i*3]=p.x;P[i*3+1]=p.y;P[i*3+2]=p.z;TG[i*3]=tx/tl;TG[i*3+1]=ty/tl;TG[i*3+2]=tz/tl;PR[i*4]=sd;PR[i*4+1]=p.w;PR[i*4+2]=p.a;PR[i*4+3]=p.u;CO[i*4]=p.r;CO[i*4+1]=p.g;CO[i*4+2]=p.b;CO[i*4+3]=p.e||0}}
        for(k=0;k<n-1;k++){var a0=v0+k*2,b0=a0+1,a1=a0+2,b1=a0+3;IX[ni++]=a0;IX[ni++]=a1;IX[ni++]=b0;IX[ni++]=b0;IX[ni++]=a1;IX[ni++]=b1}},
      end:function(){g.setDrawRange(0,ni);aP.needsUpdate=aT.needsUpdate=aR.needsUpdate=aC.needsUpdate=aI.needsUpdate=true;mesh.visible=ni>0}}}
  var RB=Ribbons(6000);

  /* --- клуби (інстансовані білборди): дим (альфа, освітлений) і вогонь (адитивний) --- */
  function Puffs(max,fire){var g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));g.setIndex([0,1,2,0,2,3]);
    var A1=new Float32Array(max*4),A2=new Float32Array(max*4),A3=new Float32Array(max*4),a1=new THREE.InstancedBufferAttribute(A1,4).setUsage(THREE.DynamicDrawUsage),a2=new THREE.InstancedBufferAttribute(A2,4).setUsage(THREE.DynamicDrawUsage),a3=new THREE.InstancedBufferAttribute(A3,4).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('iP',a1);g.setAttribute('iA',a2);g.setAttribute('iC',a3);g.instanceCount=0;
    var mat=new THREE.ShaderMaterial({uniforms:Object.assign({},U,{uPuff:{value:PUFF}}),transparent:true,depthWrite:false,blending:THREE.NormalBlending,defines:fire?{FIRE:''}:{},
      vertexShader:'uniform vec3 uSun;attribute vec4 iP;attribute vec4 iA;attribute vec4 iC;varying vec2 vUv;varying vec2 vOff;varying vec4 vA;varying vec4 vC;varying vec3 vW;varying vec2 vS;'+
        'void main(){vec4 mv=viewMatrix*vec4(iP.xyz,1.0);float c=cos(iA.y),s=sin(iA.y);vec2 q=vec2(c*position.x-s*position.y,s*position.x+c*position.y);mv.xy+=q*iP.w;vOff=q*2.0;vUv=position.xy+0.5;vA=iA;vC=iC;vW=iP.xyz;'+
        'vec3 sv=(viewMatrix*vec4(uSun,0.0)).xyz;vS=normalize(sv.xy+vec2(1e-4));gl_Position=projectionMatrix*mv;}',
      fragmentShader:GL_COM+'\nuniform sampler2D uPuff;varying vec2 vUv;varying vec2 vOff;varying vec4 vA;varying vec4 vC;varying vec3 vW;varying vec2 vS;'+
        'void main(){float vr=vA.w;vec2 uv=(vUv+vec2(mod(vr,2.0),floor(vr*0.5)))*0.5;float d=texture2D(uPuff,uv).a;float a=d*vA.x;if(a<0.003)discard;\n'+
        '#ifdef FIRE\nfloat h=vA.z;vec3 fc=h>0.66?mix(vec3(2.6,0.85,0.16),vec3(3.8,1.8,0.48),(h-0.66)/0.34):h>0.33?mix(vec3(1.1,0.22,0.03),vec3(3.4,1.25,0.28),(h-0.33)/0.33):mix(vec3(0.03,0.0,0.0),vec3(1.1,0.22,0.03),h/0.33);'+
        'gl_FragColor=vec4(fc*vC.rgb,min(1.0,a*1.7));\n#else\nfloat l=clamp(0.5+0.55*dot(vOff,vS),0.0,1.0);l=mix(l,1.0-d*0.5,0.3);vec3 c=vC.rgb*(uSunC*(0.18+0.82*l)*0.5+vec3(0.33,0.40,0.53));c+=vec3(3.4,1.35,0.35)*vA.z*(0.35+0.65*d);'+
        'c=aerial(c,vW);gl_FragColor=vec4(c,a);\n#endif\n'+TM+'}'});
    var mesh=new THREE.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=fire?7:6;scene.add(mesh);
    var list=[];
    return {mesh:mesh,begin:function(){list.length=0},add:function(x,y,z,size,alpha,rot,heat,vr,r,gg,b){if(alpha<.003||size<=0)return;list.push([x,y,z,size,alpha,rot,heat,vr,r,gg,b,0])},
      end:function(){var n=Math.min(list.length,max),vm=cam.matrixWorldInverse.elements,i;
        for(i=0;i<list.length;i++){var p=list[i];list[i][11]=vm[2]*p[0]+vm[6]*p[1]+vm[10]*p[2]+vm[14]}list.sort(function(a,b){return a[11]-b[11]});
        for(i=0;i<n;i++){var q=list[i];A1[i*4]=q[0];A1[i*4+1]=q[1];A1[i*4+2]=q[2];A1[i*4+3]=q[3];A2[i*4]=q[4];A2[i*4+1]=q[5];A2[i*4+2]=q[6];A2[i*4+3]=q[7];A3[i*4]=q[8];A3[i*4+1]=q[9];A3[i*4+2]=q[10];A3[i*4+3]=1}
        g.instanceCount=n;a1.needsUpdate=a2.needsUpdate=a3.needsUpdate=true;mesh.visible=n>0}}}
  var SM=Puffs(900,false),FI=Puffs(900,true);

  /* --- спалах, ударна хвиля, уламки-меші --- */
  var flash=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,uniforms:{uT:{value:GLOW},uI:{value:0},uC:{value:new V3(1,.8,.6)}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);mv.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));gl_Position=projectionMatrix*mv;}',
    fragmentShader:'uniform sampler2D uT;uniform float uI;uniform vec3 uC;varying vec2 vUv;void main(){float a=texture2D(uT,vUv).a;gl_FragColor=vec4(uC*uI*a,1.0);}'}));
  flash.frustumCulled=false;flash.renderOrder=9;scene.add(flash);
  var shock=new THREE.Mesh(new THREE.SphereGeometry(1,40,20),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uA:{value:0}},
    vertexShader:'varying vec3 vN;varying vec3 vV;void main(){vec4 w=modelMatrix*vec4(position,1.0);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader:'uniform float uA;varying vec3 vN;varying vec3 vV;void main(){float f=1.0-abs(dot(normalize(vN),vV));f=pow(f,6.0);gl_FragColor=vec4(vec3(0.9,0.93,1.0)*f*uA,1.0);}'}));
  shock.frustumCulled=false;shock.renderOrder=8;scene.add(shock);
  var NDEB=64,deb=new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1,0),new THREE.MeshStandardMaterial({color:0x2c2a28,roughness:.75,metalness:.25,envMap:env}),NDEB);deb.frustumCulled=false;scene.add(deb);

  /* --- детерміновані набори частинок вибуху; уламки — чотирма пучками по діагоналях: згори лягають хрестом «X» --- */
  var rr=RNG(4242),EX={fb:[],sm:[],fr:[],db:[],wisp:[]};
  function rsph(o,r){var u=rr()*2-1,a=rr()*Math.PI*2,s=Math.sqrt(1-u*u);o.set(s*Math.cos(a),u,s*Math.sin(a)).multiplyScalar(r);return o}
  var FBV=new V3(0,1.2,-3);   // дрейф вогняної кулі: трохи вперед (інерція шахеда) і вгору; хрест уламків дрейфує разом із нею
  /* 1146: «X» — у площині кадру: чотири пучки по діагоналях екрана (права/верх камери після відʼїзду), без падіння; довжина пучків — від поля зору (KX) */
  var XR=new V3(),XU=new V3(),KX=.08;(function(){var c=new V3(),g=new V3(),u=new V3();camPose(TI+.9,c,g,u);var v=g.sub(c).normalize();XR.crossVectors(v,YUP).normalize();XU.crossVectors(XR,v).normalize()})();
  function calcKX(){var c=new V3(),g=new V3(),u=new V3(),fv=camPose(T.X1,c,g,u),vh=Math.atan(Math.tan(fovV(fv,ASP)*Math.PI/360)),hh=Math.atan(Math.tan(vh)*ASP);KX=c.distanceTo(PI_)*Math.tan(Math.min(vh,hh))*1.3/88}
  for(var i=0;i<28;i++){var d=rsph(new V3(),1);EX.fb.push({t0:TI+rr()*.01,p:d.clone().multiplyScalar(.35+rr()*.5),v:d.clone().multiplyScalar(3.5+rr()*10),k:3.5+rr()*2.5,s0:.55+rr()*.6,s1:2.0+rr()*2.0,cool:.22+rr()*.35,rot:rr()*6.3,rv:(rr()-.5)*1.5,vr:(rr()*4)|0})}
  for(i=0;i<16;i++){d=rsph(new V3(),1);EX.fb.push({t0:TI+.025+rr()*.02,p:d.clone().multiplyScalar(1.0).add(new V3(-.8,.4,-1.0)),v:d.clone().multiplyScalar(3+rr()*5.5),k:2.5,s0:.9,s1:2.8+rr()*2.2,cool:.3+rr()*.3,rot:rr()*6.3,rv:(rr()-.5),vr:(rr()*4)|0})}
  for(i=0;i<44;i++){d=rsph(new V3(),1);EX.sm.push({t0:TI+.012+rr()*.08,p:d.clone().multiplyScalar(.6+rr()*1.1),v:d.clone().multiplyScalar(2.2+rr()*5.5),k:1.6+rr(),s0:1.6,s1:4.4+rr()*4,rot:rr()*6.3,rv:(rr()-.5)*.6,vr:(rr()*4)|0,al:.7+rr()*.25,gr:.05+rr()*.07})}
  for(var b=0;b<4;b++){var th=Math.PI/4+b*Math.PI/2,bd=new V3().addScaledVector(XR,Math.cos(th)).addScaledVector(XU,Math.sin(th)).normalize();
    for(var j=0;j<13;j++){var dir=bd.clone().add(rsph(new V3(),.09*(.4+rr()))).normalize();EX.fr.push({b:b,dir:dir,v0:215+rr()*95,k:2.4+rr()*.9,hot:.08+rr()*.16,w:.18+rr()*.25,big:j%4===0,tr:true})}}
  for(i=0;i<30;i++){EX.fr.push({b:-1,dir:rsph(new V3(),1).normalize(),v0:120+rr()*160,k:3+rr(),hot:.06+rr()*.12,w:.1,big:false,tr:false})}
  for(i=0;i<NDEB;i++){d=rsph(new V3(),1);EX.db.push({v:d.multiplyScalar(14+rr()*34).add(new V3(0,0,-VD*.6)).add(new V3((rr()-.5)*20,4,0)),k:.9+rr()*.6,sz:.07+rr()*.25,ax:rsph(new V3(),1).normalize(),w:6+rr()*14})}
  for(i=0;i<26;i++){var sz=9+rr()*16,wz=PI_.z+VD*(TI+.4)-(i+rr()*.8)/26*VD*(TI+.2);EX.wisp.push({p:new V3((rr()-.5)*70,ALT-12-rr()*26,wz),s:sz,a:.3+rr()*.3,rot:rr()*6.3,vr:(rr()*4)|0})}
  /* уламки шахеда після влучання: 0 — фюзеляж (летить уперед і падає), 1 — праве крило (вправо), 2 — ліве крило (вліво) */
  var V0=dvel(TI,new V3());
  var PMOT=[{v:V0.clone().multiplyScalar(.9).add(new V3(-2.5,2.6,0)),k:.14,ax:new V3(-1,.25,1.6).normalize(),w:2.4},
            {v:V0.clone().multiplyScalar(.55).add(new V3(17,8,5)),k:.55,ax:new V3(.6,.4,.9).normalize(),w:7.5},
            {v:V0.clone().multiplyScalar(.62).add(new V3(-12,5,3)),k:.55,ax:new V3(-.5,.8,.3).normalize(),w:5.5}];
  var _m=new THREE.Matrix4(),_m2=new THREE.Matrix4(),_q=new THREE.Quaternion(),_v=new V3(),_w=new V3(),_c=new V3(),_R0=new THREE.Matrix4().extractRotation(M0);
  function dragX(v,k,dt){return k>1e-4?v*(1-Math.exp(-k*dt))/k:v*dt}
  function pieceMat(i,s,out){if(s<=TI){dmat(s,out);return out}var dt=s-TI,P=PMOT[i],c=drone.parts[i]?drone.parts[i].c:_c.set(0,0,0);
    _v.copy(c).applyMatrix4(M0);_v.x+=dragX(P.v.x,P.k,dt);_v.y+=dragX(P.v.y,P.k,dt)-4.9*dt*dt*.8;_v.z+=dragX(P.v.z,P.k,dt);
    _q.setFromAxisAngle(P.ax,P.w*dt*(1-Math.exp(-dt*3))+P.w*.15*dt);_m.makeRotationFromQuaternion(_q).multiply(_R0);
    _m2.makeTranslation(-c.x,-c.y,-c.z);out.copy(_m).multiply(_m2);var e=out.elements;e[12]+=_v.x;e[13]+=_v.y;e[14]+=_v.z;return out}
  function fragPos(F,dt,o){var bb=F.b>=0,x=dragX(F.v0,F.k,dt)*(bb?KX:1);o.copy(PI_).addScaledVector(F.dir,x);if(!bb)o.y-=2*dt*dt;o.addScaledVector(FBV,bb?dt:Math.min(dt,.5)*.4);return o}

  /* --- пост: проявлення / закриття у світле тло, спалах, легка віньєтка, зерно (один повноекранний прохід) --- */
  var post=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
    blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
    uniforms:{uFade:{value:0},uIris:{value:0},uFlash:{value:0},uVig:{value:.2},uSeed:{value:0},uAsp:{value:1},uBg:{value:new THREE.Color(0x0b0d0f).convertSRGBToLinear()}},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
    fragmentShader:'uniform float uFade;uniform float uIris;uniform float uFlash;uniform float uVig;uniform float uSeed;uniform float uAsp;uniform vec3 uBg;varying vec2 vUv;'+
      'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+uSeed)*43758.5453);}'+
      'void main(){vec2 q=(vUv-0.5)*vec2(uAsp,1.0);float r=length(q)*1.6;float vg=uVig*smoothstep(0.35,1.25,r);'+
      'float ir=clamp(uFade+uIris*smoothstep(0.0,1.0,r*0.9-0.25+uIris*0.6),0.0,1.0);'+
      'float a=1.0-(1.0-vg)*(1.0-ir);vec3 c=uBg*ir+vec3(1.0,0.97,0.9)*uFlash+vec3((h(vUv*731.0)-0.5)*0.004*(1.0-ir));'+
      'gl_FragColor=vec4(c,a);\n#include <encodings_fragment>\n}'}));
  post.frustumCulled=false;post.renderOrder=100;oscene.add(post);

  /* --- розмір --- */
  function resize(w,h,dpr){W=w;H=h;DPR=dpr;R.setPixelRatio(dpr);R.setSize(w,h,false);if(ov){ov.width=R.domElement.width;ov.height=R.domElement.height}
    var asp=R.domElement.width/Math.max(1,R.domElement.height);ASP=asp;calcKX();cam.aspect=asp;cam.updateProjectionMatrix();post.material.uniforms.uAsp.value=asp;R.clear()}
  self.resize=resize;

  /* ================= кадр ================= */
  var _pp=new V3(),_hv=new V3(),CP=new V3(),TGT=new V3(),UPV=new V3(),tmpM=new THREE.Matrix4();
  function frame(t){lastT=t;var s=t,aft=s>TI,dt=s-TI,i,a,sz,se;
    /* --- шахед --- */
    if(drone.ok){for(i=0;i<3;i++){var pg=drone.parts[i].grp;pieceMat(i,s,pg.matrix);pg.matrixWorldNeedsUpdate=true}
      var ang=s*2*Math.PI*6.2;if(aft)ang=TI*2*Math.PI*6.2+(1-Math.exp(-dt*2.2))/2.2*2*Math.PI*6.2;drone.blade.rotation.z=ang;
      drone.disc.material.opacity=ss(.15,.8,aft?Math.exp(-dt*2.2):1)}
    /* --- камера: базова поза + тремтіння «з рук» і від вибуху --- */
    var fov=camPose(t,CP,TGT,UPV),ub=eio((t-1.08)/.52),ur=1-ss(TI,TI+.8,t);
    var shk=.012+.25*Math.exp(-Math.max(0,t-T.IMP)*5)*(t>T.IMP?1:0),dist=CP.distanceTo(TGT);
    TGT.x+=(Math.sin(t*1.7)*.6+Math.sin(t*3.1+1)*.3+(t>T.IMP?Math.sin(t*41)*.5+Math.sin(t*57+2)*.4:0))*shk*dist*.1;
    TGT.y+=(Math.sin(t*2.3+.5)*.5+(t>T.IMP?Math.sin(t*47+1)*.5:0))*shk*dist*.1;
    cam.position.copy(CP);cam.up.copy(UPV);cam.lookAt(TGT);cam.rotateZ((.02*Math.sin(t*.7)-.035*ub)*ur);cam.fov=fovV(fov,cam.aspect);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    sky.position.copy(cam.position);
    /* --- FPV-дрон --- */
    var iv=s<TI;fpv.visible=iv;if(iv){imat(s,fpv.matrix);fpv.matrixWorldNeedsUpdate=true;for(i=0;i<4;i++)frot[i].rotation.y=s*(i===0||i===3?-1:1)*263+i*1.7}
    /* --- шлейфи (лише після влучання: дим фюзеляжу й крил, сірі смуги уламків) --- */
    RB.begin();SM.begin();FI.begin();
    if(aft){
      RB.strip(36,function(k,o){var u=k/35,se=TI+(1-Math.pow(1-u,1.3))*dt,age=s-se;pieceMat(0,se,tmpM);_v.set(0,0,-1.2).applyMatrix4(tmpM);_v.y+=age*1.4;
        o.x=_v.x;o.y=_v.y;o.z=_v.z;o.w=.7+5.5*(1-Math.exp(-age*1.2))+1.0*age;o.a=.88*Math.exp(-age*.2)*ss(0,.015,se-TI+.001);o.u=se*60;o.r=o.g=o.b=.06;o.e=.3*Math.exp(-age*12)});
      [1,2].forEach(function(pi){RB.strip(22,function(k,o){var u=k/21,se=TI+(1-Math.pow(1-u,1.4))*dt,age=s-se;pieceMat(pi,se,tmpM);_v.set(pi===1?-.9:.9,0,-.3).applyMatrix4(tmpM);_v.y+=age*.8;
        o.x=_v.x;o.y=_v.y;o.z=_v.z;o.w=.25+2.2*(1-Math.exp(-age*1.2));o.a=.45*Math.exp(-age*.45);o.u=se*40+pi*7;o.r=o.g=o.b=.3;o.e=.3*Math.exp(-age*12)})});
      for(var fi=0;fi<EX.fr.length;fi++){if(!EX.fr[fi].tr)continue;(function(Fr,fi){RB.strip(12,function(k,o){var u=k/11,se=TI+u*dt,age=s-se;fragPos(Fr,se-TI,_v);_v.y+=age*.5*KX;
        o.x=_v.x;o.y=_v.y;o.z=_v.z;o.w=(Fr.w*.7+(Fr.big?2.3:1.6)*(1-Math.exp(-age*1.0)))*KX*2.7;o.a=(Fr.big?.78:.62)*Math.exp(-age*.3)*ss(0,.004,se-TI)*ss(0,.02,age);o.u=dragX(Fr.v0,Fr.k,se-TI)*KX*6+fi*13;o.r=o.g=o.b=Fr.big?.07:.1;o.e=.12*Math.exp(-(se-TI)/Fr.hot)})})(EX.fr[fi],fi)}
    }
    RB.end();
    /* --- клуби --- */
    for(i=0;i<EX.wisp.length;i++){var Wp=EX.wisp[i];SM.add(Wp.p.x,Wp.p.y,Wp.p.z,Wp.s,Wp.a*(1-ss(1.45,1.95,t)),Wp.rot,0,Wp.vr,.95,.95,.97)}
    if(aft){
      for(i=0;i<EX.fb.length;i++){var B=EX.fb[i];a=s-B.t0;if(a<0)continue;_v.copy(PI_).add(B.p).addScaledVector(B.v,(1-Math.exp(-B.k*a))/B.k).addScaledVector(FBV,a);_v.y+=a*a*1.2;
        var heat=Math.exp(-a/B.cool);sz=B.s0+(B.s1-B.s0)*(1-Math.exp(-a*5));FI.add(_v.x,_v.y,_v.z,sz,.34*ss(0,.006,a)*(heat>.05?1:heat*20),B.rot+B.rv*a,heat,B.vr,1,1,1)}
      for(i=0;i<EX.sm.length;i++){var Sm=EX.sm[i];a=s-Sm.t0;if(a<0)continue;_v.copy(PI_).add(Sm.p).addScaledVector(Sm.v,(1-Math.exp(-Sm.k*a))/Sm.k).addScaledVector(FBV,a*.9);_v.y+=a*1.6;
        sz=Sm.s0+(Sm.s1-Sm.s0)*(1-Math.exp(-a*1.6))+a*1.2;SM.add(_v.x,_v.y,_v.z,sz,Sm.al*ss(0,.03,a)*Math.exp(-a*.12),Sm.rot+Sm.rv*a,1.1*Math.exp(-a/.35),Sm.vr,Sm.gr,Sm.gr,Sm.gr*.95)}
      for(i=0;i<EX.fr.length;i++){var Fr=EX.fr[i];fragPos(Fr,dt,_v);var hh=Math.exp(-dt/Fr.hot);if(hh>.03)FI.add(_v.x,_v.y,_v.z,Fr.big?.36:.22,.85,0,.4+.3*hh,i&3,1,1,1)}
      for(var kf=0;kf<26;kf++){se=TI+kf*.03;if(se>s)break;a=s-se;pieceMat(0,se,tmpM);_v.set((kf%3-1)*.3,.1,-.9).applyMatrix4(tmpM);_v.y+=a*1.5;var hf=Math.exp(-a/.16)*Math.exp(-(se-TI)*.9);
        if(hf>.08)FI.add(_v.x,_v.y,_v.z,1.2+a*3,ss(0,.01,a)*ss(.08,.25,hf),kf*1.7,hf,kf&3,1,1,1)}
    }
    SM.end();FI.end();
    /* --- уламки-меші --- */
    deb.visible=aft;if(aft){for(i=0;i<NDEB;i++){var Db=EX.db[i];_v.set(0,0,0).applyMatrix4(M0);_v.x+=dragX(Db.v.x,Db.k,dt);_v.y+=dragX(Db.v.y,Db.k,dt)-4.9*dt*dt;_v.z+=dragX(Db.v.z,Db.k,dt);
      _q.setFromAxisAngle(Db.ax,Db.w*dt);_m.compose(_v,_q,_w.set(Db.sz,Db.sz*.6,Db.sz*1.3));deb.setMatrixAt(i,_m)}deb.instanceMatrix.needsUpdate=true}
    /* --- спалах / ударна хвиля / світло --- */
    var fI=aft?Math.exp(-dt/.05)*1.0+Math.exp(-dt/.3)*.08:0;flash.visible=fI>.01;flash.position.copy(PI_);flash.scale.set(8,8,1);flash.material.uniforms.uI.value=fI*.45;
    var shA=aft&&dt<.06?Math.pow(1-dt/.06,1.6)*.1:0;shock.visible=shA>0;shock.position.copy(PI_);shock.scale.setScalar(2+330*dt);shock.material.uniforms.uA.value=shA;
    boomL.position.copy(PI_);boomL.intensity=aft?(70*Math.exp(-dt/.05)+16*Math.exp(-dt/.4)):0;
    /* --- пост: проявлення, спалах, закриття у світле тло --- */
    var pu=post.material.uniforms,fin=1-ss(0,.4,t);pu.uFade.value=Math.max(fin,ss(T.F0+.35,T.F1,t));pu.uIris.value=ss(T.F0-.05,T.F1-.1,t);pu.uFlash.value=aft?Math.exp(-dt/.05)*.12:0;pu.uSeed.value=(t*30|0)%97;
    /* --- рендер --- */
    R.clear();R.render(scene,cam);R.render(oscene,ocam);
    /* --- 2D: логотип — ротори вилітають з епіцентру над сценою --- */
    var EP=null;if(aft&&t>T.X0-.1&&t<T.X2+.05){_hv.copy(PI_).addScaledVector(FBV,dt).project(cam);EP=[(_hv.x*.5+.5)*W,(-_hv.y*.5+.5)*H]}
    if(g2)logo2D(g2,W,H,DPR,t,EP);
    return {s:s}}

  self.frame=frame;self.ready=ready;self.resize=resize;self.cam=cam;
  self.fpvAt=function(t){var o=new V3(),c=new V3(),g=new V3(),u=new V3(),tl=new V3();camPose(t,c,g,u);ipos(t,o);tl.copy(PI_).sub(dpos(TI,new V3())).add(dpos(t,new V3()));var r=function(v){return [+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)]};return {cam:r(c),fpv:r(o),tail:r(tl),dc:+o.distanceTo(c).toFixed(2),dt:+o.distanceTo(tl).toFixed(2),w:+iw(t).toFixed(3)}};
  self.state=function(){var hf=2*Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect)*180/Math.PI;return {w:W,h:H,dpr:DPR,bw:R.domElement.width,bh:R.domElement.height,ow:ov?ov.width:0,oh:ov?ov.height:0,asp:cam.aspect,fov:cam.fov,hfov:hf,t:lastT,cam:[cam.position.x,cam.position.y,cam.position.z],fpv:fpv.visible,ok:drone.ok}};
  self.dispose=function(){try{R.dispose();R.forceContextLoss()}catch(x){}};
  return self}
return {T:T,fovV:fovV,logo2D:logo2D,logoBox:logoBox,S3D:S3D}}

/* ===== цикл у Worker ===== */
function WBOOT(E){var S=null,ov=null,W=1,H=1,DPR=1,stop=false,acc=0,lt=0,sent=false,seeking=false,lg=false,nst=0,w0=0,
    R_=(typeof requestAnimationFrame==='function')?function(f){return requestAnimationFrame(f)}:function(f){return setTimeout(function(){f(performance.now())},16)};
  function st(){if(S){var s=S.state();s.mode='worker';postMessage({k:'st',s:s})}}
  function drawLogo(){if(!ov)return;ov.width=Math.round(W*DPR);ov.height=Math.round(H*DPR);E.logo2D(ov.getContext('2d'),W,H,DPR,E.T.END);postMessage({k:'st',s:{w:W,h:H,dpr:DPR,ow:ov.width,oh:ov.height,t:E.T.END,mode:'logo'}})}
  function logo(why){postMessage({k:'fail',why:why});if(S){try{S.dispose()}catch(x){}}S=null;lg=true;try{drawLogo()}catch(x){}postMessage({k:'txt'});postMessage({k:'end'})}
  function loop(ts){if(stop||seeking||!S)return;if(!w0)w0=ts;if(lt)acc+=Math.min(ts-lt,50);lt=ts;if(ts-w0>9000)acc=E.T.END*1000;var t=Math.min(acc/1000,E.T.END);S.frame(t);
    if(!sent&&t>=E.T.TXT){sent=true;postMessage({k:'txt'})}if(++nst%8===0)st();
    if(t<E.T.END)R_(loop);else{st();postMessage({k:'end'})}}
  self.onmessage=function(ev){var m=ev.data||{};
    if(m.k==='init'){ov=m.ov;W=m.w;H=m.h;DPR=m.dpr;
      var ok=!!self.THREE;for(var i=0;i<(m.three||[]).length&&!ok;i++){try{importScripts(m.three[i]);ok=!!self.THREE}catch(x){}}
      if(!ok){logo('three');return}if(!m.mesh||!m.tex){logo('data');return}
      try{S=new E.S3D(m.gl,ov,{mesh:m.mesh,tex:m.tex});S.resize(W,H,DPR)}catch(x){logo('gl:'+(x&&x.message||x));return}
      S.ready.then(function(){if(stop||!S)return;postMessage({k:'ready'});if(seeking){S.frame(acc/1000);st();return}st();R_(loop)},function(){logo('tex')})}
    else if(m.k==='size'){W=m.w;H=m.h;DPR=m.dpr;if(S){S.resize(W,H,DPR);S.frame(Math.min(acc/1000,E.T.END));st()}else if(lg)drawLogo()}
    else if(m.k==='seek'){seeking=true;acc=m.ms;if(S){S.frame(m.ms/1000);st()}}
    else if(m.k==='stop'){stop=true;if(S){try{S.dispose()}catch(x){}}S=null}}}

  /* ===== драйвер (головний потік) ===== */
  var E=ENGINE3D(window);
  /* розміри — від блоку заставки (а не від innerWidth: на iOS вони розходяться з панеллю адреси); dpr ≤2 і ≤2,6 Мп на кадр */
  function dims(){var r=e.getBoundingClientRect(),w=Math.round(r.width)||innerWidth||390,h=Math.round(r.height)||innerHeight||700,d=Math.min(window.devicePixelRatio||1,2);
    d=Math.max(.75,Math.min(d,Math.sqrt(2.6e6/(w*h))));return {w:w,h:h,dpr:Math.round(d*100)/100}}
  function layText(D){var L=E.logoBox(D.w,D.h);if(tc)tc.style.top=Math.round(L.ty)+'px';if(tt)tt.style.fontSize=L.fs+'px';
    if(ic){ic.style.width=ic.style.height=L.S+'px';ic.style.left=Math.round(L.cx-L.S/2)+'px';ic.style.top=Math.round(L.cy-L.S/2)+'px'}}
  var D=dims();layText(D);
  var rdy=new Promise(function(r){rdyF=r});
  var api=window.__splash={mode:'none',TEND:E.T.END*1000,TXT:E.T.TXT*1000,TI:E.T.IMP*1000,ready:rdy,
    seek:function(ms){if(ms<E.T.TXT*1000){cls('txt',false);cls('wait',false)}if(mode==='main'&&S){stopped=true;if(raf)cancelAnimationFrame(raf);raf=0;S.frame(ms/1000);last=S.state();last.mode='main';if(ms>=E.T.TXT*1000)txt();return last}
      if(mode==='worker'&&wk){wk.postMessage({k:'seek',ms:ms});if(ms>=E.T.TXT*1000)txt()}return last},
    fpv:function(ms){return mode==='main'&&S?S.fpvAt(ms/1000):null},
    state:function(){var s=last||{};s.mode=mode;s.ended=ended;s.want=want;s.gone=gone;s.started=started;s.fail=api.fail||'';return s}};
  function logoMain(){mode=api.mode='logo';try{ov.width=Math.round(D.w*D.dpr);ov.height=Math.round(D.h*D.dpr);E.logo2D(ov.getContext('2d'),D.w,D.h,D.dpr,E.T.END)}catch(x){cls('fb')}
    last={w:D.w,h:D.h,dpr:D.dpr,t:E.T.END,mode:'logo'};rdyF(false);end()}
  function onSize(){if(!e)return;var n=dims();if(n.w===D.w&&n.h===D.h&&n.dpr===D.dpr)return;D=n;layText(D);
    if(mode==='worker'&&wk)wk.postMessage({k:'size',w:D.w,h:D.h,dpr:D.dpr});
    else if(mode==='main'&&S){S.resize(D.w,D.h,D.dpr);S.frame(last.t||0);last=S.state();last.mode='main'}
    else if(mode==='logo'){try{ov.width=Math.round(D.w*D.dpr);ov.height=Math.round(D.h*D.dpr);E.logo2D(ov.getContext('2d'),D.w,D.h,D.dpr,E.T.END)}catch(x){}}}
  addEventListener('resize',onSize);addEventListener('orientationchange',function(){setTimeout(onSize,80)});
  try{if(window.visualViewport)visualViewport.addEventListener('resize',onSize)}catch(x){}try{if(window.ResizeObserver)new ResizeObserver(onSize).observe(e)}catch(x){}
  var red=false;try{red=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(x){}
  var A=window.__MFSP||{};
  if(auto||stat||toMap||red||!A.m||!A.t||!gl||!ov||!ov.getContext){mode=api.mode='static';fb(auto?'auto':stat?'static':toMap?'map':red?'reduced':'data');return}
  cls('pre');setTimeout(function(){if(!started&&!ended)cls('slow')},700);
  setTimeout(function(){if(!started&&!ended)fb('timeout')},7000);                          // three так і не підвантажився / WebGL мовчить — кінцевий кадр без сцени
  /* three для Worker — той самий файл, що вантажить гра (кеш), і запасний CDN */
  var TU=['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','https://unpkg.com/three@0.128.0/build/three.min.js'];
  [].forEach.call(document.querySelectorAll('script[src*="three"]'),function(s){if(s.src&&TU.indexOf(s.src)<0)TU.unshift(s.src)});
  var canW=!forceMain&&typeof OffscreenCanvas!=='undefined'&&!!gl.transferControlToOffscreen&&!!ov.transferControlToOffscreen&&typeof Worker!=='undefined'&&typeof Blob!=='undefined'&&!!(window.URL&&URL.createObjectURL);
  if(canW){var w0=null;try{w0=new Worker(URL.createObjectURL(new Blob(['"use strict";var E=('+ENGINE3D.toString()+')(self);('+WBOOT.toString()+')(E);'],{type:'text/javascript'})))}catch(x){w0=null}
    if(w0){var og=gl.transferControlToOffscreen(),oo=ov.transferControlToOffscreen();wk=w0;mode=api.mode='worker';
      wk.onmessage=function(ev){var m=ev.data||{};if(m.k==='st')last=m.s;else if(m.k==='ready'){if(!ended){started=true;cls('pre',false);cls('slow',false)}rdyF(true)}
        else if(m.k==='txt')txt();else if(m.k==='end'){rdyF(false);end()}else if(m.k==='fail'){api.fail=m.why}};
      wk.onerror=function(){fb('worker')};
      try{wk.postMessage({k:'init',gl:og,ov:oo,w:D.w,h:D.h,dpr:D.dpr,three:TU,mesh:A.m,tex:A.t},[og,oo])}catch(x){fb('post')}
      return}}
  /* головний потік: three підвантажується нижче в тілі сторінки — чекаємо до 6 с */
  var tw=0;(function wt(){if(stopped||ended)return;if(window.THREE){mainGo();return}if((tw+=100)>6000){fb('three');return}setTimeout(wt,100)})();
  function mainGo(){try{S=new E.S3D(gl,ov,{mesh:A.m,tex:A.t});S.resize(D.w,D.h,D.dpr);mode=api.mode='main'}catch(x){S=null;api.fail='gl';logoMain();return}
    var acc=0,lt=0,sent=false,w0=0;
    function loop(ts){if(stopped||!S)return;if(!w0)w0=ts;if(lt)acc+=Math.min(ts-lt,50);lt=ts;if(ts-w0>9000)acc=E.T.END*1000;var t=Math.min(acc/1000,E.T.END);S.frame(t);last=S.state();last.mode='main';
      if(!sent&&t>=E.T.TXT){sent=true;txt()}if(t<E.T.END)raf=requestAnimationFrame(loop);else{raf=0;end()}}
    S.ready.then(function(){if(ended)return;started=true;cls('pre',false);cls('slow',false);rdyF(true);if(!stopped)raf=requestAnimationFrame(loop)},function(){try{S.dispose()}catch(x){}S=null;logoMain()})}
})();
