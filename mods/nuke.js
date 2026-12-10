/* ===== 1148: ядерний удар у команді M — гриб, ударна хвиля, випалена пустка (прапорець SALT_FEAT.nuke) =====
   Запит: «гравці дуже хочуть додати ядерний вибух до команди M (ракети). Відтворити ядерний гриб і створити навколо згорілу пустош
   (пустелю з обгорілими деревами і руїнами)».
   · Мапа удару (M): четвертий тип засобу — «ЯБЧ · Ядерна». Одна ракета (залп не складається), летить балістичною дугою з обраної пускової,
     перезаряджання 3 хв. На мапі видно три кола: вогняна куля (110 м), суцільне руйнування (380 м), опіки (650 м); якщо ти в зоні — про це сказано.
   · Вибух: сліпучий спалах (сила — за відстанню й тим, чи видно місце вибуху), вогняна куля, що росте й піднімається, кільце ударної хвилі по землі
     (340 м/с — до тебе доходить із запізненням, разом із гуркотом і поштовхом камери), гриб: ніжка, шапка з рухом «вивертання» (спершу розпечена,
     жовто-руда, далі бура й сіра), біле кільце конденсату під шапкою, пилова хвиля при землі; шапка росте до ~600 м і за дві з половиною хвилини
     розвіюється. Уночі гриб темніший. Туман сцени на гриб не діє (інакше здалека він білий), серпанок за відстанню — свій.
   · Ураження йде разом із хвилею: піхота (обидві сторони), техніка, авто, катери, реквізит, гелікоптери, шахеди й ракети в повітрі; гравець у колі
     руйнування гине, далі — опіки за відстанню (у режимі безсмертя — ні); FPV чи крило гравця в колі руйнування — втрачено.
     Своя батарея ППО (модуль ppo) у колі руйнування — теж: обгорілі остови, нова батарея приходить за 2,5 хв.
   · Пустка тримається до кінця бою і збирається разом із ділянкою (тож і ті місця, яких у мить удару ще не було на сцені, стають пусткою):
       земля — чорна скоринка в центрі, далі вугілля з плямами попелу й сажі, на краю — бурий випал; трава зникає, поля теж;
       дерева: у вогняній кулі їх немає, далі — голі обвуглені стовбури, пеньки, зламані стовбури; на краю — буре обпалене листя;
       будинки з мапи — обгорілий низ без даху; моделі споруд (хати, цехи, крамниці, табори) зрізаються рваним краєм до руїни: дах і верх стін зникають,
       лишається закопчений остов (ближче до центру — нижчий), колайдери вкорочуються так само; скло й світло у вікнах зникають;
       дрібний реквізит здебільшого згорає, решта — обвуглена; стовпи нахилені від вибуху; руйнівний реквізит у колі зникає, техніка й авто — вигорілі остови;
       гарнізони на позиціях у колі руйнування не з'являються; біля руїн завали, подекуди ще горить (дим видно здалека); у центрі — велика вирва;
       усередині пустки в повітрі кружляє попіл. Перші 4 хв у центрі (230 м) — радіація: пішого гравця вона «їсть».
   · Кіптява: обвуглене — це двійники наявних матеріалів, темніші (множник кольору) і з доданим у шейдер знебарвленням та стисненням світлого
     (саме множення лишало червону стіну червоною, а білу — блідою); cfg.soot=false — лише множення.
   · Час: зріз великої моделі до руїни коштує мілісекунди, тож на одну ділянку на зрізи є ліміт (cfg.cutMs); що не вмістилось — стоїть обгорілою
     коробкою на повну висоту.
   Лише додає: четверта кнопка в наявній мапі удару; обгортки strikeInit/strikePaint/strikeEta/strikeConfirm, warMslMake, warMslBoom, saltSurf,
   saltChunkBuildings, saltDecor (обробка зібраного, до зливання), tree2Chunk, farForestMesh; свій будівник ділянки (g2). Вимкнути: ?off=nuke. */
const NUKE={act:[],zones:[],seq:0,tex:null,glow:null,el:null,wrapped:false,radT:0,radM:0,swT:0,dm:null,ash:null,
  cfg:{Rf:110,Rk:380,Rb:650,Rw:560,cd:180,life:150,fade0:95,radR:230,radT:240,rad:3,c:340,treeCap:10,bushCap:6,soot:true,cutMs:45},
  stat:{go:0,bots:0,dest:0,air:0,trees:0,vap:0,bld:0,chunks:0,regen:0,veg:0,far:0,player:0,rad:0,cut:0,prop:0,char:0,box:0,quiet:0,inst:0,garr:0,decN:0,decMs:0,decPk:0,shell:0,bldCh:0,late:0}};
function nukeOn(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.nuke!==false;}
function nukeHash(x,z,s){const n=Math.sin(x*12.9898+z*78.233+(s||0)*37.719)*43758.5453;return n-Math.floor(n);}
function nukeN(x,z,s){const xi=Math.floor(x),zi=Math.floor(z),xf=x-xi,zf=z-zi,u=xf*xf*(3-2*xf),v=zf*zf*(3-2*zf);
  return nukeHash(xi,zi,s)*(1-u)*(1-v)+nukeHash(xi+1,zi,s)*u*(1-v)+nukeHash(xi,zi+1,s)*(1-u)*v+nukeHash(xi+1,zi+1,s)*u*v;}
/* вага пустки в точці (0..1) і відстань до найближчого епіцентру */
function nukeAt(x,z){let w=0,bd=1e9;const C=NUKE.cfg;for(const Z of NUKE.zones){const d=Math.hypot(x-Z.x,z-Z.z);if(d<bd)bd=d;if(d<C.Rw){const k=d<C.Rw*.8?1:1-(d-C.Rw*.8)/(C.Rw*.2);if(k>w)w=k;}}return w>0?[w*w*(3-2*w),bd]:null;}
function nukeD(x,z){let bd=1e9;for(const Z of NUKE.zones){const d=Math.hypot(x-Z.x,z-Z.z);if(d<bd)bd=d;}return bd;}
function nukeChunkNear(ch){const CH=SALT.CH;return nukeD((ch.ix+.5)*CH,(ch.iz+.5)*CH)<NUKE.cfg.Rw+CH*.75;}
/* колір землі: чорна скоринка в центрі → вугілля з плямами попелу й сажі → бурий випал на краю */
function nukeTint(c,x,z){const q=nukeAt(x,z);if(!q)return;const C=NUKE.cfg,d=q[1],n1=nukeN(x*.043,z*.043,5),n2=nukeN(x*.19,z*.19,9),sp=nukeHash(Math.round(x*2),Math.round(z*2),3);let r,g,b;
  if(d<C.Rf*1.3){const k=d/(C.Rf*1.3);r=.026+.032*k;g=.023+.027*k;b=.022+.02*k;}else if(d<C.Rk){r=.058;g=.05;b=.042;}else{const k=Math.min(1,(d-C.Rk)/(C.Rw-C.Rk));r=.058+.075*k;g=.05+.045*k;b=.042+.008*k;}
  const ash=Math.max(0,n1-.6)*2.5*(d>C.Rf?1:.3),soot=Math.max(0,.4-n1)*2.2,br=Math.max(0,n2-.62)*2.4;
  r+=ash*.1+br*.045-soot*.02;g+=ash*.095+br*.02-soot*.018;b+=ash*.086-soot*.015;const v=.8+.4*sp;r=Math.max(.012,r*v);g=Math.max(.011,g*v);b=Math.max(.01,b*v);
  const w=q[0];c[0]+=(r-c[0])*w;c[1]+=(g-c[1])*w;c[2]+=(b-c[2])*w;c[3]*=1-.92*w;}   // c[3] — «твердість»: шейдер землі на твердому малює світлий бетон, а не колір вершини, тож у пустці все — ґрунт
