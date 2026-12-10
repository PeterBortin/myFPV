/* ===== 1148: своє ППО — ЗРК (радар, пускова, перехоплювачі) і мобільна вогнева група (прапорець SALT_FEAT.ppo) =====
   Запит: «створити своє ППО, яке іноді збиває ракети (анімації, ефекти, механіка)». Обрано: ЗРК + мобільна група.
   · ЗРК. За 55–125 м від місця висадки стає батарея ЗСУ: пускова на шасі 6×6 (поворотна основа, пакет із чотирьох контейнерів, аутригери)
     і радар на причепі (антена обертається). Радар бачить ворожі ракети до 2,6 км: крилаті, балістичні, гіперзвукові (свої удари гравця не чіпає).
     Розрахунок: чи встигає перехоплювач — якщо так, пакет повертається за азимутом цілі, зриває кришку контейнера, пуск: спалах, дим на позиції,
     ракета з факелом і димним слідом іде на упередження. Влучає не щоразу: перший пуск — крилата 30 %, балістична 22 %, гіперзвукова 8 %
     (вирішується в мить пуску). Влучила — розрив у повітрі, палаючі уламки падають; промах — ракета проходить повз і самоліквідується,
     якщо часу досить — другий пуск (шанс × 0,6). Разом виходить: крилату збивають приблизно у двох випадках із п'яти, балістичну — в одному з трьох, гіперзвукову — в одному з восьми («іноді», як і просили; числа — PPO.cfg.pk і pk2). Чотири ракети в пакеті, далі перезаряджання 70 с (пакет опускається, потім піднімається).
     Відійшов далі 650 м — батарея знімається й розгортається ближче (не одразу).
     Свій ядерний удар ближче 380 м від батареї її знищує (ppoLost): обгорілі остови стоять 2,5 хв, далі приходить нова.
   · Мобільна вогнева група: пікап зі спареною зеніткою в кузові, навідник на сидінні. Б'є чергами з трасерами по шахедах (до 950 м),
     крилатих ракетах (до 700 м) і ворожому гелікоптеру (до 900 м): башта веде ціль з упередженням, стволи підіймаються; влучання — за ймовірністю
     від відстані. Збиті нею шахеди не йдуть у залік завдання «збий шахеди».
   · Радіо: розгортання, пуск, результат, перезаряджання, робота групи.
   Моделі зібрано кодом у стилі Saltline (фаски, деталі, знос), піксельний камуфляж, без написів; розпізнавальний знак — маленький прапор.
   Лише додає: нічого наявного не обгортає, крім читання списків WAR.msl, SH.list, HELE.list. Вимкнути: ?off=ppo. */
const PPO={site:null,dep:null,keep:null,depT:9,msl:[],deb:[],sayT:-99,gsayT:-99,gkT:-99,farT:0,mat:null,flag:null,glow:null,geo:{},
  cfg:{pk:{cruise:.3,ball:.22,hyper:.08},pk2:.6,rMax:2600,ammo:4,reload:70,far:650,elev:.98,gunR:950,gunMsl:700,gunHeli:900,lost:150},
  stat:{deploy:0,move:0,noSpot:0,buildMs:0,launch:0,hit:0,miss:0,late:0,reload:0,burst:0,rounds:0,gunHit:0,shDown:0,mslDown:0,heliHit:0,lost:0}};
function ppoSay(t,s,force){if(!force&&X43.t-PPO.sayT<6)return;PPO.sayT=X43.t;try{warRadio(t,s||3);}catch(e){}}
/* ── матеріали: піксельний камуфляж, прапор, сяйво факела ── */
function ppoMat(T){
  if(PPO.mat)return PPO.mat;const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');let s=90217;const R=()=>{s=(s*16807)%2147483647;return s/2147483647;};
  x.fillStyle='#5b6147';x.fillRect(0,0,256,256);const C=['#3e4733','#7c795c','#2d3428','#4c5641','#696c50'];
  for(let k=0;k<70;k++){const cx=(R()*32)|0,cy=(R()*32)|0,col=C[(R()*C.length)|0],n=6+((R()*16)|0);let px=cx,py=cy;x.fillStyle=col;
    for(let i=0;i<n;i++){x.fillRect(((px%32)+32)%32*8,((py%32)+32)%32*8,8,8);if(R()<.5)px+=R()<.5?1:-1;else py+=R()<.5?1:-1;}}
  x.globalAlpha=.1;for(let i=0;i<900;i++){x.fillStyle=R()<.5?'#000':'#a8a888';x.fillRect(R()*256,R()*256,1+R()*2,1+R()*4);}
  const tx=new T.CanvasTexture(c);tx.wrapS=tx.wrapT=T.RepeatWrapping;try{tx.colorSpace=T.SRGBColorSpace;}catch(e){}try{tx.anisotropy=4;}catch(e){}
  const fc=document.createElement('canvas');fc.width=48;fc.height=32;const f=fc.getContext('2d');f.fillStyle='#1f57b0';f.fillRect(0,0,48,16);f.fillStyle='#f2c51c';f.fillRect(0,16,48,16);   // прапор без жодного напису
  const ft=new T.CanvasTexture(fc);try{ft.colorSpace=T.SRGBColorSpace;}catch(e){}PPO.flag=new T.MeshStandardMaterial({map:ft,roughness:.7,metalness:.05});
  return PPO.mat=new T.MeshStandardMaterial({map:tx,roughness:.8,metalness:.2});
}
function ppoGlow(T){if(PPO.glow)return PPO.glow;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,240,205,.9)');g.addColorStop(.5,'rgba(255,180,95,.35)');g.addColorStop(1,'rgba(255,140,50,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
  const t=new T.CanvasTexture(c);try{t.colorSpace=T.SRGBColorSpace;}catch(e){}return PPO.glow=t;}