function nukeTex(T){
  if(NUKE.tex)return;const mk=(fn)=>{const c=document.createElement('canvas');c.width=c.height=128;fn(c.getContext('2d'));const t=new T.CanvasTexture(c);try{t.colorSpace=T.SRGBColorSpace;}catch(e){}return t;};
  NUKE.tex=mk(x=>{for(let i=0;i<24;i++){const a=i*2.4,r=i?16+((i*37)%25):0,px=64+Math.cos(a)*r,py=64+Math.sin(a)*r*.92,rr=19+((i*13)%15),g=x.createRadialGradient(px-rr*.22,py-rr*.32,1,px,py,rr);
      g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.5,'rgba(214,214,214,.8)');g.addColorStop(.82,'rgba(150,150,150,.4)');g.addColorStop(1,'rgba(120,120,120,0)');x.fillStyle=g;x.beginPath();x.arc(px,py,rr,0,6.283);x.fill();}});
  NUKE.glow=mk(x=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,238,200,.85)');g.addColorStop(.6,'rgba(255,170,80,.28)');g.addColorStop(1,'rgba(255,120,40,0)');x.fillStyle=g;x.fillRect(0,0,128,128);});
}
/* ── мапа удару: четвертий тип ── */
function nukeUi(){
  const el=document.getElementById('salt-strike');if(!el||!nukeOn())return;const box=el.querySelector('.sk-types');if(!box||box.querySelector('[data-t="nuke"]'))return;
  const b=document.createElement('button');b.setAttribute('role','radio');b.dataset.t='nuke';b.className='sk-nuke';b.innerHTML='<b>'+PSTRIKE.NM.nuke+'</b><span>'+PSTRIKE.FULL.nuke+'</span><em></em>';box.appendChild(b);
}
function nukePaint(){
  const el=document.getElementById('salt-strike');if(!el)return;
  el.querySelectorAll('.sk-types button em').forEach(e=>{const t=e.textContent,m=/^(.*?)(\d+):60$/.exec(t);if(m)e.textContent=m[1]+(+m[2]+1)+':00';});   // «2:60» → «3:00»
  if(PSTRIKE.type!=='nuke'||!PSTRIKE.pt||!PSTRIKE.c)return;const cv=el.querySelector('#sk-cv'),x=cv.getContext('2d'),S=cv.width,c=PSTRIKE.c,R=PSTRIKE.R,k=S/(2*R),C=NUKE.cfg,pt=PSTRIKE.pt,px=(pt.x-c.x+R)*k,pz=(pt.z-c.z+R)*k;
  x.save();x.lineWidth=1.5;for(const q of [[C.Rb,'rgba(255,179,71,.5)',[5,5]],[C.Rk,'rgba(210,98,42,.9)',[]],[C.Rf,'#ffb347',[]]]){x.strokeStyle=q[1];x.setLineDash(q[2]);x.beginPath();x.arc(px,pz,q[0]*k,0,6.283);x.stroke();}
  x.fillStyle='rgba(210,98,42,.16)';x.beginPath();x.arc(px,pz,C.Rk*k,0,6.283);x.fill();x.restore();
  const P=SALT.G.player.pos,d=Math.hypot(pt.x-P.x,pt.z-P.z),inf=el.querySelector('.sk-info'),sn=el.querySelector('.sk-n');if(sn)sn.textContent='1';   // залп із ЯБЧ не складається
  if(inf)inf.textContent=inf.textContent.replace(/^\d+ × /,'1 × ').replace(/ · ВОГОНЬ НА СЕБЕ.*$/,'')+(innerHeight<520?' · кола '+C.Rf+'/'+C.Rk+'/'+C.Rb+' м'+(d<C.Rk?' · ТИ В КОЛІ РУЙНУВАННЯ':d<C.Rb?' · ТИ В ЗОНІ ОПІКІВ':'')   // низький екран (телефон боком): коротко, щоб рядок не заліз під кнопки
      :' · куля '+C.Rf+' м, руйнування '+C.Rk+' м, опіки до '+C.Rb+' м'+(d<C.Rk?' · ТИ В КОЛІ РУЙНУВАННЯ — ЗАГИНЕШ':d<C.Rb?' · ТИ В ЗОНІ ОПІКІВ — відійди або сховайся за стіну':''));
}
function nukeWrap(){
  if(NUKE.wrapped)return;NUKE.wrapped=true;
  try{PSTRIKE.NM.nuke='ЯБЧ';PSTRIKE.FULL.nuke='Ядерна';PSTRIKE.cd.nuke=0;PSTRIKE.CD.nuke=NUKE.cfg.cd;}catch(e){}
  if(typeof strikeInit==='function'){const o=strikeInit;strikeInit=function(){const r=o.apply(this,arguments);try{nukeUi();}catch(e){saltFeatFail('nuke',e);}return r;};}
  if(typeof strikeEta==='function'){const o=strikeEta;strikeEta=function(type,d){return o.call(this,type==='nuke'?'ball':type,d);};}
  if(typeof strikePaint==='function'){const o=strikePaint;strikePaint=function(){if(PSTRIKE.type==='nuke'&&!nukeOn())PSTRIKE.type='ball';if(nukeOn())try{nukeUi();}catch(e){}const r=o.apply(this,arguments);if(nukeOn())try{nukePaint();}catch(e){saltFeatFail('nuke',e);}return r;};}
  if(typeof strikeConfirm==='function'){const o=strikeConfirm;strikeConfirm=function(){
      if(PSTRIKE.type!=='nuke'||!nukeOn())return o.apply(this,arguments);if(!PSTRIKE.pt||PSTRIKE.cd.nuke>0)return;
      const n0=PSTRIKE.n,nf=PSTRIKE.fly.length,pt=PSTRIKE.pt,wr=warRadio;let r,txt=null;PSTRIKE.n=1;
      warRadio=function(s){if(/пуск за/.test(s)){txt=s;return;}if(/вогонь на себе/i.test(s))return;return wr.apply(this,arguments);};   // штатні репліки зливаємо в одну — свою
      try{r=o.apply(this,arguments);}finally{PSTRIKE.n=n0;warRadio=wr;}
      if(PSTRIKE.fly.length>nf){PSTRIKE.cd.nuke=NUKE.cfg.cd;const P=SALT.G.player.pos,d=Math.hypot(pt.x-P.x,pt.z-P.z),C=NUKE.cfg;
        try{warRadio((txt||'Центр: ЯБЧ — пуск.').replace(/,? ?тримайся далі від точки\.?$/,'.')+' Усім — в укриття, на спалах не дивитись!'+(d<C.Rk?' ТИ В КОЛІ РУЙНУВАННЯ — ТІКАЙ!':d<C.Rb?' Ти в зоні опіків — за стіну!':''),5.5);sfx('siren',null,.6);}catch(e){}}
      return r;};}
  if(typeof warMslMake==='function'){const o=warMslMake;warMslMake=function(kind,from,to){if(kind!=='nuke')return o.apply(this,arguments);const m=o.call(this,'ball',from,to);m.nuke=true;m.hp=1e9;return m;};}
  if(typeof warMslBoom==='function'){const o=warMslBoom;warMslBoom=function(m,air){const nk=m&&m.nuke&&!m.nkDone&&!m.dead&&nukeOn(),at=nk?(air?m.pos.clone():m.p2.clone()):null;if(!nk)return o.apply(this,arguments);m.nkDone=1;
      const wr=warRadio;let r;warRadio=function(s){if(/влучання в точку/.test(s))return;return wr.apply(this,arguments);};try{r=o.apply(this,arguments);}finally{warRadio=wr;}
      try{nukeGo(SALT.G,at.x,at.z);}catch(e){saltFeatFail('nuke',e);}return r;};}
  if(typeof saltSurf==='function'){const o=saltSurf;saltSurf=function(wx,wz,sm){const c=o.apply(this,arguments);if(NUKE.zones.length&&c[4]!==6&&nukeOn())try{nukeTint(c,wx-SALT.ox,wz-SALT.oz);}catch(e){}return c;};}
  if(typeof saltChunkBuildings==='function'){const o=saltChunkBuildings;window.saltChunkBuildings=function(kit,t,X0,Z0,X1,Z1){
      const zone=NUKE.zones.length&&nukeOn(),n0=zone?kit.dynRoot.children.length:0;if(zone)try{nukeRuin(X0,Z0,X1,Z1);}catch(e){saltFeatFail('nuke',e);}
      const r=o.apply(this,arguments);
      if(zone)try{const q=nukeAt((X0+X1)/2,(Z0+Z1)/2);if(q&&q[0]>.3){const k=q[1]<NUKE.cfg.Rk?.28:.55,L=kit.dynRoot.children;for(let i=n0;i<L.length;i++){nukeChar(L[i],k,true);NUKE.stat.bldCh++;}}}catch(e){saltFeatFail('nuke',e);}   // будинки з мапи в пустці — закопчені
      return r;};}
  if(typeof saltDecor==='function'){const o=saltDecor;saltDecor=function(kit,t,X0,Z0,ch){
      const zone=NUKE.zones.length&&nukeOn()&&ch&&nukeChunkNear(ch),n0=zone?kit.dynRoot.children.length:0,b0=zone?t.physics.boxes.length:0;
      const r=o.apply(this,arguments);if(zone)try{const t0=performance.now();nukeDecor(kit,t,ch,n0,b0);const ms=performance.now()-t0,S=NUKE.stat;S.decN++;S.decMs+=ms;if(ms>S.decPk)S.decPk=ms;}catch(e){saltFeatFail('nuke',e);}return r;};}
  if(typeof tree2Chunk==='function'){const o=tree2Chunk;tree2Chunk=function(ch){const r=o.apply(this,arguments);if(NUKE.zones.length&&nukeOn()&&ch&&ch.t2)try{for(const it of ch.t2){if(!it.st)nukeTree(it,true);else if(it.st===1&&it.k==='t'){const q=nukeAt(it.x,it.z);if(q&&q[1]<NUKE.cfg.Rw)nukeTrunk(it,nukeHash(it.x,it.z,11));}}}catch(e){saltFeatFail('nuke',e);}return r;};}   // стан 1 відновлено з пам'яті tree2 — колір стовбура повертаємо
  if(typeof farForestMesh==='function'){const o=farForestMesh;farForestMesh=function(ch,pts,forest,sp,hk){
      if(NUKE.zones.length&&nukeOn()&&pts&&pts.length)try{const C=NUKE.cfg,L=[];for(const p of pts){const q=nukeAt(p[0],p[1]);if(q&&(q[1]<C.Rk||nukeHash(p[0],p[1],3)<.75))continue;L.push(p);}NUKE.stat.far+=pts.length-L.length;pts=L;if(!pts.length)return null;}catch(e){}
      const m=o.call(this,ch,pts,forest,sp,hk);
      if(m&&m.isInstancedMesh&&NUKE.zones.length&&nukeOn())try{const a=m.instanceMatrix.array,col=NUKE._c||(NUKE._c=new SALT.G.THREE.Color());let any=false;for(let i=0;i<m.count;i++){const w=nukeAt(a[i*16+12],a[i*16+14]);if(!w)continue;const h=nukeHash(a[i*16+12],a[i*16+14],8);m.setColorAt(i,col.setRGB(.3+h*.14,.2+h*.08,.09));any=true;}if(any&&m.instanceColor)m.instanceColor.needsUpdate=true;}catch(e){}
      return m;};}
  if(typeof g2Add==='function')g2Add('nuke',nukeBuild,{far:true});
}
/* будинки з мапи в прямокутнику → руїни (ближче до центру — нижчі) */
function nukeRuin(X0,Z0,X1,Z1){
  if(typeof buildings==='undefined')return 0;const C=NUKE.cfg,ox=SALT.ox,oz=SALT.oz;let n=0;
  for(const b of buildings){const x=b.cx-ox,z=b.cz-oz;if(x<X0||x>=X1||z<Z0||z>=Z1||b.nk)continue;const q=nukeAt(x,z);if(!q)continue;const d=q[1],h=nukeHash(b.cx,b.cz,29);
    if(d>C.Rk&&h>.6*(1-(d-C.Rk)/(C.Rw-C.Rk))+.15)continue;b.nk=1;const k=d<C.Rk?.22+h*.16:.36+h*.3,M=SALT.ruin||(SALT.ruin=new Map()),cur=M.get(b)||1;if(k<cur){M.set(b,k);n++;}}
  NUKE.stat.bld+=n;return n;
}
/* закопчений двійник матеріалу: k — множник кольору, ds — двобічний (у руїни видно зворот стін), deep — коло руйнування.
   Саме множення лишає відтінок (червона стіна — темно-червона) і бліде лишає блідим, тож у шейдер двійника додається кіптява:
   знебарвлення й стиснення світлого (uNkS: частка знебарвлення, сила стиснення). cfg.soot=false — лише множення. */