/* ── моделі (x — уперед, y — вгору) ── */
/* колесо — окрема модель (радіус 0,5, ширина 0,36, вісь уздовж z): збирається один раз, на машини ставляться копії з масштабом — 16 коліс не збираються 16 разів */
SALT_X.x_ppo_whl=K=>{
  const D='steel_dark',V='steel_galv',H=Math.PI/2;
  K.cyl('tire',.5,.5,.3,0,0,0,30,H);for(const z of [-.165,.165]){K.cyl('tire',.47,.5,.03,0,0,z,30,H);K.cyl('tire',.4,.47,.012,0,0,z*1.13,30,H);}      // протектор і боковини
  for(let i=0;i<18;i++){const a=i/18*6.283;const q=K.box('tire',.07,.035,.34,Math.cos(a)*.505,Math.sin(a)*.505,0,0,0,a+H,.008);}                         // грунтозачепи
  for(const z of [-.186,.186]){const sd=z>0?1:-1;K.cyl(D,.3,.3,.02,0,0,z,24,H);K.cyl(V,.27,.19,.05,0,0,z-sd*.03,24,H);K.cyl(D,.11,.11,.07,0,0,z+sd*.01,14,H);K.cyl(V,.045,.045,.1,0,0,z+sd*.015,10,H);
    for(let i=0;i<8;i++){const a=i/8*6.283;K.cyl(V,.018,.018,.03,Math.cos(a)*.15,Math.sin(a)*.15,z+sd*.012,6,H);}}                                         // диск, маточина, гайки
};
function ppoWheels(G,par,L,r,w){const M=PPO.keep||(PPO.dep&&PPO.dep.M);if(!M)return;if(!M.whl)M.whl=ppoBuild(G,'x_ppo_whl');for(const q of L){const o=M.whl.clone(true);o.position.set(q[0],q[1],q[2]);o.scale.set(r/.5,r/.5,w/.36);o.rotation.z=Math.random()*6.28;par.add(o);}}
const ppoFlag=(K,x,y,z,ry)=>{try{K.geo(PPO.flag,new K.T.PlaneGeometry(.3,.2),x,y,z,0,ry,0);}catch(e){}};
/* пускова: шасі 6×6, кабіна, апаратний відсік, аутригери, нерухоме кільце поворотної основи (центр (−2.45, 1.34, 0)) */
SALT_X.x_ppo_tel=K=>{
  const P=PPO.mat,D='steel_dark',V='steel_galv',GL=K.MP('glass'),BK='polymer_black';
  K.box(D,8.5,.28,.92,0,1.0,0);for(const x of [3.4,1.2,-1.0,-3.4])K.box(D,.16,.2,2.2,x,1.0,0);                        // рама, поперечки
  K.box(P,5.9,.1,2.46,-1.35,1.21,0,0,0,0,.03);                                                                          // настил
  for(const z of [-1.2,1.2]){K.box(P,5.9,.24,.06,-1.35,1.14,z);for(let i=0;i<6;i++)K.box(D,.05,.2,.03,-4.0+i*1.05,1.14,z*1.03);}   // борт-окантовка, стійки
  /* кабіна */
  K.box(P,1.75,1.5,2.42,3.2,2.06,0,0,0,0,.1);K.box(P,.62,.86,2.4,4.2,1.72,0,0,0,0,.09);
  K.box(BK,.03,.54,2.1,4.08,2.47,0,0,0,0,.01);K.box(GL,.016,.5,2.04,4.1,2.47,0);K.box(D,.03,.56,.05,4.105,2.47,0);                      // лобове: темна кабіна за склом, перемичка
  for(const z of [-.5,.5])K.tube(D,[[4.115,2.24,z-.3],[4.115,2.5,z+.1]],.008);K.box(D,.05,.05,2.2,4.09,2.77,0);                              // двірники, козирок
  for(const z of [-1.215,1.215]){const sd=z>0?1:-1;K.box(BK,.94,.5,.02,3.36,2.44,sd*1.214,0,0,0,.008);K.box(GL,.9,.46,.012,3.36,2.44,sd*1.229);K.box(D,.025,1.2,.02,2.78,2.0,z);K.box(D,.025,1.2,.02,3.86,2.0,z);K.box(D,.14,.035,.045,3.02,1.98,z+sd*.012);
    K.box(D,.9,.05,.3,3.3,1.12,z+sd*.12);K.box(D,.5,.05,.26,3.3,.78,z+sd*.12);K.tube(D,[[3.0,.78,z+sd*.12],[3.0,1.12,z+sd*.12]],.016);K.tube(D,[[3.6,.78,z+sd*.12],[3.6,1.12,z+sd*.12]],.016);   // підніжки
    K.tube(D,[[4.02,2.3,z],[4.2,2.42,z+sd*.3],[4.2,2.72,z+sd*.3]],.016);K.box(D,.035,.3,.2,4.2,2.56,z+sd*.34);                // дзеркало на кронштейні
    K.box(D,.5,.05,.56,3.15,1.42,z+sd*.3,0,0,0,.02);K.box(D,.04,.3,.5,2.9,1.28,z+sd*.3);                                    // крило переднього колеса
    K.box(D,.06,.18,.34,4.5,1.5,z*.72);K.box(K.glow(0xfff2d8,1.3),.03,.13,.26,4.535,1.5,z*.72);K.box(K.glow(0xffa030,1),.03,.07,.12,4.535,1.5,z*.94);   // фара, поворотник
    ppoFlag(K,3.3,1.72,z+sd*.012,sd>0?0:Math.PI);}
  K.box(D,.22,.3,2.5,4.52,1.14,0,0,0,0,.05);for(const z of [-.7,.7])K.tube(V,[[4.6,1.1,z],[4.74,1.1,z],[4.74,1.22,z],[4.6,1.22,z]],.02);   // бампер, буксирні вуха
  for(let k=0;k<5;k++)K.box(D,.03,.045,1.3,4.52,1.56+k*.08,0);K.box(D,.04,.46,1.42,4.5,1.72,0);                        // решітка
  K.cyl(D,.3,.3,.06,3.2,2.84,0,20);K.box(D,.5,.05,.5,3.2,2.83,0);K.cyl(V,.012,.016,1.5,2.5,3.5,.95,6);K.cyl(D,.035,.035,.1,2.5,2.8,.95,8);   // люк, антена
  for(const z of [-.6,.6])K.box(D,.2,.07,.12,3.9,2.86,z);                                                              // габарити на даху
  /* апаратний відсік за кабіною */
  K.box(P,.72,1.5,2.42,1.94,2.02,0,0,0,0,.06);for(const z of [-1.215,1.215]){K.box(D,.56,1.2,.02,1.94,2.0,z);for(let k=0;k<6;k++)K.box(D,.42,.03,.03,1.94,1.62+k*.13,z*1.012);K.box(D,.05,.1,.04,1.72,2.0,z*1.02);}
  K.cyl(D,.28,.28,.5,1.94,3.0,-.6,18,Math.PI/2);K.cyl(V,.12,.12,.56,1.94,3.0,-.6,12,Math.PI/2);for(const z of [-.87,-.33])K.box(D,.46,.5,.04,1.94,2.9,z);   // котушка кабелю
  K.cyl('paint_red',.07,.07,.4,1.72,2.98,.95,12);K.cyl(D,.03,.03,.08,1.72,3.22,.95,8);K.box(P,.5,.34,.8,1.96,2.96,.45,0,0,0,.04);    // вогнегасник, ящик ЗІП
  /* аутригери: балка вбік, шток, опорна плита на землі */
  for(const x of [.95,-4.0])for(const z of [-1,1]){K.box(D,.24,.22,.62,x,1.02,z*1.45);K.cyl(V,.07,.07,.86,x,.55,z*1.68,12);K.cyl(D,.1,.1,.24,x,1.0,z*1.68,12);K.cyl(D,.26,.26,.07,x,.09,z*1.68,16);K.box(D,.36,.03,.36,x,.04,z*1.68);}
  /* задня частина: кільце основи, ящики, драбина, ліхтарі */
  K.cyl(D,.98,1.02,.14,-2.45,1.33,0,36);K.cyl(V,.8,.8,.04,-2.45,1.41,0,32);
  for(const z of [-1.0,1.0]){K.box(P,.62,.4,.4,-3.86,1.48,z,0,0,0,.04);K.box(D,.12,.04,.03,-3.86,1.54,z+(z>0?.21:-.21));
    K.box('rubber',.03,.34,.5,-4.05,.78,z*1.0);K.box(K.glow(0xff2a1c,.5),.03,.1,.22,-4.24,1.12,z*.98);}
  K.box(D,.1,.22,2.44,-4.2,1.08,0);K.tube(V,[[-4.26,1.2,.3],[-4.26,.45,.3]],.018);K.tube(V,[[-4.26,1.2,-.3],[-4.26,.45,-.3]],.018);for(let k=0;k<3;k++)K.tube(V,[[-4.26,.5+k*.26,-.3],[-4.26,.5+k*.26,.3]],.016);
  K.box(P,.7,.5,.5,-.3,1.5,-.9,0,0,0,.04);K.box(P,.7,.5,.5,-.3,1.5,.9,0,0,0,.04);K.cyl(V,.09,.09,.5,.4,1.5,0,12,0,Math.PI/2);       // паливний бак, ресивер
  K.dec('grime_streak',1.4,1,-1.4,1.15,1.235);K.dec('grime_streak',1.4,1,-2.9,1.15,-1.235,Math.PI);K.dec('oil_stain',.8,.8,-1,1.265,.3,0,-Math.PI/2);
  K.col(-4.3,0,-1.3,4.6,2.9,1.3);
};
/* поворотна частина: плита, щоки цапф, гідроциліндр-упор, блок електроніки. Початок — центр кільця; вісь цапф — (−0.55, 0.62, 0) */
SALT_X.x_ppo_tt=K=>{
  const P=PPO.mat,D='steel_dark',V='steel_galv';
  K.cyl(P,.78,.8,.12,0,.07,0,32);K.box(P,1.9,.12,1.5,.1,.16,0,0,0,0,.04);
  for(const z of [-.84,.84]){K.box(P,.74,.74,.1,-.5,.56,z,0,0,0,.03);K.box(P,.5,.3,.1,-.02,.34,z,0,0,-.5,.03);K.cyl(D,.13,.13,.14,-.55,.62,z,18,Math.PI/2);K.cyl(V,.06,.06,.2,-.55,.62,z,12,Math.PI/2);}
  K.box(P,.5,.5,.9,-.72,.5,0,0,0,0,.04);for(let k=0;k<4;k++)K.box(D,.02,.03,.7,-.975,.34+k*.1,0);K.box(D,.3,.3,.3,.7,.36,.5,0,0,0,.03);K.cyl(V,.05,.05,.5,.72,.3,-.4,10,0,Math.PI/2);
  K.tube(D,[[-.4,.3,.3],[.1,.24,.36],[.6,.3,.42]],.022);
};
/* пакет: рама й чотири контейнери 2×2 уздовж +x; початок — вісь цапф. Кришки — окремі вузли (userData.part='cap') */
SALT_X.x_ppo_pack=K=>{
  const P=PPO.mat,D='steel_dark',V='steel_galv',L=4.5;
  K.box(D,L-.2,.12,1.5,L/2-.1,-.12,0,0,0,0,.03);for(const x of [.3,1.5,2.7,3.9])K.box(D,.1,1.56,1.56,x,.66,0);        // лежень, шпангоути
  let n=0;for(const y of [.26,1.02])for(const z of [-.38,.38]){K.box(P,L,.66,.66,L/2,y,z,0,0,0,.05);
      for(const x of [.02,L-.02])K.box(D,.06,.7,.7,x,y,z,0,0,0,.03);for(const x of [.9,2.1,3.3])K.box(D,.05,.69,.69,x,y,z,0,0,0,.03);
      K.box(D,.3,.05,.2,1.2,y+.34,z);K.box(D,.3,.05,.2,3.0,y+.34,z);                                                     // рим-петлі
      K.cyl(D,.25,.25,.05,-.03,y,z,20,0,Math.PI/2);K.box(V,.03,.1,.24,-.06,y,z);                                         // задня заглушка, роз'єм
      K.node('cap',L+.035,y,z,.3,()=>{K.box(P,.07,.62,.62,0,0,0,0,0,0,.05);K.cyl(D,.2,.2,.03,.04,0,0,18,0,Math.PI/2);});n++;}
  for(const z of [-.76,.76]){K.tube(D,[[.2,-.05,z],[2.2,-.05,z],[4.2,-.05,z]],.03);K.box(D,.5,.3,.06,.05,.2,z);}
  K.tube(D,[[.1,.64,0],[1.6,.64,0],[3.4,.64,0]],.035);K.box(D,.4,.2,.3,.3,1.48,0,0,0,0,.03);K.cyl(V,.03,.03,1.2,.9,1.4,0,8,0,Math.PI/2);
};
/* радар: двовісний причіп, апаратна, аутригери, дишло, щогла; верх щогли — (0, 4.35, 0) */
SALT_X.x_ppo_radar=K=>{
  const P=PPO.mat,D='steel_dark',V='steel_galv';
  K.box(D,4.6,.2,.9,0,.86,0);K.box(P,4.2,.1,2.2,0,1.01,0,0,0,0,.03);
  K.box(P,2.5,1.5,2.1,-.55,1.81,0,0,0,0,.08);for(const z of [-1.055,1.055]){K.box(D,.9,1.1,.02,-.9,1.8,z);K.box(D,.06,.12,.04,-.52,1.8,z*1.02);for(let k=0;k<5;k++)K.box(D,.7,.03,.03,.1,1.5+k*.12,z*1.012);K.box(D,.74,.62,.02,.1,1.74,z*1.005);}
  K.box(D,.04,1.2,.8,-1.81,1.8,0);K.box(D,.06,.1,.05,-1.83,1.8,.3);K.box(P,.9,.36,1.1,-.55,2.74,0,0,0,0,.05);for(let k=0;k<7;k++)K.box(D,.03,.3,.9,-.9+k*.12,2.75,0);   // двері, кондиціонер
  K.tube(D,[[2.1,.9,.4],[3.3,.86,0],[2.1,.9,-.4]],.045);K.cyl(V,.045,.045,.8,3.1,.48,0,10);K.cyl('tire',.14,.14,.1,3.1,.14,0,16,Math.PI/2);K.box(D,.2,.14,.2,3.36,.86,0);   // дишло, опорне колесо
  for(const x of [1.75,-1.75])for(const z of [-1,1]){K.box(D,.2,.18,.5,x,.9,z*1.3);K.cyl(V,.06,.06,.84,x,.47,z*1.5,10);K.cyl(D,.22,.22,.06,x,.07,z*1.5,14);}
  for(const z of [-1.0,1.0])K.box(D,2.0,.05,.4,-.05,.98,z,0,0,0,.02);
  K.cyl(P,.2,.24,.5,1.25,1.3,0,18);K.cyl(V,.13,.16,2.6,1.25,2.85,0,18);K.cyl(D,.19,.19,.12,1.25,4.2,0,18);K.cyl(D,.17,.17,.1,1.25,2.2,0,14);        // щогла
  for(const a of [0,2.094,4.189])K.tube(V,[[1.25+Math.cos(a)*.16,3.3,Math.sin(a)*.16],[1.25+Math.cos(a)*.8,1.12,Math.sin(a)*.8]],.018);          // розкоси
  K.cyl(D,.3,.3,.4,.3,1.3,.6,16,Math.PI/2);K.cyl(V,.12,.12,.46,.3,1.3,.6,10,Math.PI/2);K.tube('rubber',[[.3,1.1,.6],[.8,1.06,.3],[1.2,1.2,.1]],.03);   // кабельний барабан
  ppoFlag(K,-.55,2.2,1.068,0);ppoFlag(K,-.55,2.2,-1.068,Math.PI);
  K.dec('grime_streak',1.2,.9,-.9,1.5,1.07);K.col(-2.3,0,-1.15,2.3,2.9,1.15);K.col(1.0,0,-.3,1.5,4.3,.3);
};
/* антена: опорно-поворотний вузол і полотно ФАР, нахилене назад; початок — верх щогли, полотно дивиться вздовж +x */
SALT_X.x_ppo_ant=K=>{
  const P=PPO.mat,D='steel_dark',V='steel_galv';
  K.cyl(D,.24,.26,.3,0,.15,0,20);K.box(P,.5,.4,.7,-.05,.5,0,0,0,0,.05);
  const tilt=.2,face=K.box(P,.16,1.7,2.5,.3,1.5,0,0,0,tilt,.04);K.box(D,.03,1.5,2.3,.385,1.52,0,0,0,tilt);
  for(let i=0;i<6;i++)for(let j=0;j<4;j++){const yy=-.56+j*.375,zz=-.95+i*.38,ox=.405-yy*Math.sin(tilt),oy=1.52+yy*Math.cos(tilt);K.box(K.MP('polymer_tan'),.02,.3,.3,ox,oy,zz,0,0,tilt,.01);}   // випромінювачі
  for(const z of [-1.0,0,1.0])K.box(D,.1,1.6,.06,.19,1.48,z,0,0,tilt);for(const y of [-.6,.6])K.box(D,.08,.06,2.4,.2-y*Math.sin(tilt),1.48+y*Math.cos(tilt),0,0,0,tilt);   // ребра
  K.box(D,.5,.16,.16,-.02,.95,.5,0,0,.5);K.box(D,.5,.16,.16,-.02,.95,-.5,0,0,.5);K.box(K.MP('polymer_tan'),.06,.12,2.1,.1,2.46,0);K.box(D,.4,.3,.5,-.4,.62,0,0,0,0,.04);
  K.box(K.glow(0xff3020,1.4),.04,.05,.05,-.2,.76,.36);
};
/* пікап мобільної групи: подвійна кабіна, кузов, дуга, кенгурятник, каністри; центр опори зенітки — (−1.45, 1.02, 0) */
SALT_X.x_ppo_pk=K=>{
  const P=PPO.mat,D='steel_dark',V='steel_galv',GL=K.MP('glass'),BK='polymer_black';
  K.box(D,5.0,.2,.8,0,.52,0);K.box(P,5.3,.5,1.86,0,.9,0,0,0,0,.09);
  K.box(P,1.25,.36,1.8,2.0,1.26,0,0,0,-.05,.08);K.box(P,2.25,.8,1.78,.3,1.56,0,0,0,0,.14);                                  // капот, кабіна
  K.box(BK,.03,.6,1.6,1.43,1.63,0,0,0,.35,.01);K.box(GL,.016,.56,1.54,1.447,1.636,0,0,0,.35);K.box(BK,.03,.42,1.52,-.832,1.66,0,0,0,0,.01);K.box(GL,.016,.38,1.46,-.85,1.66,0);   // лобове (нахилене назад) і заднє: темна кабіна за склом
  for(const z of [-.895,.895]){const sd=z>0?1:-1;K.box(BK,.84,.38,.02,.86,1.66,sd*.893,0,0,0,.008);K.box(GL,.8,.34,.012,.86,1.66,sd*.907);K.box(BK,.8,.38,.02,-.1,1.66,sd*.893,0,0,0,.008);K.box(GL,.76,.34,.012,-.1,1.66,sd*.907);K.box(D,.03,.4,.03,.39,1.66,z);
    K.box(D,.02,.66,.02,1.36,1.3,z);K.box(D,.02,.66,.02,.39,1.3,z);K.box(D,.02,.66,.02,-.6,1.3,z);K.box(D,.12,.03,.035,.56,1.34,z+sd*.012);K.box(D,.12,.03,.035,-.42,1.34,z+sd*.012);
    K.box(D,1.8,.04,.22,.4,.56,z+sd*.1);K.box(D,.03,.12,.18,1.36,1.52,z+sd*.14);K.tube(D,[[1.34,1.42,z],[1.36,1.5,z+sd*.1]],.012);
    K.box(P,1.0,.08,.16,1.62,.92,z+sd*.06,0,0,0,.03);K.box(P,1.0,.08,.16,-1.6,.92,z+sd*.06,0,0,0,.03);
    K.box(P,2.05,.42,.06,-1.62,1.32,z*.99,0,0,0,.02);K.box(D,2.05,.04,.08,-1.62,1.54,z*.99);K.tube(D,[[-.75,1.54,z*.99],[-.75,2.0,z*.9],[-.75,2.02,0]],.022);
    K.box(D,.05,.16,.3,2.63,1.0,z*.72);K.box(K.glow(0xfff2d8,1.3),.03,.11,.24,2.655,1.0,z*.72);K.box(K.glow(0xff2a1c,.5),.03,.14,.1,-2.655,1.1,z*.9);
    K.box('rubber',.03,.26,.34,-2.1,.4,z*.9);ppoFlag(K,.56,1.1,z+sd*.012,sd>0?0:Math.PI);}
  K.box(P,.06,.42,1.8,-2.62,1.32,0,0,0,0,.02);K.box(D,.03,.04,1.2,-2.66,1.4,0);K.box(D,4.0,.04,1.7,-.6,1.08,0);                 // задній борт, підлога кузова
  K.box(D,.14,.2,1.9,2.68,.66,0,0,0,0,.04);K.box(D,.12,.18,1.86,-2.68,.66,0,0,0,0,.04);
  K.tube(V,[[2.66,.62,.7],[2.82,.7,.7],[2.82,1.22,.62],[2.7,1.26,.6]],.024);K.tube(V,[[2.66,.62,-.7],[2.82,.7,-.7],[2.82,1.22,-.62],[2.7,1.26,-.6]],.024);K.tube(V,[[2.82,.96,-.66],[2.82,.96,.66]],.022);   // кенгурятник
  for(let k=0;k<4;k++)K.box(D,.03,.04,1.0,2.64,.98+k*.07,0);
  K.tube(D,[[1.4,1.38,.93],[1.3,1.9,.92],[.4,2.02,.9]],.03);K.cyl(D,.05,.05,.12,.4,2.06,.9,10);                               // шноркель
  K.tube(V,[[-.72,2.02,-.86],[-.72,2.02,.86]],.022);for(const z of [-.5,0,.5])K.box(K.glow(0xfff2d8,1.1),.05,.1,.16,-.7,2.1,z);K.cyl(V,.01,.014,1.3,-.9,2.5,-.8,6);
  for(const z of [-.74,.74]){K.box('paint_green',.34,.46,.16,-.62,1.36,z*.94,0,0,0,.04);K.box(D,.1,.05,.06,-.62,1.62,z*.94);}        // каністри
  K.cyl(D,.3,.3,.08,-1.45,1.0,0,24);K.cyl(V,.22,.22,.04,-1.45,1.05,0,20);K.box(D,.8,.04,.8,-1.45,.95,0);                         // опорна плита зенітки
  K.dec('grime_streak',1.2,.6,.3,1.0,.94);K.dec('grime_streak',1.2,.6,-1.5,1.1,-.94,Math.PI);
  K.col(-2.7,0,-1,2.75,1.95,1);
};
/* зенітка, поворотна частина: вилка, сидіння навідника, коробки зі стрічками, маховик; початок — центр плити; вісь цапф — (0.1, 0.62, 0) */
SALT_X.x_ppo_zub=K=>{
  const D='steel_dark',V='steel_galv',Gn='paint_green';
  K.cyl(D,.2,.24,.14,0,.07,0,20);K.box(D,.5,.1,.66,.05,.18,0,0,0,0,.03);
  for(const z of [-.3,.3]){K.box(D,.26,.56,.05,.1,.46,z,0,0,0,.02);K.cyl(V,.05,.05,.07,.1,.62,z,12,Math.PI/2);K.box(Gn,.4,.24,.2,.12,.34,z*2.0,0,0,0,.03);K.box(D,.3,.03,.06,.12,.47,z*2.0);
    K.tube(V,[[.2,.5,z*1.6],[.34,.62,z*1.1]],.022);}
  K.box(D,.34,.05,.36,-.62,.4,0,0,0,0,.02);K.box(D,.05,.4,.34,-.8,.62,0,0,0,.14,.02);K.tube(D,[[-.1,.14,.14],[-.62,.2,.14],[-.62,.38,.14]],.022);K.tube(D,[[-.1,.14,-.14],[-.62,.2,-.14],[-.62,.38,-.14]],.022);   // сидіння
  K.box(D,.24,.03,.1,-.3,.1,.26);K.box(D,.24,.03,.1,-.3,.1,-.26);K.cyl(V,.1,.1,.02,-.22,.56,-.36,16,Math.PI/2);K.cyl(D,.012,.012,.1,-.22,.56,-.42,6,Math.PI/2);
  K.tube(D,[[-.1,.62,.24],[-.2,.9,.2],[-.16,1.02,.2]],.014);K.cyl(V,.07,.07,.01,-.16,1.06,.2,14,0,Math.PI/2);K.cyl(D,.075,.075,.012,-.16,1.06,.2,14,0,Math.PI/2,true);   // приціл-кільце
};
/* зенітка, хитна частина: люлька й два стволи вздовж +x; початок — вісь цапф */
SALT_X.x_ppo_zug=K=>{
  const D='steel_dark',V='steel_galv';
  K.box(D,.7,.2,.46,.1,.02,0,0,0,0,.03);K.box(D,.3,.12,.5,-.3,.0,0,0,0,0,.03);
  for(const z of [-.13,.13]){K.box(D,.62,.13,.12,.3,.04,z,0,0,0,.02);K.cyl(D,.026,.03,1.5,1.36,.04,z,12,0,Math.PI/2);K.cyl(V,.02,.02,.5,.86,.1,z,8,0,Math.PI/2);
    K.cyl(D,.05,.036,.2,2.2,.04,z,12,0,Math.PI/2);for(let k=0;k<3;k++)K.cyl(D,.04,.04,.03,.72+k*.12,.04,z,10,0,Math.PI/2);
    K.box(D,.2,.16,.06,.16,.16,z*1.9,0,0,0,.02);K.tube(V,[[.16,.1,z*1.9],[.16,-.1,z*2.4],[.1,-.3,z*2.6]],.03);}
  K.box(D,.06,.06,.3,.62,.04,0);K.box(D,.06,.06,.3,1.2,.04,0);K.cyl(V,.03,.03,.5,-.3,.1,0,8,Math.PI/2);
};
/* перехоплювач: корпус — тіло обертання вздовж +x, кермові й стабілізатори, сопло */
SALT_X.x_ppo_msl=K=>{
  const L=2.9,R=.085,W=K.MP('paint_white'),D='steel_dark',pts=[[0,-L/2],[R*.8,-L/2+.01],[R,-L/2+.12],[R,L/2-.5]];for(let i=1;i<=8;i++){const k=i/8;pts.push([R*Math.sqrt(Math.max(0,1-k*k)),L/2-.5+.5*k]);}
  const b=K.lathe(W,pts,0,0,0,18);b.rotation.z=-Math.PI/2;K.cyl(D,R*1.01,R*1.01,.1,L/2-.52,0,0,16,0,Math.PI/2);K.cyl(D,R*1.01,R*1.01,.06,-.3,0,0,16,0,Math.PI/2);K.cyl(D,R*.78,R*.6,.1,-L/2-.04,0,0,14,0,Math.PI/2);
  for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,c=Math.cos(a),s=Math.sin(a);const f=K.box(D,.34,.2,.012,-L/2+.2,c*(R+.09),s*(R+.09));f.rotation.x=a;const m=K.box(W,.5,.07,.012,.1,c*(R+.03),s*(R+.03));m.rotation.x=a;const n=K.box(D,.12,.1,.01,L/2-.72,c*(R+.045),s*(R+.045));n.rotation.x=a;}
};
function ppoBuild(G,name){const g=saltXBuild(SALT.t,name,{seed:1});g.userData.noMerge=true;return g;}
/* ── місце: рівне, сухе, вільне ── */
function ppoOk(x,z,pad){
  try{const c=landAt(SALT.ox+x,SALT.oz+z);if(c<0||c===6||c===7||c===8||c===2)return false;if(!saltDemAt(x,z)||!saltFree(x,z,pad)||saltInBld(x,z)||!warDry(x,z,pad+2))return false;
    if(Math.abs(saltH(x+pad,z)-saltH(x-pad,z))>1.1||Math.abs(saltH(x,z+pad)-saltH(x,z-pad))>1.1)return false;
    if(typeof g2RoadDist==='function'&&g2RoadDist(x,z).d<1.5)return false;
    if(SALT.taken.some(q=>Math.abs(q.x-x)<pad+2&&Math.abs(q.z-z)<pad+2))return false;return true;}catch(e){return false;}
}
function ppoRing(cx,cz,r0,r1,pad,px,pz){let best=null,bd=1e9;for(let k=0;k<40;k++){const a=Math.random()*6.283,r=r0+Math.random()*(r1-r0),x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;if(!ppoOk(x,z,pad))continue;
    const d=px==null?0:Math.hypot(x-px,z-pz);if(px==null)return [x,z];if(d<bd){bd=d;best=[x,z];}if(k>14&&best)break;}return best;}
function ppoBox(G,S,x,z,yaw,hl,hw,y,h){const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw)),ex=hl*c+hw*s,ez=hl*s+hw*c;
  try{S.boxes.push(G.physics.addBox([x-ex,y-.5,z-ez],[x+ex,y+h,z+ez],{surface:'metal',tag:'bld'}));}catch(e){}const t={x:x,z:z,r:Math.max(hl,hw)+1,ppo:1};SALT.taken.push(t);S.taken.push(t);}
/* розгортання — по кроку за кадр: місце → моделі частинами → зібрати й поставити. Моделі збираються один раз (PPO.keep) і при переїзді лише переставляються */
function ppoDeploy(G){
  if(typeof warSpot!=='function'||typeof saltXBuild!=='function'||!SALT.t)return false;const T=G.THREE,P=G.player.pos;let D=PPO.dep;const t0=performance.now();
  if(!D){const q=warSpot(P,55,125,8);if(!q||!ppoOk(q[0],q[1],7)){PPO.stat.noSpot++;return false;}
    const rq=ppoRing(q[0],q[1],15,26,4.5,null),pq=rq?ppoRing(q[0],q[1],22,42,4,P.x,P.z):null;if(!rq||!pq||Math.hypot(rq[0]-pq[0],rq[1]-pq[1])<9){PPO.stat.noSpot++;return false;}
    ppoMat(T);try{saltArmor(SALT.t,'truck');}catch(e){}PPO.dep={k:1,q:q,rq:rq,pq:pq,M:PPO.keep||{}};return null;}
  const M=D.M,k=D.k;
  /* моделі — по одній за кадр (14 кроків): разом це сотні мілісекунд, одним шматком — помітна затримка */
  const ST=[()=>{if(!M.whl)M.whl=ppoBuild(G,'x_ppo_whl');},()=>{if(!M.tel)M.tel=ppoBuild(G,'x_ppo_tel');},()=>{if(!M.telW){M.telW=1;ppoWheels(G,M.tel,[[3.15,.58,-1.07],[3.15,.58,1.07],[-1.4,.58,-1.07],[-1.4,.58,1.07],[-2.85,.58,-1.07],[-2.85,.58,1.07]],.58,.42);}},
    ()=>{if(!M.tt)M.tt=ppoBuild(G,'x_ppo_tt');},()=>{if(!M.pack)M.pack=ppoBuild(G,'x_ppo_pack');},()=>{if(!M.msl)M.msl=ppoBuild(G,'x_ppo_msl');},
    ()=>{if(!M.radar)M.radar=ppoBuild(G,'x_ppo_radar');},()=>{if(!M.radW){M.radW=1;ppoWheels(G,M.radar,[[.5,.44,-1],[.5,.44,1],[-.6,.44,-1],[-.6,.44,1]],.44,.3);}},()=>{if(!M.ant)M.ant=ppoBuild(G,'x_ppo_ant');},
    ()=>{if(!M.pk)M.pk=ppoBuild(G,'x_ppo_pk');},()=>{if(!M.pkW){M.pkW=1;ppoWheels(G,M.pk,[[1.62,.4,-.84],[1.62,.4,.84],[-1.6,.4,-.84],[-1.6,.4,.84]],.4,.28);}},
    ()=>{if(!M.zub)M.zub=ppoBuild(G,'x_ppo_zub');},()=>{if(!M.zug)M.zug=ppoBuild(G,'x_ppo_zug');},()=>{if(M.md===undefined)try{M.md=saltSoldier(G,'zsu',false);}catch(e){M.md=null;}}];
  if(k<=ST.length){ST[k-1]();D.k++;const ms=performance.now()-t0;if(ms>PPO.stat.buildMs)PPO.stat.buildMs=+ms.toFixed(1);return null;}
  PPO.dep=null;PPO.keep=M;const q=D.q,rq=D.rq,pq=D.pq;if(!ppoOk(q[0],q[1],7)||!ppoOk(rq[0],rq[1],4.5)||!ppoOk(pq[0],pq[1],4)){PPO.stat.noSpot++;return false;}      // поки збирали, місце могли зайняти
  const S={x:q[0],z:q[1],boxes:[],taken:[],t:0,st:'raise',elev:0,yawL:0,azL:0,ammo:PPO.cfg.ammo,rlT:0,job:null,scanT:1,eng:new Map()};
  /* пускова */
  const yaw=Math.random()*6.283,g=new T.Group();g.add(M.tel);
  const tt=new T.Group();tt.position.set(-2.45,1.4,0);tt.add(M.tt);g.add(tt);
  const pk=new T.Group();pk.position.set(-.55,.62,0);pk.add(M.pack);tt.add(pk);
  S.caps=[];M.pack.traverse(o=>{if(o.userData&&o.userData.part==='cap'){o.visible=true;S.caps.push(o);}});S.caps.sort((a,b)=>b.position.y-a.position.y||a.position.z-b.position.z);
  S.y=saltSit(g,q[0],q[1],yaw,3.6,1.1);g.userData.noMerge=true;G.scene.add(g);S.g=g;S.tt=tt;S.pk=pk;S.yaw=yaw;ppoBox(G,S,q[0],q[1],yaw,4.45,1.3,S.y,2.9);
  /* радар */
  const ry=Math.random()*6.283,rg=new T.Group();rg.add(M.radar);const ant=new T.Group();ant.position.set(1.25,4.3,0);ant.add(M.ant);rg.add(ant);
  const rY=saltSit(rg,rq[0],rq[1],ry,1.9,1);rg.userData.noMerge=true;G.scene.add(rg);S.rad={g:rg,ant:ant,x:rq[0],z:rq[1],y:rY};ppoBox(G,S,rq[0],rq[1],ry,2.3,1.15,rY,2.9);
  /* мобільна група */
  const py=Math.atan2(-(P.z-pq[1]),P.x-pq[0])+Math.PI*(.5+Math.random()*.4),pg=new T.Group();pg.add(M.pk);
  const zb=new T.Group();zb.position.set(-1.45,1.07,0);zb.add(M.zub);pg.add(zb);const zg=new T.Group();zg.position.set(.1,.62,0);zg.add(M.zug);zb.add(zg);
  const md=M.md;if(md)try{md.g.position.set(-.62,-.5,0);md.g.rotation.y=Math.PI/2;md.g.scale.setScalar(.96);zb.add(md.g);}catch(e){}
  const pY=saltSit(pg,pq[0],pq[1],py,1.6,.84);pg.userData.noMerge=true;G.scene.add(pg);ppoBox(G,S,pq[0],pq[1],py,2.7,1,pY,1.95);
  S.gun={g:pg,zb:zb,zg:zg,md:md,x:pq[0],z:pq[1],y:pY,yaw:py,yawL:Math.PI,azL:Math.PI,pitch:.25,el:.25,tg:null,pickT:.5,burst:0,rT:0,cd:2,rec:0,n:0,losT:0,los:true};zb.rotation.y=Math.PI;zg.rotation.z=.25;
  PPO.site=S;PPO.stat.deploy++;
  const d=Math.round(Math.hypot(q[0]-P.x,q[1]-P.z)/10)*10;
  ppoSay(PPO.wasLost?'Нова батарея ППО на позиції: пускова з радаром за '+d+' м від вас, мобільна група поруч.':PPO.stat.deploy>1?'ППО перемістилось: пускова з радаром за '+d+' м від вас, мобільна група поруч.':'ППО на позиції: пускова з радаром за '+d+' м від вас, поруч мобільна вогнева група.',4.2,true);
  PPO.wasLost=false;return true;
}
function ppoDrop(G){
  const S=PPO.site;if(!S)return;PPO.site=null;
  if(S.mats){for(const q of S.mats)try{q[0].material=q[1];}catch(e){}S.mats=null;}try{if(S.gun&&S.gun.md&&S.gun.md.g)S.gun.md.g.visible=true;}catch(e){}   // остови після удару: моделі йдуть у наступне розгортання чистими
  for(const g of [S.g,S.rad&&S.rad.g,S.gun&&S.gun.g])if(g)try{G.scene.remove(g);}catch(e){}
  for(const b of S.boxes)try{G.physics.removeBox(b);}catch(e){}
  if(S.taken.length)SALT.taken=SALT.taken.filter(t=>S.taken.indexOf(t)<0);
}
/* батарею накрило вибухом (ядерний удар гравця поруч): розрахунок загинув, обгорілі остови стоять PPO.cfg.lost секунд, далі приходить нова батарея.
   charFn(група) — чим закоптити (дає модуль nuke); матеріали запам'ятовуються, бо моделі спільні для всіх розгортань */