function nukeDark(mat,k,ds,deep){
  if(!mat||!mat.isMaterial||!mat.color)return mat;const T=SALT.G.THREE,M=NUKE.dm||(NUKE.dm=new Map());if(mat._nk){if(!ds||mat.side===T.DoubleSide)return mat;k=1;}   // уже закопчений: лише двобічний варіант
  if(deep==null)deep=k<.4;const key=mat.uuid+'|'+k+(ds?'d':'')+(deep&&!mat._nk?'s':'');let m=M.get(key);if(m)return m;
  m=mat.clone();
  try{if(mat.defines)m.defines=Object.assign({},mat.defines);                                                     // рушійні матеріали мають свої вставки в шейдер і defines — clone() їх не переносить
    if(mat._nk||NUKE.cfg.soot===false){m.onBeforeCompile=mat.onBeforeCompile;m.customProgramCacheKey=mat.customProgramCacheKey;}
    else{const ob=mat.onBeforeCompile,U={value:new T.Vector2(deep?.66:.35,deep?6:1.5)};
      m.onBeforeCompile=function(sh,r){if(ob)ob.call(mat,sh,r);
        try{const f=sh.fragmentShader;if(f.indexOf('#include <color_fragment>')>=0&&f.indexOf('#include <common>')>=0){
          sh.fragmentShader=f.replace('#include <common>','#include <common>\nuniform vec2 uNkS;').replace('#include <color_fragment>','#include <color_fragment>\n{ float nkL = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15)); vec3 nkC = mix(diffuseColor.rgb, vec3(nkL) * vec3(1.05, 0.98, 0.9), uNkS.x); diffuseColor.rgb = nkC / (1.0 + nkC * uNkS.y); }');
          sh.uniforms.uNkS=U;}}catch(e){}};
      m.customProgramCacheKey=function(){let b='';try{b=mat.customProgramCacheKey();}catch(e){}return b+'|nk';};}
  }catch(e){}
  if(!mat._nk){m.color.r*=k;m.color.g*=k*.93;m.color.b*=k*.85;}if(m.emissive){m.emissive.setRGB(0,0,0);m.emissiveMap=null;}if(m.roughness!=null)m.roughness=1;if(m.metalness!=null)m.metalness=Math.min(m.metalness,.1);
  if(ds)m.side=T.DoubleSide;m.name=(mat._nk?'':'nk'+Math.round(k*100))+(ds?'d-':'-')+(mat.name||'m');m._nk=1;M.set(key,m);return m;
}
/* обвуглити предмет: матеріали — на закопчені двійники; скло в колі руйнування зникає */
function nukeChar(o,k,keepGlass){
  const rm=[];o.traverse(m=>{if(!m.isMesh)return;const mat=m.material;if(Array.isArray(mat)){m.material=mat.map(q=>nukeDark(q,k,false));return;}if(!mat)return;
    if(!keepGlass&&k<.4&&mat.transparent&&mat.opacity<.9){rm.push(m);return;}m.material=nukeDark(mat,k,false);});
  for(const m of rm)if(m.parent)m.parent.remove(m);
}
/* висота зрізу руїни: клітинки по метру, рваний край; ближче до центру — нижче */
function nukeHcFn(bx,d){
  const C=NUKE.cfg,base=bx.min.y,H=bx.max.y-base,k=Math.max(0,Math.min(1,(d-C.Rf*.6)/(C.Rk-C.Rf*.6))),lo=.06+.16*k,amp=.2+.6*k,x0=Math.floor(bx.min.x)-1,z0=Math.floor(bx.min.z)-1,nx=Math.ceil(bx.max.x-x0)+2,nz=Math.ceil(bx.max.z-z0)+2,G=new Float32Array(nx*nz).fill(-1);
  return (x,z)=>{const i=Math.max(0,Math.min(nx-1,Math.floor(x-x0))),j=Math.max(0,Math.min(nz-1,Math.floor(z-z0))),q=j*nx+i;let v=G[q];if(v<0){const n=nukeN((x0+i)*.23,(z0+j)*.23,7);v=G[q]=Math.min(1,lo+amp*Math.pow(n,1.5)*(.7+.6*nukeHash(x0+i,z0+j,13)));}return base+H*v+.02;};
}
/* споруда → руїна: трикутники вище зрізу зникають, ті, що перетинають зріз, обрізаються; скло й лампи зникають. Нові меші — у світових координатах */
function nukeCut(o,hc,out,keepAll){
  const T=SALT.G.THREE,nm=NUKE._nm||(NUKE._nm=new T.Matrix3()),wp=NUKE._wp||(NUKE._wp=new Float32Array(9));let made=0;
  o.traverse(m=>{
    if(!m.isMesh||!m.geometry||!m.geometry.attributes.position)return;const mat=m.material;if(!mat||Array.isArray(mat))return;
    if(!keepAll&&((mat.transparent&&mat.opacity<.9)||mat.isMeshBasicMaterial||(mat.emissive&&mat.emissiveIntensity>0&&mat.emissive.r+mat.emissive.g+mat.emissive.b>.05)))return;
    const g=m.geometry,A=g.attributes,P=A.position;if(P.isInterleavedBufferAttribute||!(P.array instanceof Float32Array))return;
    const ix=g.index?g.index.array:null,n=ix?ix.length:P.count,pa=P.array,M=m.matrixWorld.elements,K=nm.getNormalMatrix(m.matrixWorld).elements;
    const names=Object.keys(A).filter(q=>!A[q].isInterleavedBufferAttribute&&A[q].array instanceof Float32Array&&!A[q].normalized),sz=names.map(q=>A[q].itemSize),src=names.map(q=>A[q].array),dst=names.map((q,i)=>new Float32Array(n*sz[i]));let w=0;
    for(let i=0;i+2<n;i+=3){let above=0;
      for(let c=0;c<3;c++){const v=ix?ix[i+c]:i+c,x=pa[v*3],y=pa[v*3+1],z=pa[v*3+2],X=M[0]*x+M[4]*y+M[8]*z+M[12],Y=M[1]*x+M[5]*y+M[9]*z+M[13],Z=M[2]*x+M[6]*y+M[10]*z+M[14],h=hc(X,Z);wp[c*3]=X;wp[c*3+2]=Z;if(Y>h){above++;wp[c*3+1]=h;}else wp[c*3+1]=Y;}
      if(above===3)continue;
      for(let c=0;c<3;c++){const v=ix?ix[i+c]:i+c;for(let q=0;q<names.length;q++){const s=sz[q],D=dst[q],S=src[q],o2=(w+c)*s,nq=names[q];
          if(nq==='position'){D[o2]=wp[c*3];D[o2+1]=wp[c*3+1];D[o2+2]=wp[c*3+2];}
          else if(nq==='normal'){const a=S[v*3],b=S[v*3+1],c2=S[v*3+2],nx=K[0]*a+K[3]*b+K[6]*c2,ny=K[1]*a+K[4]*b+K[7]*c2,nz=K[2]*a+K[5]*b+K[8]*c2,l=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1);D[o2]=nx*l;D[o2+1]=ny*l;D[o2+2]=nz*l;}
          else for(let e=0;e<s;e++)D[o2+e]=S[v*s+e];}}
      w+=3;}
    if(!w)return;const ng=new T.BufferGeometry();names.forEach((q,i)=>ng.setAttribute(q,new T.BufferAttribute(dst[i].slice(0,w*sz[i]),sz[i])));
    const nmsh=new T.Mesh(ng,nukeDark(mat,.24,true));nmsh.castShadow=true;nmsh.receiveShadow=true;out.push(nmsh);made++;});
  return made;
}
/* зібрана ділянка в пустці (до зливання): споруди — в руїни, дрібне — згоріло чи обвуглене, колайдери — під зріз */
function nukeDecor(kit,t,ch,n0,b0){
  const T=t.THREE,C=NUKE.cfg,P=t.physics,root=kit.dynRoot,objs=root.children.slice(n0),nb=P.boxes.slice(b0),S=NUKE.stat,out=[],bx=NUKE._bx||(NUKE._bx=new T.Box3()),sz=NUKE._sz||(NUKE._sz=new T.Vector3()),ct=NUKE._ct||(NUKE._ct=new T.Vector3()),ax=NUKE._ax||(NUKE._ax=new T.Vector3());
  const inBox=(b,pad,full)=>{if(b.tag==='tree'||b.tr||b.t2)return false;if(full)return b.min.x>=bx.min.x-pad&&b.max.x<=bx.max.x+pad&&b.min.z>=bx.min.z-pad&&b.max.z<=bx.max.z+pad&&b.min.y>=bx.min.y-1&&b.max.y<=bx.max.y+pad;
    const cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2;return cx>=bx.min.x-pad&&cx<=bx.max.x+pad&&cz>=bx.min.z-pad&&cz<=bx.max.z+pad&&b.max.y>bx.min.y-.5&&b.min.y<bx.max.y+.5;};
  const kill=new Set(),rmBox=b=>{kill.add(b);b._nk=2;S.box++;},t0=performance.now();
  root.updateMatrixWorld(true);const re=root.matrixWorld.elements,idOk=Math.abs(re[0]-1)+Math.abs(re[5]-1)+Math.abs(re[10]-1)+Math.abs(re[12])+Math.abs(re[13])+Math.abs(re[14])+Math.abs(re[1])+Math.abs(re[2])+Math.abs(re[4])<1e-6;
  for(const o of objs){
    if(!o||!o.userData||o.userData.noMerge||o.isInstancedMesh||o.isLight||o.isSprite||typeof o.userData.update==='function'||(o.name&&o.name.indexOf('real-')===0))continue;
    o.updateMatrixWorld(true);bx.setFromObject(o);if(bx.isEmpty())continue;bx.getSize(sz);bx.getCenter(ct);const q=nukeAt(ct.x,ct.z);if(!q)continue;const d=q[1],h=nukeHash(ct.x,ct.z,41);
    if(d>=C.Rk){if(h<q[0]){nukeChar(o,.52);S.char++;}continue;}
    if(sz.y<.4){nukeChar(o,.28);S.char++;continue;}
    if(sz.y>=2.4&&Math.max(sz.x,sz.z)>=3.5){                                    // споруда → руїна
      const over=performance.now()-t0>C.cutMs;                               // зріз великої моделі — це мілісекунди; на щільній ділянці після ліміту часу решта споруд лишається обгорілими коробками на повну висоту
      const hc=over?null:nukeHcFn(bx,d);if(over||!idOk||!nukeCut(o,hc,out)){nukeChar(o,.26);S.char++;if(over)S.shell++;continue;}root.remove(o);
      for(const b of nb){if(b._nk||!inBox(b,.3,false))continue;const hh=hc((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2);
        if(b.min.y>=hh-.15)rmBox(b);else if(b.max.y>hh){b.max.y=Math.max(b.min.y+.2,hh);b._nk=1;S.box++;}}
      (ch.nkR||(ch.nkR=[])).push({x:ct.x,z:ct.z,hw:sz.x/2,hd:sz.z/2});
      try{for(const b of SALT.near||[])if(b.ml2&&b.ck===ch&&!b.nk&&Math.abs(b.cx-ct.x)<sz.x/2+1&&Math.abs(b.cz-ct.z)<sz.z/2+1){b.h=Math.max(1.5,(b.h||6)*.3);b.nk=1;}}catch(e){}
      S.cut++;}
    else if(sz.y>=2.4){                                                         // стовп, щогла: обвуглені й нахилені від вибуху
      nukeChar(o,.26);S.char++;try{const Z=NUKE.zones[NUKE.zones.length-1],dx=ct.x-Z.x,dz=ct.z-Z.z,l=Math.hypot(dx,dz)||1;ax.set(dz/l,0,-dx/l);o.rotateOnWorldAxis(ax,.12+.4*h*(1-d/C.Rk));}catch(e){}}
    else if(h<.72){root.remove(o);for(const b of nb)if(!b._nk&&inBox(b,.3,true))rmBox(b);S.prop++;}   // дрібне згоріло
    else{nukeChar(o,.26);S.char++;}
  }
  for(const m of out)root.add(m);
  if(ch.dest&&ch.dest.length){const keep=[];                                    // руйнівний реквізит, ще не злитий: у колі згорає, на краю — обвуглений
    for(const e of ch.dest){let drop=false;try{e.o.updateMatrixWorld(true);bx.setFromObject(e.o);bx.getCenter(ct);const q=nukeAt(ct.x,ct.z);
        if(q){if(q[1]<C.Rk){if(e.kind!=='car'&&e.kind!=='armor'){drop=true;for(const b of e.boxes||[])rmBox(b);S.prop++;}}else if(nukeHash(ct.x,ct.z,41)<q[0]){nukeChar(e.o,.52,true);S.char++;}}}catch(_){}
      if(!drop)keep.push(e);}
    ch.dest=keep;}
  if(kill.size){const bs=P.boxes,acc=typeof ACC!=='undefined'&&ACC.on&&typeof accDel==='function';let w=b0;                 // коробки декору лежать у хвості списку — стискаємо хвіст одним проходом (removeBox шукає кожну по всьому списку)
    for(let i=b0;i<bs.length;i++){const b=bs[i];if(kill.has(b)){if(acc)try{accDel(b);}catch(e){}kill.delete(b);}else bs[w++]=b;}bs.length=w;
    kill.forEach(b=>{try{P.removeBox(b);}catch(e){}});}
}
/* висота зрізу над землею для всього, що зібрано не моделями з декору (розсип коробками, споруди з мапи, пізні будівники): сітка 2 м на ділянку.
   Ближче до центру — 0,25–1 м, біля краю кола руйнування — 1–5 м; за колом зріз плавно зникає (25 м) */
function nukeChunkHc(ch){
  if(ch.nkH)return ch.nkH;const C=NUKE.cfg,CH=SALT.CH,x0=ch.ix*CH-6,z0=ch.iz*CH-6,n=Math.ceil((CH+12)/2)+1,G=new Float32Array(n*n).fill(-1e9);
  return ch.nkH=(x,z)=>{const i=Math.max(0,Math.min(n-1,Math.floor((x-x0)/2))),j=Math.max(0,Math.min(n-1,Math.floor((z-z0)/2))),q=j*n+i;let v=G[q];
    if(v===-1e9){const cx=x0+i*2+1,cz=z0+j*2+1,d=nukeD(cx,cz);if(d>=C.Rk+25)v=1e9;else{const k=Math.max(0,Math.min(1,(d-C.Rf*.6)/(C.Rk-C.Rf*.6))),nn=nukeN(cx*.23,cz*.23,7);let gy=0;try{gy=saltY(cx,cz);}catch(e){}
        v=gy+.25+.9*k+(.6+2.6*k)*Math.pow(nn,1.5)*(.7+.6*nukeHash(Math.round(cx),Math.round(cz),13))+(d>C.Rk?(d-C.Rk)*2.5:0);}G[q]=v;}return v;};
}
/* пізній прохід ділянки: окремі (не злиті) меші й групи — зріз трикутників; колайдери, яких ще не вкорочено, — під зріз. Усе позначається, тож повторний виклик нічого не псує */
function nukeLate(ch){
  const C=NUKE.cfg,CH=SALT.CH,T=SALT.G.THREE,P=SALT.G.physics,root=SALT.kit.dynRoot,S=NUKE.stat,dC=nukeD((ch.ix+.5)*CH,(ch.iz+.5)*CH);if(dC>C.Rw+CH)return;
  const cutOn=dC<C.Rk+25+CH*.75,bx=NUKE._bx||(NUKE._bx=new T.Box3()),ct=NUKE._ct||(NUKE._ct=new T.Vector3()),hc=cutOn?nukeChunkHc(ch):null,add=[];
  root.updateMatrixWorld(true);const re=root.matrixWorld.elements,idOk=Math.abs(re[0]-1)+Math.abs(re[5]-1)+Math.abs(re[10]-1)+Math.abs(re[12])+Math.abs(re[13])+Math.abs(re[14])<1e-6;
  for(let i=0;i<ch.objs.length;i++){const o=ch.objs[i];if(!o||!o.userData||o.userData.nk||o.userData.nkL||o.isInstancedMesh||o.isSprite||o.isLight||o.isPoints)continue;o.userData.nkL=1;
    if(o.isLine){if(dC<C.Rk)o.visible=false;continue;}                                   // дроти ЛЕП у колі руйнування обірвані
    const nm=o.name||'';
    if(/^real-(road|surf|poi2)/.test(nm)){const q=nukeAt((ch.ix+.5)*CH,(ch.iz+.5)*CH);if(q&&q[0]>.4){nukeChar(o,q[1]<C.Rk?.42:.62,true);S.late++;}continue;}   // дороги й покриття: у сажі
    if(/^real-wire/.test(nm)){if(dC<C.Rk)o.visible=false;continue;}
    if(/^real-(ground|merged|dest|tufts|farforest|fields|water|sea)/.test(nm)||typeof o.userData.update==='function'||o.userData.use||o.userData.loot||o.userData.door)continue;S.late++;
    try{o.updateMatrixWorld(true);bx.setFromObject(o);if(bx.isEmpty())continue;bx.getCenter(ct);const q=nukeAt(ct.x,ct.z);if(!q&&!(cutOn&&nukeD(ct.x,ct.z)<C.Rw+CH))continue;
      let low=1e9;if(hc)for(const p of [[bx.min.x,bx.min.z],[bx.max.x,bx.min.z],[bx.min.x,bx.max.z],[bx.max.x,bx.max.z],[ct.x,ct.z]]){const v=hc(p[0],p[1]);if(v<low)low=v;}
      if(!hc||!idOk||bx.max.y<=low+.05||bx.max.y-bx.min.y<.4){if(q){nukeChar(o,q[1]<C.Rk?.28:.52,true);S.char++;}continue;}     // нижче зрізу чи пласке — лише закоптити
      const out=[];if(!nukeCut(o,hc,out,true)){if(q&&bx.min.y>=low){if(o.parent)o.parent.remove(o);const g=new T.Group();g.userData.noMerge=true;g.userData.nk=1;root.add(g);ch.objs[i]=g;}continue;}if(o.parent)o.parent.remove(o);if(nm.indexOf('real-')===0&&o.isMesh&&o.geometry)try{o.geometry.dispose();}catch(e){}   // цілком вище зрізу (дроти, дах) — зникає; на його місці порожня група (у списку ділянки не має бути дір); після вдалого зрізу оригінал знімається (1149: виправлено — цей рядок раніше опинився в коментарі)
      ch.objs[i]=out[0];for(let k=0;k<out.length;k++){const m=out[k];m.name='real-nk';m.userData.noMerge=true;m.userData.nk=1;root.add(m);if(k)add.push(m);}S.cut++;}catch(e){}}
  for(const m of add)ch.objs.push(m);
  if(hc&&ch.boxes)for(let i=ch.boxes.length-1;i>=0;i--){const b=ch.boxes[i];if(!b||b._nk||b.tag==='tree'||b.tr||b.t2)continue;b._nk=1;const v=hc((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2);if(v>1e8)continue;
      if(b.min.y>=v-.15){try{P.removeBox(b);}catch(e){}ch.boxes.splice(i,1);b._nk=2;S.box++;}else if(b.max.y>v){b.max.y=Math.max(b.min.y+.2,v);S.box++;}}
}
/* дерево чи кущ у пустці: silent — під час збирання ділянки (без ефектів) */
function nukeVap(it){
  const T=SALT.G.THREE,R=tree2Res(T);R.Z.setPosition(it.x,it.y-60,it.z);
  if(it.k==='b'){try{it.bm.setMatrixAt(it.i,R.Z);it.bm.instanceMatrix.needsUpdate=true;}catch(e){}it.st=3;it.nkV=1;return;}
  try{if(it.lf){it.lf.setMatrixAt(it.i,R.Z);it.lf.instanceMatrix.needsUpdate=true;}if(it.bk){it.bk.setMatrixAt(it.i,R.Z);it.bk.instanceMatrix.needsUpdate=true;}}catch(e){}
  try{tree2Veil(it);}catch(e){}
  if(it.bx){try{SALT.G.physics.removeBox(it.bx);}catch(e){}const bs=it.ch&&it.ch.boxes,i=bs?bs.indexOf(it.bx):-1;if(i>=0)bs.splice(i,1);it.bx=null;}
  it.st=3;it.nkV=1;NUKE.stat.vap++;
}
function nukeTree(it,silent){
  const q=nukeAt(it.x,it.z);if(!q||it.st>=2)return;const C=NUKE.cfg,d=q[1],h=nukeHash(it.x,it.z,11),T=SALT.G.THREE,ch=it.ch||{};
  if(it.k==='b'){if(d<C.Rk||h<.7*q[0]){if(d>C.Rf&&h<.3&&(ch.nkB||0)<C.bushCap){ch.nkB=(ch.nkB||0)+1;tree2Set(it,3,true);}else nukeVap(it);}return;}
  if(d<C.Rf*1.2){if(h<.08&&(ch.nkT||0)<C.treeCap){ch.nkT=(ch.nkT||0)+1;tree2Set(it,3,silent!==false,NUKE.zones[NUKE.zones.length-1]);NUKE.stat.trees++;}else nukeVap(it);return;}
  let st=0;if(d<C.Rk)st=h<.12?3:h<.2?2:1;else st=h<.7*q[0]?1:0;
  if(st>=2){if((ch.nkT||0)<C.treeCap)ch.nkT=(ch.nkT||0)+1;else st=1;}
  if(!st){if(it.lf)try{(NUKE._c||(NUKE._c=new T.Color())).setRGB(.3+h*.12,.2+h*.06,.08);it.lf.setColorAt(it.i,NUKE._c);if(it.lf.instanceColor)it.lf.instanceColor.needsUpdate=true;}catch(e){}return;}   // край пустки: буре обпалене листя
  tree2Set(it,st,silent!==false,NUKE.zones.length?NUKE.zones[NUKE.zones.length-1]:null);NUKE.stat.trees++;
  if(st===1)nukeTrunk(it,h);
}
/* голий стовбур — обвуглений (колір інстансу) */
function nukeTrunk(it,h){if(!it.bk)return;try{const T=SALT.G.THREE,m=it.bk;if(!m.instanceColor){m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(m.count*3).fill(1),3);if(m.material)m.material.needsUpdate=true;}
    (NUKE._c||(NUKE._c=new T.Color())).setRGB(.15+h*.1,.13+h*.08,.11+h*.07);m.setColorAt(it.i,NUKE._c);m.instanceColor.needsUpdate=true;}catch(e){}}
/* ділянка в пустці: земля (колір вершин), трава, ліс-картинки, колір розсипу. live — для вже зібраної ділянки в мить удару */
function nukeChunk(ch,live){
  const C=NUKE.cfg,CH=SALT.CH,cx=(ch.ix+.5)*CH,cz=(ch.iz+.5)*CH,q=nukeAt(cx,cz),q2=q||nukeAt(ch.ix*CH,ch.iz*CH)||nukeAt((ch.ix+1)*CH,(ch.iz+1)*CH)||nukeAt(ch.ix*CH,(ch.iz+1)*CH)||nukeAt((ch.ix+1)*CH,ch.iz*CH);if(!q2)return false;
  const T=SALT.G.THREE,Z=SALT.res.vegZ||(SALT.res.vegZ=new T.Matrix4().makeScale(0,0,0)),c4=[0,0,0,0],col=NUKE._c||(NUKE._c=new T.Color());
  let tm=null;if(!live&&ch.t2){tm=new Set();for(const it of ch.t2){if(it.bk)tm.add(it.bk);if(it.lf)tm.add(it.lf);if(it.bm)tm.add(it.bm);}}
  for(const o of ch.objs){if(!o)continue;
    if(live&&o.name==='real-ground'&&o.geometry&&o.geometry.attributes.color){const P=o.geometry.attributes.position,A=o.geometry.attributes.color,a=A.array;
      for(let i=0;i<P.count;i++){c4[0]=a[i*4];c4[1]=a[i*4+1];c4[2]=a[i*4+2];c4[3]=a[i*4+3];nukeTint(c4,P.getX(i),P.getZ(i));a[i*4]=c4[0];a[i*4+1]=c4[1];a[i*4+2]=c4[2];a[i*4+3]=c4[3];}A.needsUpdate=true;}
    else if(o.isInstancedMesh&&o.name==='real-tufts'){const a=o.instanceMatrix.array;let hit=false;for(let i=0;i<o.count;i++){if(a[i*16]===0&&a[i*16+5]===0)continue;const w=nukeAt(a[i*16+12],a[i*16+14]);if(w&&(w[1]<C.Rk+40||nukeHash(a[i*16+12],a[i*16+14],2)<w[0])){o.setMatrixAt(i,Z);hit=true;NUKE.stat.veg++;}}if(hit)o.instanceMatrix.needsUpdate=true;}
    else if(live&&o.isInstancedMesh&&o.name==='real-farforest'){const a=o.instanceMatrix.array;let hit=false;for(let i=0;i<o.count;i++){if(a[i*16]===0&&a[i*16+5]===0)continue;const x=a[i*16+12],z=a[i*16+14],w=nukeAt(x,z);if(!w)continue;
        if(w[1]<C.Rk||nukeHash(x,z,3)<.75){o.setMatrixAt(i,Z);hit=true;NUKE.stat.far++;}else if(o.instanceColor){o.setColorAt(i,col.setRGB(.2,.17,.14));o.instanceColor.needsUpdate=true;}}if(hit)o.instanceMatrix.needsUpdate=true;}
    else if(o.name==='real-fields'&&q&&q[1]<C.Rk+60)o.visible=false;
    else if(!live&&o.isInstancedMesh&&!o.userData.nk&&!o.userData.nkC&&!o.t2&&o.name!=='real-farforest'&&o.count<=4000&&!(tm&&tm.has(o))){   // розсип (паркани, стовпчики, грядки, споруди з коробок): обвуглити, у колі — зрізати за висотою; листя в колі зникає
      o.userData.nkC=1;const a=o.instanceMatrix.array,mat=o.material,leaf=!!(mat&&!Array.isArray(mat)&&(mat.alphaTest>0||(SALT.res.tree&&mat===SALT.res.tree.leafM)||/leaf|reed|crop/i.test(mat.name||'')));let any=false,mv=false,hc=null,gy0=-.5,gy1=.5,allIn=true;
      try{const g=o.geometry;if(!g.boundingBox)g.computeBoundingBox();gy0=g.boundingBox.min.y;gy1=g.boundingBox.max.y;}catch(e){}
      for(let i=0;i<o.count;i++){const p=i*16;if(a[p]===0&&a[p+5]===0)continue;const x=a[p+12],z=a[p+14],w=nukeAt(x,z),d=w?w[1]:nukeD(x,z);if(!w||d>=C.Rk)allIn=false;if(!w&&d>=C.Rk+25)continue;
        if(w){if(leaf&&d<C.Rk){o.setMatrixAt(i,Z);mv=true;NUKE.stat.inst++;continue;}
          if(!o.instanceColor)o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(o.count*3).fill(1),3);o.getColorAt(i,col);
          if(leaf){const h=nukeHash(x,z,8);col.setRGB(.3+h*.14,.2+h*.08,.09);}else{const k=d<C.Rk?.26:1-.5*w[0],L=.3*col.r+.55*col.g+.15*col.b,u=d<C.Rk?.6:.3*w[0];col.r=(col.r+(L-col.r)*u)*k;col.g=(col.g+(L-col.g)*u)*k*.93;col.b=(col.b+(L-col.b)*u)*k*.86;}o.setColorAt(i,col);any=true;NUKE.stat.inst++;}
        if(d<C.Rk+25&&!leaf){hc=hc||nukeChunkHc(ch);const v=hc(x,z);if(v>1e8)continue;const ux=a[p+4],uy=a[p+5],uz=a[p+6],sy=Math.hypot(ux,uy,uz)||1,y=a[p+13];
          if(uy/sy<.8){if(y>v+.1){o.setMatrixAt(i,Z);mv=true;}continue;}                                      // похилий шматок (схил даху) — зникає, якщо вище зрізу
          const bot=y+uy*gy0,top=y+uy*gy1;if(bot>=v-.05){o.setMatrixAt(i,Z);mv=true;}
          else if(top>v+.05){const f=Math.max(.04,(v-bot)/(top-bot)),sh=gy0*(1-f);a[p+12]+=ux*sh;a[p+13]+=uy*sh;a[p+14]+=uz*sh;a[p+4]=ux*f;a[p+5]=uy*f;a[p+6]=uz*f;mv=true;}}}
      if(any&&o.instanceColor)o.instanceColor.needsUpdate=true;if(mv)o.instanceMatrix.needsUpdate=true;
      if(any&&allIn&&!leaf&&mat&&!Array.isArray(mat))try{o.material=nukeDark(mat,1,false,true);}catch(e){}}}                 // уся сітка в колі — ще й кіптява в шейдері (колір самого матеріалу множенням екземпляра не знебарвити)
  NUKE.stat.chunks++;return true;
}
/* будівник ділянки (g2): після декору — прибрати траву, обвуглити розсип, покласти попіл, уламки, обвуглені колоди; у руїнах подекуди горить */
function nukeBuild(ch,B){
  if(!NUKE.zones.length||!nukeOn())return;if(!nukeChunk(ch,false))return;try{nukeLate(ch);}catch(e){saltFeatFail('nuke',e);}ch.nkN=ch.objs.length;if(!B.near)return;
  const C=NUKE.cfg,R=B.rnd,T=SALT.G.THREE,rub=[],ash=[],logs=[],Z0=NUKE.zones[NUKE.zones.length-1],fresh=LIFE.t-Z0.t<300;let fires=0;
  const pile=(cx,cz,hw,hd,n)=>{for(let k=0;k<n;k++){const a=R()*6.283,rr=Math.max(hw,hd)*(.35+R()*1.2),x=cx+Math.cos(a)*rr,z=cz+Math.sin(a)*rr;if(x<B.X0-4||x>=B.X0+B.CH+4||z<B.Z0-4||z>=B.Z0+B.CH+4)continue;
      const s=.3+R()*1.0;rub.push({x:x,y:saltY(x,z)-.15,z:z,sx:s*(1+R()),sy:s*.6,sz:s,ry:R()*6.28,rx:(R()-.5)*.6,rz:(R()-.5)*.6,c:R()<.6?0x4a4640:0x2a2623});}};
  if(typeof buildings!=='undefined'&&SALT.ruin)for(const b of buildings){const cx=b.cx-SALT.ox,cz=b.cz-SALT.oz;if(cx<B.X0||cx>=B.X0+B.CH||cz<B.Z0||cz>=B.Z0+B.CH||!b.nk||!SALT.ruin.get(b))continue;
    pile(cx,cz,b.hw,b.hd,Math.min(34,8+Math.round((b.hw+b.hd)*1.1)));
    if(fresh&&fires<2&&R()<.35&&typeof WZN!=='undefined'){WZN.fires.push({ch:ch,x:cx,y:saltH(cx,cz)+1,z:cz,sz:1+Math.min(2,b.hw*.1),col:true});fires++;}}
  if(ch.nkR)for(const b of ch.nkR){pile(b.x,b.z,b.hw,b.hd,Math.min(30,8+Math.round((b.hw+b.hd)*1.2)));
    if(fresh&&fires<2&&R()<.3&&typeof WZN!=='undefined'){WZN.fires.push({ch:ch,x:b.x,y:saltH(b.x,b.z)+1,z:b.z,sz:1+Math.min(2,b.hw*.1),col:true});fires++;}}
  const n=3+((R()*5)|0);for(let k=0;k<n;k++){const x=B.X0+R()*B.CH,z=B.Z0+R()*B.CH,q=nukeAt(x,z);if(!q||q[1]>C.Rw*.9)continue;try{if(landAt(SALT.ox+x,SALT.oz+z)===6||!saltFree(x,z,1.2))continue;}catch(e){continue;}
    const y=saltY(x,z),s=1.2+R()*2.6;ash.push({x:x,y:y-.025,z:z,sx:s*(1.3+R()*1.5),sy:.05,sz:s*(1.3+R()*1.5),ry:R()*3});
    if(R()<.5){const l=1.5+R()*3;logs.push({x:x+R()*2,y:y+.12,z:z+R()*2,sx:l,sy:.16+R()*.14,sz:.16+R()*.14,ry:R()*6.28,rz:(R()-.5)*.2});}
    if(R()<.3){const s2=.25+R()*.6;rub.push({x:x-R()*2,y:y-.08,z:z-R()*2,sx:s2*1.6,sy:s2*.6,sz:s2,ry:R()*6.28,rx:(R()-.5)*.5,rz:(R()-.5)*.5,c:0x2a2623});}}
  try{if(typeof wzMats==='function')wzMats();const burn=(typeof WZN!=='undefined'&&WZN.burnM)||g2Mat('concrete_dirty'),disc=NUKE.disc||(NUKE.disc=(()=>{const g=new T.CylinderGeometry(.5,.5,1,12);g.translate(0,.5,0);return g;})());
    for(const m of [g2Inst(ch,rub,g2Mat('concrete')),g2Inst(ch,ash,burn,{geo:disc,noShadow:true}),g2Inst(ch,logs,burn)])if(m)m.userData.nk=1;}catch(e){}
  ch.nkN=ch.objs.length;
}
/* ── вибух ── */
function nukeGo(G,x,z){
  const T=G.THREE,C=NUKE.cfg,y=saltH(x,z),P=G.player.pos,d=Math.hypot(x-P.x,z-P.z),lite=!!(SALT.lite||SALT.droneOnly);nukeTex(T);
  const N={id:++NUKE.seq,x:x,y:y,z:z,t:0,r:0,sp:[],d0:d,hitP:false,snd:0,said:0,chQ:null,wx:(Math.random()-.5)*3,wz:(Math.random()-.5)*3,dq:[],crater:false,loud:0};
  NUKE.zones.push({x:x,z:z,y:y,t:LIFE.t,id:N.id});NUKE.stat.go++;
  const add=(k,o,tex,addv)=>{const m=new T.SpriteMaterial({map:tex||NUKE.tex,color:0xffffff,transparent:true,opacity:0,depthWrite:false,fog:false,rotation:Math.random()*6.283});if(addv)m.blending=T.AdditiveBlending;
    const s=new T.Sprite(m);s.userData.noMerge=true;s.frustumCulled=false;s.renderOrder=addv?6:5;G.scene.add(s);N.sp.push(Object.assign({s:s,m:m,k:k,a:Math.random()*6.283,j:Math.random(),u:Math.random(),ph:Math.random()*6.283},o||{}));};
  const nR=lite?16:28,nD=lite?6:11,nS=lite?10:17,nB=lite?9:15,nK=lite?6:10;
  for(let i=0;i<nR;i++)add('ring',{a:i/nR*6.283+Math.random()*.2,ph:(i%4)*1.571+Math.random()*.6});
  for(let i=0;i<nD;i++)add('dome',{u:Math.sqrt((i+.3)/nD)});
  for(let i=0;i<nS;i++)add('stem',{u:i/nS});
  for(let i=0;i<nB;i++)add('base',{a:i/nB*6.283,u:.75+Math.random()*.3});
  for(let i=0;i<nK;i++)add('skirt',{a:i/nK*6.283});
  add('glow',null,NUKE.glow,true);add('core',null,NUKE.glow,true);
  N.ball=new T.Mesh(NUKE.sg||(NUKE.sg=new T.SphereGeometry(1,28,18)),new T.MeshBasicMaterial({color:0xfff4d2,transparent:true,opacity:1,fog:false,depthWrite:false}));N.ball.renderOrder=4;N.ball.userData.noMerge=true;N.ball.frustumCulled=false;G.scene.add(N.ball);
  N.ring=new T.Mesh(NUKE.rg||(NUKE.rg=new T.RingGeometry(.9,1,80)),new T.MeshBasicMaterial({color:0xeadcc4,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false}));N.ring.rotation.x=-Math.PI/2;N.ring.userData.noMerge=true;N.ring.frustumCulled=false;G.scene.add(N.ring);
  /* спалах: сила за відстанню й видимістю */
  let los=true;try{los=G.physics.lineOfSight(G.camera.position,new T.Vector3(x,y+90,z));}catch(e){}
  N.fl=Math.max(.3,Math.min(1,1.3-d/2400))*(los?1:.6);if(!NUKE.el){const e=document.createElement('div');e.id='nuke-fl';document.body.appendChild(e);NUKE.el=e;}
  try{G.render.lightPool.flash(new T.Vector3(x,y+60,z),0xfff0d0,900,1600,1.2);}catch(e){}
  try{warFar('explosion_big',null,new T.Vector3(x,y+30,z),2.6,.42);}catch(e){}
  try{if(typeof BOTS!=='undefined')BOTS.heard={x:x,y:y,z:z,t:LIFE.t,r:4000,boom:1};}catch(e){}
  /* руїни: будинки з мапи позначаємо одразу; зібрані ділянки хвиля перефарбовує й ставить у чергу на перезбирання */
  try{nukeRuin(x-C.Rw,z-C.Rw,x+C.Rw,z+C.Rw);}catch(e){}
  N.chQ=[];SALT.chunks.forEach(ch=>{const dx=(ch.ix+.5)*SALT.CH-x,dz=(ch.iz+.5)*SALT.CH-z,dd=Math.hypot(dx,dz);if(dd<C.Rw+SALT.CH)N.chQ.push([dd,ch]);});N.chQ.sort((a,b)=>a[0]-b[0]);
  NUKE.act.push(N);return N;
}
function nukeEnd(G,N){for(const q of N.sp){try{G.scene.remove(q.s);q.m.dispose();}catch(e){}}N.sp.length=0;for(const m of [N.ball,N.ring])if(m)try{G.scene.remove(m);m.material.dispose();}catch(e){}N.ball=N.ring=null;}
/* гриб: положення, розмір, колір і прозорість кожного клубка */
function nukeCloud(G,N,dt){
  const t=N.t,C=NUKE.cfg,e=v=>1-Math.exp(-v),sm=(v,a,b)=>{const k=Math.max(0,Math.min(1,(v-a)/(b-a)));return k*k*(3-2*k);};
  const Hc=30+570*e(t/17),Rc=48+150*e(t/22),rc=26+60*e(t/19),fade=t<C.fade0?1:Math.max(0,1-(t-C.fade0)/(C.life-C.fade0)),amb=NUKE.amb==null?1:NUKE.amb,top=Math.max(18,Hc-rc*.45);
  let hz=0,fr=.7,fg=.75,fb=.8;try{const f=G.scene.fog,cp=G.camera.position;if(f&&f.color){fr=f.color.r;fg=f.color.g;fb=f.color.b;hz=Math.min(.42,Math.hypot(cp.x-N.x,cp.z-N.z)/3600);}}catch(_){}
  for(const q of N.sp){let px=0,py=0,pz=0,sz=10,op=0,heat=0,cr=.44,cg=.4,cb=.37;
    if(q.k==='ring'){q.ph+=dt*(1.5*Math.exp(-t/20)+.09);const sn=Math.sin(q.ph),rr=Rc+rc*.9*Math.cos(q.ph);px=Math.cos(q.a)*rr;pz=Math.sin(q.a)*rr;py=Hc+rc*.8*sn;sz=rc*(1.2+q.j*.4);op=sm(t,.8,2.2)*.94;
      heat=Math.min(1,Math.exp(-t/(5+7*q.j))*(1+.6*Math.max(0,-sn)));const lit=.5+.5*sn;cr=.2+.36*lit;cg=.17+.35*lit;cb=.15+.33*lit;}
    else if(q.k==='dome'){const rr=Rc*.74*q.u;px=Math.cos(q.a)*rr;pz=Math.sin(q.a)*rr;py=Hc+rc*(.45+.6*(1-q.u*q.u));sz=rc*(1.45+q.j*.45);op=sm(t,.5,1.8)*.95;heat=Math.exp(-t/(4+4*q.j));cr=.58;cg=.54;cb=.5;}
    else if(q.k==='stem'){q.u+=dt*(.045+.17*Math.exp(-t/9));if(q.u>1)q.u-=1;const rs=(14+24*e(t/14))*(1+.6*q.u*q.u+1.2*Math.pow(1-q.u,5));px=Math.cos(q.a)*rs*.45*q.j;pz=Math.sin(q.a)*rs*.45*q.j;py=q.u*top;sz=rs*1.75;
      op=sm(t,1.1,3)*(.5+.5*Math.sin(Math.PI*Math.min(1,q.u*1.15)))*.9;heat=Math.exp(-t/4)*(q.u>.5?1:.5);const lv=.75+.35*q.u;cr=.33*lv;cg=.29*lv;cb=.25*lv;}
    else if(q.k==='base'){const rb=(26+290*e(t/9))*q.u;px=Math.cos(q.a)*rb;pz=Math.sin(q.a)*rb;py=6+q.j*12+t*.22;sz=22+34*e(t/10)+q.j*12;op=sm(t,.35,1.4)*(t<40?.8:Math.max(0,.8*(1-(t-40)/55)));heat=Math.exp(-t/1.6);cr=.5;cg=.44;cb=.36;}
    else if(q.k==='skirt'){const rs=Rc*1.02+rc*.25;px=Math.cos(q.a+t*.012)*rs;pz=Math.sin(q.a+t*.012)*rs;py=Hc*.6;sz=rc*(.55+q.j*.2);op=sm(t,5,9)*(1-sm(t,26,44))*.5;cr=.9;cg=.9;cb=.93;}
    else{const hb=Math.min(Hc,24+(Hc-24)*sm(t,1.2,9));py=hb;if(q.k==='glow'){sz=C.Rf*(2.2+2.6*e(t/.5));op=Math.exp(-t/2.6)*.95;}else{sz=C.Rf*(.9+.5*e(t/.6));op=Math.exp(-Math.max(0,t-1.5)/6)*.9;}
      q.s.position.set(N.x+N.wx*t*.3,N.y+py,N.z+N.wz*t*.3);q.s.scale.set(sz*2,sz*2,1);q.m.opacity=op*Math.min(1,fade+.001);q.m.color.setRGB(1,.86-.3*sm(t,1,9),.62-.4*sm(t,1,9));continue;}
    const dr=.25+.75*Math.min(1,py/600);q.s.position.set(N.x+px+N.wx*t*dr,N.y+py,N.z+pz+N.wz*t*dr);q.s.scale.set(sz*2,sz*2,1);q.m.rotation+=dt*(q.j-.5)*.08;q.m.opacity=op*fade;
    let r=cr*amb,g=cg*amb,b=cb*amb;r+=(fr*amb-r)*hz;g+=(fg*amb-g)*hz;b+=(fb*amb-b)*hz;                                   // серпанок за відстанню
    if(heat>.5){const k=(heat-.5)*2;r=1;g=.5+.36*k;b=.14+.36*k;}else if(heat>.2){const k=(heat-.2)/.3;r=.55+.45*k;g=.15+.35*k;b=.06+.08*k;}else if(heat>.004){const k=heat/.2;r+=(.55-r)*k;g+=(.15-g)*k;b+=(.06-b)*k;}
    q.m.color.setRGB(r,g,b);}
  if(N.ball){const b=N.ball,hb=Math.min(Hc,24+(Hc-24)*sm(t,1.2,9)),r=C.Rf*e(t/.42)*(t<3?1:Math.max(.5,1-(t-3)/12)),k=sm(t,.6,6);b.position.set(N.x,N.y+hb,N.z);b.scale.setScalar(Math.max(.5,r));b.material.color.setRGB(1,.96-.42*k,.82-.66*k);b.material.opacity=t<2?1:Math.max(0,1-(t-2)/4.5);
    if(t>6.6){G.scene.remove(b);b.material.dispose();N.ball=null;}}
  if(N.ring){const r=N.r;N.ring.position.set(N.x,N.y+2.5,N.z);N.ring.scale.setScalar(Math.max(1,r));N.ring.material.opacity=.6*Math.max(0,1-r/1700);if(r>1700){G.scene.remove(N.ring);N.ring.material.dispose();N.ring=null;}}
}
/* тихе знищення (для того, що з'явилось у пустці вже після удару): без вибухів і ланцюгів */
function nukeQuiet(G,fn){const fx=G.fx,ex=fx.explosion,sb=saltBlast;fx.explosion=function(){};saltBlast=function(){};try{fn();}finally{fx.explosion=ex;saltBlast=sb;}}
function nukeGone(e){e.dead=true;const P=SALT.G.physics;for(const r of e.ranges||[]){if(!r.mesh)continue;const A=r.mesh.geometry.attributes.position;for(let i=r.s;i<r.s+r.c;i++)A.setXYZ(i,e.c.x,e.c.y-5,e.c.z);A.needsUpdate=true;}for(const b of e.boxes||[])try{P.removeBox(b);}catch(_){}}
/* ураження між двома радіусами хвилі */
function nukeHit(G,N,r0,r1){
  const T=G.THREE,C=NUKE.cfg,at=NUKE._at||(NUKE._at=new T.Vector3());at.set(N.x,N.y+40,N.z);
  const dmg=(d,p)=>{if(d<C.Rk)return 9999;let los=true;try{los=G.physics.lineOfSight(at,p);}catch(e){}return (1-(d-C.Rk)/(C.Rb-C.Rk))*95*(los?1:.3);};
  if(r0<=C.Rb+60){
    for(const b of LIFE.bots){if(!b.alive||b.nk===N.id)continue;const d=Math.hypot(b.pos.x-N.x,b.pos.z-N.z);if(d>=r1||d>C.Rb)continue;b.nk=N.id;const a=dmg(d,new T.Vector3(b.pos.x,b.pos.y+1.2,b.pos.z));if(a>4){try{b.damage(a,b.pos,null,'body');}catch(e){}NUKE.stat.bots++;}}
    try{for(const en of G.enemies.list){if(!en.alive||en.nk===N.id)continue;const d=Math.hypot(en.pos.x-N.x,en.pos.z-N.z);if(d>=r1||d>C.Rk+80)continue;en.nk=N.id;try{en.damage(9999,en.pos);}catch(e){}}}catch(e){}
    if(typeof DEST!=='undefined')for(const en of DEST.list){if(en.dead||en.nk===N.id||!en.c)continue;const d=Math.hypot(en.c.x-N.x,en.c.z-N.z);if(d>=r1||d>C.Rk+30)continue;en.nk=N.id;en.nkS=1;N.dq.push(en);}
    try{for(const c of LIFE.cars){if(c.wreck||c.nk===N.id)continue;const p=c.g.position,d=Math.hypot(p.x-N.x,p.z-N.z);if(d>=r1||d>C.Rk+30)continue;c.nk=N.id;saltCarKill(c);NUKE.stat.dest++;}}catch(e){}
    try{if(typeof WATER!=='undefined')for(const b of WATER.boats){if(b.dead||b.nk===N.id)continue;const p=b.g.position,d=Math.hypot(p.x-N.x,p.z-N.z);if(d>=r1||d>C.Rk+30)continue;b.nk=N.id;saltBoatKill(b);NUKE.stat.dest++;}}catch(e){}
    try{if(typeof PPO!=='undefined'&&typeof ppoLost==='function'&&PPO.site&&!PPO.site.dead){const S=PPO.site,d=Math.hypot(S.x-N.x,S.z-N.z);if(d<r1&&d<C.Rk&&ppoLost(G,g=>nukeChar(g,.26,true))){N.ppo=1;NUKE.stat.dest++;}}}catch(e){}   // своя батарея ППО в колі руйнування — теж
    const air=(L,kill)=>{try{for(const h of L){if(!h||h.dead||h.gone||h.nk===N.id)continue;const p=h.pos,d=Math.hypot(p.x-N.x,p.y-N.y-200,p.z-N.z);if(d>=r1+150||d>C.Rk+120)continue;h.nk=N.id;kill(h);NUKE.stat.air++;}}catch(e){}};
    if(typeof HELE!=='undefined')air(HELE.list,h=>x42Hit(h,99999,h.pos,'nuke'));if(typeof HELM!=='undefined')air(HELM.list,h=>x42Hit(h,99999,h.pos,'nuke'));if(typeof HELC!=='undefined')air(HELC.list,h=>x42Hit(h,99999,h.pos,'nuke'));if(typeof AFLT!=='undefined')air(AFLT.list.slice(),h=>x42Hit(h,99999,h.pos,'nuke'));
    if(typeof SH!=='undefined')air(SH.list,s=>{s.hp=0;s.how='blast';});if(typeof WAR!=='undefined')air(WAR.msl.filter(m=>!m.own),m=>{m.hp=0;});
    if(typeof TREE2!=='undefined'&&TREE2.list.size&&SALT_FEAT.tree2!==false){let n=0;for(const it of TREE2.list){if(it.nk===N.id||it.gone)continue;const d=Math.hypot(it.x-N.x,it.z-N.z);if(d>=r1||d>C.Rw)continue;it.nk=N.id;if(!it.st){nukeTree(it,n>10);n++;}}}
  }
  /* гравець: хвиля доходить на будь-якій відстані (поштовх, гуркіт), опіки — лише в зоні */
  if(!N.hitP){const P=G.player,pp=P.pos,d=Math.hypot(pp.x-N.x,pp.z-N.z);if(d<r1){N.hitP=true;NUKE.stat.player++;try{P.addShake&&P.addShake(Math.max(.4,Math.min(3,2.8*(1-d/1800))));}catch(e){}
      try{sfx('bomb',null,Math.max(.4,1.6-d/1200),.42);warSnd('explosion_big',null,Math.max(.3,1.4-d/1300),.36);}catch(e){}SALT.lensDirt=Math.min(1,(SALT.lensDirt||0)+Math.max(0,.8-d/1500));
      if(d<C.Rb&&P.alive&&!P.invulnerable&&!SALT.god){const a=dmg(d,new T.Vector3(pp.x,pp.y+1.4,pp.z));if(a>3)try{P.damage(a,at);}catch(e){}}
      try{const F=SALT.fly;if(F&&F.on&&F.pos&&Math.hypot(F.pos.x-N.x,F.pos.z-N.z)<C.Rk){(SALT.rs||(SALT.rs={})).fire=true;saltFlyMsg('борт згорів у вибуху');}}catch(e){}}}
}
/* те, що з'явилось у колі руйнування після удару (ділянку зібрано пізніше): реквізит зникає, техніка й авто — вигорілі остови, гарнізон не стає */
function nukeSweep(G){
  const C=NUKE.cfg,T=G.THREE,now=LIFE.t,zone=(x,z)=>{for(const Z of NUKE.zones)if(now-Z.t>3&&Math.hypot(x-Z.x,z-Z.z)<C.Rk+20)return Z;return null;},live=(x,z)=>{for(const Z of NUKE.zones)if(now-Z.t<=3&&Math.hypot(x-Z.x,z-Z.z)<C.Rb)return true;return false;};
  if(typeof DEST!=='undefined'){let mob=null,n=0;
    for(const e of DEST.list){if(e.nkS||e.dead||!e.c)continue;if(live(e.c.x,e.c.z))continue;e.nkS=1;const Z=zone(e.c.x,e.c.z);if(!Z)continue;
      if(e.obj){if(!mob){mob=new Set();try{for(const v of WAR.veh)mob.add(v.e);}catch(_){}}if(mob.has(e))continue;}                    // колона, що заїхала в пустку, — жива
      try{if(e.obj||e.kind==='car'||e.kind==='armor'||e.wreck)nukeQuiet(G,()=>saltDestKill(e,new T.Vector3(Z.x,Z.y+3,Z.z),false));else nukeGone(e);NUKE.stat.quiet++;}catch(_){}
      if(++n>=40)break;}}
  {let n=0;SALT.chunks.forEach(ch=>{if(n>=2||ch.nkN==null||ch.pending||ch.objs.length===ch.nkN)return;n++;try{nukeChunk(ch,false);nukeLate(ch);}catch(_){}ch.nkN=ch.objs.length;});}   // на ділянці з'явилось нове вже після нашого будівника (пізні будівники) — доробляємо
  for(const b of LIFE.bots){if(b.nkS)continue;b.nkS=1;if(!b.alive||!b.fixed||b.side!=='enemy')continue;if(zone(b.pos.x,b.pos.z)){b.alive=false;b.dead=99;b.loot=1;try{if(b.m&&b.m.g)b.m.g.visible=false;}catch(_){}NUKE.stat.garr++;}}
  try{for(const c of LIFE.cars){if(c.nkS)continue;c.nkS=1;if(c.wreck)continue;const p=c.g.position;if(zone(p.x,p.z)&&Math.hypot(p.x-G.player.pos.x,p.z-G.player.pos.z)>40)nukeQuiet(G,()=>saltCarKill(c));}}catch(_){}
}
/* попіл у повітрі, коли камера в пустці */
function nukeAsh(G,dt){
  const cp=G.camera.position,q=NUKE.zones.length?nukeAt(cp.x,cp.z):null,on=!!q&&cp.y-saltH(cp.x,cp.z)<120;let A=NUKE.ash;
  if(!on){if(A&&A.visible)A.visible=false;return;}const T=G.THREE,n=SALT.lite||SALT.droneOnly?36:80,R=16;
  if(!A){const g=new T.BufferGeometry(),p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=(Math.random()-.5)*2*R;p[i*3+1]=(Math.random()-.5)*14;p[i*3+2]=(Math.random()-.5)*2*R;}g.setAttribute('position',new T.BufferAttribute(p,3));
    A=NUKE.ash=new T.Points(g,new T.PointsMaterial({color:0x8d8a84,size:.075,sizeAttenuation:true,transparent:true,opacity:.75,depthWrite:false}));A.frustumCulled=false;A.userData.noMerge=true;A.renderOrder=4;A.ph=0;G.scene.add(A);}
  A.visible=true;A.material.opacity=.75*q[0];A.ph+=dt;const p=A.geometry.attributes.position,a=p.array,big=Math.abs(cp.x-A.position.x)+Math.abs(cp.y-A.position.y)+Math.abs(cp.z-A.position.z)>12,dx=big?0:cp.x-A.position.x,dy=big?0:cp.y-A.position.y,dz=big?0:cp.z-A.position.z;A.position.copy(cp);
  for(let i=0;i<n;i++){let x=a[i*3]-dx+Math.sin(A.ph*.7+i)*dt*.5,y=a[i*3+1]-dy-dt*(.35+(i%5)*.07),z=a[i*3+2]-dz+Math.cos(A.ph*.6+i*1.7)*dt*.5;
    if(x>R)x-=2*R;else if(x<-R)x+=2*R;if(z>R)z-=2*R;else if(z<-R)z+=2*R;if(y<-7)y+=14;else if(y>7)y-=14;a[i*3]=x;a[i*3+1]=y;a[i*3+2]=z;}p.needsUpdate=true;
}
function nukeStep(G,dt){
  if(typeof LIFE==='undefined'||typeof WAR==='undefined')return;const C=NUKE.cfg;NUKE.amb=SALT.tod==='night'?.38:SALT.tod==='evening'?.72:1;
  for(let i=NUKE.act.length-1;i>=0;i--){const N=NUKE.act[i],r0=N.r;N.t+=dt;N.r=N.t*C.c;
    try{nukeCloud(G,N,dt);}catch(e){saltFeatFail('nuke',e);nukeEnd(G,N);NUKE.act.splice(i,1);continue;}
    if(NUKE.el){const k=N.fl*(N.t<.3?1:Math.exp(-(N.t-.3)/(1.1+2.2*N.fl)));NUKE.el.style.opacity=k<.004?'0':k.toFixed(3);}
    if(r0<C.Rb+400||(!N.hitP&&r0<9000))try{nukeHit(G,N,r0,N.r);}catch(e){saltFeatFail('nuke',e);}
    if(N.dq.length){const at=new G.THREE.Vector3(N.x,N.y+3,N.z),pp=G.player.pos;                                      // з уламками й вибухами — лише кілька найближчих до гравця; решта зникає тихо (спалах усе одно сліпить)
      for(let k=0;k<6&&N.dq.length;k++){const en=N.dq.shift();try{if(en.dead)continue;const loud=N.loud<10&&Math.hypot(en.c.x-pp.x,en.c.z-pp.z)<140,veh=!!(en.obj||en.kind==='car'||en.kind==='armor'||en.wreck);
          if(loud){N.loud++;saltDestKill(en,at,true);k+=2;}else if(veh)nukeQuiet(G,()=>saltDestKill(en,at,false));else nukeGone(en);NUKE.stat.dest++;}catch(e){}}}
    while(N.chQ&&N.chQ.length&&N.chQ[0][0]<N.r+SALT.CH){const ch=N.chQ.shift()[1];if(SALT.chunks.get(saltChunkKey(ch.ix,ch.iz))!==ch)continue;try{nukeChunk(ch,true);}catch(e){}
      ch.dv=-1;NUKE.stat.regen++;}                                                // ділянку перезбере штатний порядок (найближчі до гравця — першими): руїни, обвуглене, колайдери
    if(!N.crater&&N.t>1.2){N.crater=true;try{const n0=(WAR.craters||[]).length;warCrater(new G.THREE.Vector3(N.x,N.y,N.z),34);if(WAR.craters&&WAR.craters.length>n0)N.cr=WAR.craters.pop();}catch(e){}   // вирва лишається до кінця бою (не в спільному ліку вирв)
      try{if(typeof vfxBlast==='function'&&SALT_FEAT.vfx)vfxBlast(new G.THREE.Vector3(N.x,N.y+.2,N.z),60,'ball');}catch(e){}}
    if(!N.said&&N.t>3.5){N.said=1;try{warRadio('Центр: ядерний удар по точці. У зону зараження не заходити — фонить.'+(N.ppo?' Батарею ППО накрило — втрачена.':''),N.ppo?5.2:4.2);}catch(e){}}
    if(N.snd<2&&N.hitP&&N.t>N.d0/C.c+.7+N.snd*1.1){N.snd++;try{warSnd('explosion_big',null,.8-N.snd*.25,.3);}catch(e){}}
    if(N.t>C.life){nukeEnd(G,N);NUKE.act.splice(i,1);}}
  if(!NUKE.act.length&&NUKE.el&&NUKE.el.style.opacity!=='0')NUKE.el.style.opacity='0';
  if(!NUKE.zones.length)return;
  if((NUKE.swT-=dt)<=0){NUKE.swT=.6;try{nukeSweep(G);}catch(e){saltFeatFail('nuke',e);}}
  try{nukeAsh(G,dt);}catch(e){}
  /* радіація в центрі */
  if((NUKE.radT-=dt)<=0){NUKE.radT=.5;const P=G.player,pp=P.pos;let hot=false;for(const Z of NUKE.zones)if(LIFE.t-Z.t<C.radT&&LIFE.t-Z.t>6&&Math.hypot(pp.x-Z.x,pp.z-Z.z)<C.radR)hot=true;
    if(hot&&P.alive&&!SALT.fly.on){NUKE.stat.rad++;try{if(Math.random()<.7)sfx('wh',null,.25,2.4+Math.random());}catch(e){}if(LIFE.t-NUKE.radM>5){NUKE.radM=LIFE.t;try{saltFlyMsg('радіація — виходь із зони');}catch(e){}}
      if(!P.invulnerable&&!SALT.god)try{P.damage(C.rad*.5);}catch(e){}}}
}
function nukeInit(G){nukeWrap();document.documentElement.classList.add('nuke');}
x43Mod('nuke',nukeInit,nukeStep);