function ppoLost(G,charFn){
  const S=PPO.site;if(!S||S.dead)return false;S.dead=true;S.deadT=0;S.job=null;S.mats=[];
  for(const g of [S.g,S.rad&&S.rad.g,S.gun&&S.gun.g])if(g)try{g.traverse(o=>{if(o.isMesh)S.mats.push([o,o.material]);});if(charFn)charFn(g);}catch(e){}
  try{if(S.gun&&S.gun.md&&S.gun.md.g)S.gun.md.g.visible=false;}catch(e){}
  PPO.stat.lost++;PPO.wasLost=true;return true;
}
/* ── ціль: що за ракета, скільки їй лишилось летіти ── */
const PPO_NM={cruise:['крилатій','крилату'],ball:['балістичній','балістичну'],hyper:['гіперзвуковій','гіперзвукову']};
function ppoMuzzle(G,S,k,out){const c=S.caps[k]||S.caps[0];S.g.updateMatrixWorld(true);return c.getWorldPosition(out);}
function ppoAxis(G,S,out){S.pk.updateMatrixWorld(true);const e=S.pk.matrixWorld.elements;return out.set(e[0],e[1],e[2]).normalize();}
function ppoThreats(G,S){
  const C=PPO.cfg,out=[];if(typeof WAR==='undefined'||!WAR.msl)return out;
  for(const m of WAR.msl){if(m.dead||m.own||!(m.D>0)||m.t<.7)continue;const d=Math.hypot(m.pos.x-S.x,m.pos.y-S.y,m.pos.z-S.z);if(d>C.rMax)continue;
    const e=S.eng.get(m);if(e&&(e.n>=2||e.fly))continue;const tti=m.D-m.t;
    let cl=0;if(m.spd>0&&d>1)cl=Math.max(0,-((m.pos.x-S.x)*m.dir.x+(m.pos.y-S.y)*m.dir.y+(m.pos.z-S.z)*m.dir.z)/d*m.spd);const tI=.9+d/(360+cl);      // ціль, що йде назустріч, перехоплювач зустріне раніше
    if(tI>tti-.4){if(!e&&!m.ppoLate&&tti<3){m.ppoLate=1;PPO.stat.late++;}continue;}out.push({m:m,d:d,tti:tti});}
  out.sort((a,b)=>a.tti-b.tti);return out;
}
function ppoLaunch(G,S,m){
  const T=G.THREE,C=PPO.cfg,k=C.ammo-S.ammo,mz=new T.Vector3(),ax=new T.Vector3();ppoMuzzle(G,S,k,mz);ppoAxis(G,S,ax);
  const cap=S.caps[k];if(cap)cap.visible=false;S.ammo--;
  const e=S.eng.get(m)||{n:0,fly:false};e.n++;e.fly=true;S.eng.set(m,e);
  const pk=(C.pk[m.kind]==null?.5:C.pk[m.kind])*(e.n>1?C.pk2:1),hit=Math.random()<pk;
  const g=new T.Group();g.add(PPO.keep&&PPO.keep.msl?PPO.keep.msl.clone(true):ppoBuild(G,'x_ppo_msl'));const fl=new T.Sprite(new T.SpriteMaterial({map:ppoGlow(T),color:0xffffff,transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));fl.scale.setScalar(2.2);fl.position.set(-1.7,0,0);g.add(fl);
  g.position.copy(mz);g.userData.noMerge=true;G.scene.add(g);
  const a=Math.random()*6.283;
  PPO.msl.push({g:g,fl:fl,pos:g.position,vel:ax.clone().multiplyScalar(38),t:0,tg:m,hit:hit,sm:0,site:S,e:e,off:new T.Vector3(Math.cos(a)*(16+Math.random()*16),6+Math.random()*14,Math.sin(a)*(16+Math.random()*16)),pass:0,kind:m.kind});
  PPO.stat.launch++;
  /* позиція: спалах, дим, кришка контейнера відлітає */
  try{G.fx.explosion(mz.clone(),1.5);G.render.lightPool.flash(mz.clone(),0xffc070,90,50,.18);}catch(_){}
  try{const back=mz.clone().addScaledVector(ax,-5.2);back.y=Math.max(back.y-1.6,saltH(back.x,back.z)+.4);for(let i=0;i<3;i++)G.fx.smoke(new T.Vector3(back.x+(Math.random()-.5)*3,back.y+Math.random()*.8,back.z+(Math.random()-.5)*3),{size:3.6+Math.random()*2,life:5+Math.random()*2,rise:1.1,count:3,color:0xdcd6ca,alpha:.6});
    if(G.fx.dust)G.fx.dust(new T.Vector3(S.x,S.y+.2,S.z),{size:4,count:6});}catch(_){}
  try{if(cap){const cm=new T.Mesh(PPO.geo.cap||(PPO.geo.cap=new T.BoxGeometry(.07,.6,.6)),PPO.mat);cm.position.copy(mz);cm.userData.noMerge=true;G.scene.add(cm);PPO.deb.push({m:cm,v:ax.clone().multiplyScalar(17).add(new T.Vector3((Math.random()-.5)*5,3,(Math.random()-.5)*5)),w:new T.Vector3(Math.random()*9,Math.random()*9,Math.random()*9),t:0,life:6,sm:99,fire:false});}}catch(_){}
  try{warFar('explosion','launch',mz.clone(),1.6,.9);}catch(_){}
  ppoSay('ППО: пуск по '+(PPO_NM[m.kind]||PPO_NM.cruise)[0]+(e.n>1?' — другий!':'!'),2.6,true);
}
/* ── перехоплювачі: розгін зі ствола, далі наведення з упередженням; крок дрібниться (швидкості великі) ── */
function ppoMslStep(G,dt){
  const T=G.THREE,L=PPO.msl;if(!L.length)return;const tp=PPO._tp||(PPO._tp=new T.Vector3()),a=PPO._a||(PPO._a=new T.Vector3()),u=PPO._u||(PPO._u=new T.Vector3()),X=PPO._x||(PPO._x=new T.Vector3(1,0,0)),cam=G.camera.position;
  for(let i=L.length-1;i>=0;i--){const im=L[i],p=im.pos,m=im.tg,n=Math.max(1,Math.ceil(dt/.02)),h=dt/n;let done=0;
    for(let s=0;s<n&&!done;s++){im.t+=h;const live=m&&!m.dead,sp0=im.vel.length()||1;u.copy(im.vel).multiplyScalar(1/sp0);
      let sp=Math.min(560,sp0+(im.t<3.2?330:-30)*h);if(sp<90)sp=90;
      if(live){const tvx=m.dir.x*(m.spd||0),tvy=m.dir.y*(m.spd||0),tvz=m.dir.z*(m.spd||0);tp.set(m.pos.x+tvx*(s+1)*h,m.pos.y+tvy*(s+1)*h,m.pos.z+tvz*(s+1)*h);
        const dist=tp.distanceTo(p),tgo=Math.min(6,dist/Math.max(200,sp+(m.spd||0)*.5));
        a.set(tp.x+tvx*tgo,tp.y+tvy*tgo,tp.z+tvz*tgo);if(!im.hit&&dist<320)a.addScaledVector(im.off,Math.min(1,(320-dist)/200));
        a.sub(p);const al=a.length()||1;a.multiplyScalar(1/al);
        if(im.t>.45){const ang=Math.acos(Math.max(-1,Math.min(1,u.dot(a)))),lim=(im.hit?3.2:2.2)*h;if(ang>1e-4)u.lerp(a,Math.min(1,lim/ang)).normalize();}
        if(im.hit&&dist<12+sp*h*1.2+(m.spd||0)*h){p.copy(tp);ppoKill(G,im);done=1;break;}
        if(!im.hit&&!im.pass&&(tp.x-p.x)*u.x+(tp.y-p.y)*u.y+(tp.z-p.z)*u.z<0&&dist<140)im.pass=im.t;}
      else if(!im.lostT)im.lostT=im.t;
      im.vel.copy(u).multiplyScalar(sp);p.addScaledVector(im.vel,h);
      if(im.t>13||(im.pass&&im.t-im.pass>.55)||(im.lostT&&im.t-im.lostT>.5)||p.y<saltH(p.x,p.z)+1.5){ppoPop(G,im);done=1;}}
    if(done){L.splice(i,1);continue;}
    im.g.quaternion.setFromUnitVectors(X,u.copy(im.vel).normalize());const burn=im.t<3.2;im.fl.visible=burn;if(burn){const q=1.7+Math.random()*1.1;im.fl.scale.set(q,q,1);}
    im.sm-=dt;if(im.sm<=0&&p.distanceTo(cam)<2400){im.sm=burn?.028:.07;try{G.fx.smoke(p.clone().addScaledVector(u,-1.9),{size:burn?1.5+Math.random()*.7:1,life:burn?4.2:2.4,rise:.2,count:1,color:0xe6e1d6,alpha:burn?.55:.3});}catch(_){}}
  }
}
function ppoEnd(G,im){try{G.scene.remove(im.g);im.fl.material.dispose();}catch(e){}if(im.e)im.e.fly=false;}
function ppoPop(G,im){ppoEnd(G,im);const p=im.pos.clone();try{G.fx.explosion(p,1.5);warFar('explosion',null,p,.7,1.3);}catch(e){}
  if(im.tg&&!im.tg.dead&&!im.hit){PPO.stat.miss++;const tti=im.tg.D-im.tg.t;ppoSay(tti>3.2&&im.site===PPO.site&&im.site.ammo>0&&im.e.n<2?'ППО: промах — повторюю пуск!':'ППО: промах — ракета пройшла, в укриття!',2.8,true);}}
function ppoKill(G,im){
  const m=im.tg,T=G.THREE,at=m.pos.clone(),dir=m.dir.clone(),spd=m.spd||80;ppoEnd(G,im);PPO.stat.hit++;
  try{G.fx.sparks(at,dir.clone().negate(),14);}catch(e){}
  try{warMslBoom(m,true);}catch(e){m.hp=0;}
  ppoDebris(G,at,dir,spd);
  ppoSay('ППО: '+(PPO_NM[im.kind]||PPO_NM.cruise)[1]+' ракету збито.',3,true);try{sfx('taskOk',null,.4,1.15);}catch(e){}
}
/* палаючі уламки збитої ракети: летять за інерцією, падають із димом, гаснуть на землі */
function ppoDebris(G,at,dir,spd){
  const T=G.THREE,MS=SALT.res.misc||{},mat=MS.burn||PPO.mat,geo=PPO.geo.deb||(PPO.geo.deb=new T.BoxGeometry(1,1,1)),n=SALT.lite?4:8;
  for(let k=0;k<n;k++){if(PPO.deb.length>26)break;const sc=.25+Math.random()*.6,q=new T.Mesh(geo,mat);q.scale.set(sc*(1+Math.random()*1.5),sc*.5,sc*.7);q.position.copy(at);q.userData.noMerge=true;G.scene.add(q);
    const v=dir.clone().multiplyScalar(spd*(.25+Math.random()*.4));v.x+=(Math.random()-.5)*34;v.y+=(Math.random()-.3)*26;v.z+=(Math.random()-.5)*34;
    PPO.deb.push({m:q,v:v,w:new T.Vector3(Math.random()*7,Math.random()*7,Math.random()*7),t:0,life:14,sm:Math.random()*.1,fire:k<5});}
}
function ppoDebStep(G,dt){
  const L=PPO.deb;for(let i=L.length-1;i>=0;i--){const d=L[i],p=d.m.position;d.t+=dt;d.v.y-=9.8*dt;d.v.multiplyScalar(1-dt*.12);p.addScaledVector(d.v,dt);d.m.rotation.x+=d.w.x*dt;d.m.rotation.y+=d.w.y*dt;d.m.rotation.z+=d.w.z*dt;
    if(d.fire&&(d.sm-=dt)<=0){d.sm=.09;try{G.fx.smoke(p.clone(),{size:.9+Math.random()*.6,life:2.6,rise:.3,count:1,color:0x2a2622,alpha:.5});}catch(e){}}
    const gy=saltH(p.x,p.z);if(p.y<=gy+.15||d.t>d.life){if(p.y<=gy+.15&&d.fire)try{G.fx.smoke(new G.THREE.Vector3(p.x,gy+.3,p.z),{size:1.6,life:3,rise:.8,count:2,color:0x3a3632,alpha:.5});}catch(e){}G.scene.remove(d.m);L.splice(i,1);}}
}
/* ── пускова: підйом пакета, поворот, пуск, перезаряджання ── */
function ppoSiteStep(G,S,dt){
  const C=PPO.cfg,T=G.THREE;S.t+=dt;S.rad.ant.rotation.y+=dt*2.1;
  const wantE=S.st==='reload'||S.st==='lower'?0:C.elev;S.elev+=Math.max(-.32*dt,Math.min(.4*dt,wantE-S.elev));S.pk.rotation.z=S.elev;
  let dy=((S.azL-S.yawL+Math.PI*3)%(Math.PI*2))-Math.PI;S.yawL+=Math.max(-1.1*dt,Math.min(1.1*dt,dy));S.tt.rotation.y=S.yawL;
  if(S.st==='raise'){if(S.elev>=C.elev-.01)S.st='ready';}
  else if(S.st==='lower'){if(S.elev<=.01){S.st='reload';S.rlT=C.reload;}}
  else if(S.st==='reload'){S.rlT-=dt;if(S.rlT<=0){S.ammo=C.ammo;for(const c of S.caps)c.visible=true;S.st='raise';S.azL=0;PPO.stat.reload++;ppoSay('ППО: пускова заряджена, знову на чергуванні.',3);}}
  if(S.st!=='ready')return;
  if(S.job){const m=S.job.m;S.job.t+=dt;if(m.dead){S.job=null;return;}
    const dx=m.pos.x-S.x,dz=m.pos.z-S.z;S.azL=Math.atan2(-dz,dx)-S.yaw;dy=((S.azL-S.yawL+Math.PI*3)%(Math.PI*2))-Math.PI;
    if(Math.abs(dy)<.12||S.job.t>2.4){ppoLaunch(G,S,m);S.job=null;S.cool=1.1;
      if(S.ammo<=0){S.st='lower';S.azL=0;ppoSay('ППО: пакет порожній — перезаряджання, '+Math.round(C.reload)+' с без прикриття.',3.4,true);}}
    return;}
  if((S.cool=(S.cool||0)-dt)>0)return;
  if((S.scanT-=dt)>0)return;S.scanT=.35;
  if(S.eng.size>12)for(const k of S.eng.keys())if(k.dead)S.eng.delete(k);
  const L=ppoThreats(G,S);if(L.length)S.job={m:L[0].m,t:0};
}
/* ── мобільна група: вибір цілі, наведення з упередженням, черги ── */
function ppoGunPick(G,U){
  const C=PPO.cfg,T=G.THREE;let best=null,bd=1e9;const chk=(kind,ref,p,vx,vy,vz,R)=>{const dx=p.x-U.x,dy=p.y-(U.y+2.2),dz=p.z-U.z,d=Math.hypot(dx,dy,dz);if(d>R||d<25||dy/d<.035)return;if(d<bd){bd=d;best={kind:kind,ref:ref,p:p,vx:vx,vy:vy,vz:vz};}};
  try{if(typeof SH!=='undefined'&&SALT_FEAT.shahed!==false)for(const s of SH.list)if(!s.dead&&s.mode!=='fall')chk('sh',s,s.pos,s.dir.x*s.spd,s.dir.y*s.spd,s.dir.z*s.spd,C.gunR);}catch(e){}
  try{if(typeof WAR!=='undefined')for(const m of WAR.msl)if(!m.dead&&!m.own&&m.kind==='cruise')chk('msl',m,m.pos,m.dir.x*(m.spd||0),m.dir.y*(m.spd||0),m.dir.z*(m.spd||0),C.gunMsl);}catch(e){}
  try{if(typeof HELE!=='undefined'&&SALT_FEAT.hele!==false)for(const h of HELE.list)if(!h.dead&&!h.gone&&h.st!=='down')chk('heli',h,h.pos,h.vel.x,h.vel.y,h.vel.z,C.gunHeli);}catch(e){}
  try{if(typeof AFLT!=='undefined'&&SALT_FEAT.aflt!==false)for(const h of AFLT.list)if(h.side==='enemy'&&!h.dead&&!h.gone&&h.st!=='down'&&!h.land)chk('heli',h,h.pos,h.vel.x,h.vel.y,h.vel.z,C.gunHeli);}catch(e){}   // 1149: МіГ-29, Су-25, Мі-24 з моделей користувача
  return best;
}
function ppoGunAlive(t){if(!t)return false;const r=t.ref;return t.kind==='sh'?!r.dead&&r.mode!=='fall':t.kind==='msl'?!r.dead:!r.dead&&!r.gone&&r.st!=='down';}
function ppoGunHit(G,U,t,d){
  const r=t.ref,at=t.p.clone();PPO.stat.gunHit++;try{G.fx.sparks(at,new G.THREE.Vector3(0,-1,0),10);}catch(e){}
  if(t.kind==='sh'){r.hp-=24+Math.random()*10;if(r.hp<=0){r.hp=1;PPO.stat.shDown++;try{SH.stat.ppo=(SH.stat.ppo||0)+1;}catch(e){}
      if(Math.random()<.5)try{shBoom(r,r.pos,true);}catch(e){}else{r.mode='fall';r.vel=r.dir.clone().multiplyScalar(r.spd*.8);r.spin=(Math.random()-.5)*5;r.boomG=Math.random()<.6;try{G.fx.explosion(r.pos.clone(),1.6);}catch(e){}}
      if(X43.t-PPO.gkT>6){PPO.gkT=X43.t;try{warRadio('Мобільна група: шахед збито.',2.6);}catch(e){}}U.tg=null;}}
  else if(t.kind==='msl'){r.hp-=13;if(r.hp<=0)PPO.stat.mslDown++;}
  else if(t.kind==='heli'){PPO.stat.heliHit++;try{x42Hit(r,24,at);}catch(e){}}
}
function ppoGunStep(G,S,dt){
  const U=S.gun,T=G.THREE;if(!U)return;if(U.md)try{saltPose(U.md,0,dt,true,0,{aimP:0});}catch(e){U.md=null;}
  if((U.pickT-=dt)<=0){U.pickT=.5;if(!ppoGunAlive(U.tg)||U.burst<=0){const n=ppoGunPick(G,U);if(!U.tg||!ppoGunAlive(U.tg)||!n)U.tg=n;else if(n&&n.ref!==U.tg.ref&&Math.random()<.3)U.tg=n;}}
  const t=ppoGunAlive(U.tg)?U.tg:null;let ok=false,dist=0;const ap=PPO._ap||(PPO._ap=new T.Vector3()),mz=PPO._mz||(PPO._mz=new T.Vector3());
  if(t){const p=t.ref.pos,dx0=p.x-U.x,dy0=p.y-(U.y+2.2),dz0=p.z-U.z;dist=Math.hypot(dx0,dy0,dz0);const tf=dist/930;ap.set(p.x+t.vx*tf,p.y+t.vy*tf,p.z+t.vz*tf);
    const dx=ap.x-U.x,dy=ap.y-(U.y+2.2),dz=ap.z-U.z,dh=Math.hypot(dx,dz);U.azL=Math.atan2(-dz,dx)-U.yaw;U.el=Math.max(-.05,Math.min(1.35,Math.atan2(dy,dh)));}
  else U.el=.3;
  let dy=((U.azL-U.yawL+Math.PI*3)%(Math.PI*2))-Math.PI;U.yawL+=Math.max(-1.7*dt,Math.min(1.7*dt,dy));const de=U.el-U.pitch;U.pitch+=Math.max(-1.2*dt,Math.min(1.2*dt,de));
  U.rec=Math.max(0,U.rec-dt*9);U.zb.rotation.y=U.yawL;U.zg.rotation.z=U.pitch;U.zg.position.x=.1-U.rec*.05;
  if(t&&Math.abs(dy)<.1&&Math.abs(de)<.1)ok=true;
  U.cd-=dt;
  if(U.burst>0){U.rT-=dt;if(!t){U.burst=0;return;}
    if(U.rT<=0){U.rT=.075;U.burst--;U.n++;U.rec=1;PPO.stat.rounds++;U.g.updateMatrixWorld(true);mz.set(2.3,.04,U.n%2?.13:-.13);U.zg.localToWorld(mz);
      const d=new T.Vector3(ap.x-mz.x+(Math.random()-.5)*dist*.03,ap.y-mz.y+(Math.random()-.5)*dist*.03,ap.z-mz.z+(Math.random()-.5)*dist*.03).normalize();
      try{G.fx.muzzleFlash(mz,d,{scale:1.5});G.fx.tracer(mz,mz.clone().addScaledVector(d,Math.min(1300,dist*1.12)),{color:0xffd27a,speed:820,width:.06});}catch(e){}
      if(U.n%3===0)try{warFar(null,'mg',mz.clone(),1.5,.66);}catch(e){}
      if(U.burst===0){U.cd=1.1+Math.random()*1.1;const kj=t.kind==='sh'&&t.ref.jet?.5:t.kind==='msl'?.4:1,p=Math.max(.05,Math.min(.5,.5-dist/2000))*kj*(PPO.cfg.gunK||1);if(Math.random()<p)ppoGunHit(G,U,t,dist);}}
    return;}
  if(t&&ok&&U.cd<=0){if((U.losT-=dt)<=0){U.losT=.4;U.g.updateMatrixWorld(true);mz.set(2.3,.04,0);U.zg.localToWorld(mz);try{U.los=G.physics.lineOfSight(mz,ap);}catch(e){U.los=true;}}
    if(U.los){U.burst=10+((Math.random()*6)|0);U.rT=0;PPO.stat.burst++;
      if(X43.t-PPO.gsayT>26){PPO.gsayT=X43.t;try{warRadio(t.kind==='sh'?'Мобільна група: працюю по шахеду.':t.kind==='msl'?'Мобільна група: вогонь по крилатій ракеті!':'Мобільна група: вогонь по ворожому гелікоптеру!',2.6);}catch(e){}}}
    else U.cd=.5;}
}
/* для перевірок на стенді: ракета ворога в бік гравця */
function ppoTest(kind,dist){const G=SALT.G,T=G.THREE,P=G.player.pos,a=Math.random()*6.283,d=dist||900,from=new T.Vector3(P.x+Math.cos(a)*d,saltH(P.x,P.z)+(kind==='hyper'?900:kind==='ball'?40:60),P.z+Math.sin(a)*d),to=new T.Vector3(P.x+Math.cos(a+2)*110,saltH(P.x,P.z),P.z+Math.sin(a+2)*110);return warMslMake(kind||'cruise',from,to);}
function ppoInit(G){ppoMat(G.THREE);}
function ppoStep(G,dt){
  if(typeof WAR==='undefined'||SALT_FEAT.war===false)return;const P=G.player.pos;
  ppoMslStep(G,dt);ppoDebStep(G,dt);
  let S=PPO.site;
  if(!S){if(PPO.dep){if(ppoDeploy(G)===false)PPO.depT=6;}else if((PPO.depT-=dt)<=0){PPO.depT=6;if(typeof LIFE!=='undefined'&&LIFE.t>6)ppoDeploy(G);}return;}
  if(S.dead){if((S.deadT+=dt)>PPO.cfg.lost){ppoDrop(G);PPO.depT=6;PPO.farT=0;}return;}
  const d=Math.hypot(S.x-P.x,S.z-P.z);if(d>PPO.cfg.far){PPO.farT+=dt;if(PPO.farT>6&&!S.job&&!PPO.msl.length){ppoDrop(G);PPO.depT=18;PPO.farT=0;PPO.stat.move++;return;}}else PPO.farT=0;
  ppoSiteStep(G,S,dt);ppoGunStep(G,S,dt);
}
x43Mod('ppo',ppoInit,ppoStep);
