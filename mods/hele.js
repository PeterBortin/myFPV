/* ===== 1143: ворожий ударний гелікоптер (прапорець SALT_FEAT.hele) =====
   Корпус — та сама запечена модель (Black Hawk), перефарбована кодом: темний сіро-зелений із попелястими плямами, без написів; на хвості —
   маленький триколор. Додано кодом: крила з двома блоками некерованих ракет з кожного боку.
   Поведінка: раз на 3–5 хв (не раніше третьої хвилини гри) заходить здалеку на 70–90 м над землею. Обирає ціль: наш борт на землі, наша машина,
   позиція відділення, схрон, сам гравець. З 650–450 м дає залп із 8 некерованих ракет (розкид ~18 м), проходить над ціллю, відвертає з пастками,
   розвертається — і так 2–3 заходи, потім іде. Радіо попереджає про появу й кожен захід.
   Його можна збити всім: кулі, кулемет машини, РПГ, FPV-таран, наші бійці з землі й ПЗРК, ракети нашого гелікоптера й винищувача.
   Береться в захват, як інші цілі (підпис «гелікоптер»). Вимкнути: ?off=hele. */
const HELE={list:[],spawnT:200+Math.random()*90,mats:null,kit:null,stat:{spawn:0,run:0,rockets:0,down:0,left:0}};
function heleMats(T){
  if(HELE.mats)return HELE.mats;const S=o=>new T.MeshStandardMaterial(o);
  return HELE.mats=[S({map:helmCamo(T,['#4a5148','#73735f','#2e352f','#1f2320'],51977),vertexColors:true,roughness:.8,metalness:.14}),S({color:0x0d1316,roughness:.1,metalness:.78}),S({color:0x191a19,roughness:.62,metalness:.4}),
    S({color:0x343a33,roughness:.58,metalness:.32}),S({color:0x202325,roughness:.55,metalness:.3}),S({color:0x2c2f31,roughness:.42,metalness:.58}),S({color:0x3d4239,roughness:.7,metalness:.2})];
}
function heleDress(T,h){
  const K=HELE.kit||(HELE.kit=(()=>{const k={};k.wing=new T.BoxGeometry(2,.08,.7);k.pod=new T.CylinderGeometry(.21,.21,1.7,14).rotateX(Math.PI/2);k.nose=new T.CylinderGeometry(.21,.16,.22,14).rotateX(Math.PI/2);k.cap=new T.CircleGeometry(.19,14);
      k.m=new T.MeshStandardMaterial({color:0x3a4038,roughness:.7,metalness:.25});k.mp=new T.MeshStandardMaterial({color:0x5a5f56,roughness:.5,metalness:.4});
      const pc=document.createElement('canvas');pc.width=pc.height=64;const x=pc.getContext('2d');x.fillStyle='#17181a';x.fillRect(0,0,64,64);x.fillStyle='#050505';for(let r=0;r<3;r++){const n=r?r*6:1;for(let i=0;i<n;i++){const a=i/n*6.283,R=r*10;x.beginPath();x.arc(32+Math.cos(a)*R,32+Math.sin(a)*R,3.6,0,6.283);x.fill();}}
      k.mc=new T.MeshStandardMaterial({map:x42Tex(T,pc),roughness:.6,metalness:.3});
      const fc=document.createElement('canvas');fc.width=48;fc.height=30;const f=fc.getContext('2d');f.fillStyle='#e8e8e8';f.fillRect(0,0,48,10);f.fillStyle='#2146a0';f.fillRect(0,10,48,10);f.fillStyle='#b8242c';f.fillRect(0,20,48,10);
      k.flag=new T.PlaneGeometry(.5,.31);k.mf=new T.MeshStandardMaterial({map:x42Tex(T,fc),roughness:.7});return k;})()),g=h.M.g;h.tubes=[];
  for(const s of [-1,1]){const w=new T.Mesh(K.wing,K.m);w.position.set(s*1.95,2.02,-.3);w.rotation.z=s*.12;w.castShadow=true;g.add(w);
    for(const o of [.45,-.32]){const x=s*(2.25+o),p=new T.Mesh(K.pod,K.mp);p.position.set(x,1.66,-.2);p.castShadow=true;g.add(p);const n=new T.Mesh(K.nose,K.mp);n.position.set(x,1.66,.76);g.add(n);const c=new T.Mesh(K.cap,K.mc);c.position.set(x,1.66,.872);g.add(c);h.tubes.push([x,1.66,.95]);}
    const f=new T.Mesh(K.flag,K.mf);f.position.set(s*.806,1.14,-5.3);f.rotation.y=s*Math.PI/2;g.add(f);}
}
function heleMake(G,pos,yaw){
  const T=G.THREE,h=x42HeliNew(G,'bh',heleMats(T),pos,yaw,{hp:700,spd:62,boxes:HELM_BOX});if(!h)return null;heleDress(T,h);h.side='enemy';h.colsDef=HELM_COLS;h.spin=20;h.runs=2+((Math.random()*2)|0);h.agl=70+Math.random()*20;h.st='in';h.rt=0;
  h.onDown=()=>{HELE.stat.down++;try{warRadio('Ворожий гелікоптер збито!',3.2);sfx('taskOk',null,.6,1.1);}catch(e){}};
  h.onManpad=()=>{h.brk=X43.t;};
  HELE.list.push(h);HELE.stat.spawn++;return h;
}
/* куди бити: наш борт на землі, наша машина, позиція відділення, схрон, гравець */
function heleTarget(G,h){
  const P=G.player.pos,C=[];
  try{if(typeof HELM!=='undefined')for(const m of HELM.list)if(m.land&&m.land.st==='ground'&&!m.dead)C.push({x:m.pos.x,z:m.pos.z,w:5,n:'борт на землі'});}catch(e){}
  try{if(typeof DRV!=='undefined')for(const c of DRV.list)if(c.own&&!c.e.dead&&Math.hypot(c.x-P.x,c.z-P.z)<500)C.push({x:c.x,z:c.z,w:c===DRV.cur?2:4,n:'наша машина'});}catch(e){}
  try{let sx=0,sz=0,n=0;for(const b of LIFE.bots)if(b.alive&&b.side==='zsu'&&!b.inCar){sx+=b.pos.x;sz+=b.pos.z;n++;}if(n)C.push({x:sx/n,z:sz/n,w:3,n:'відділення'});}catch(e){}
  try{if(typeof SUP!=='undefined')for(const b of SUP.list)if(!b.used&&Math.hypot(b.x-P.x,b.z-P.z)<400){C.push({x:b.x,z:b.z,w:1.5,n:'схрон'});break;}}catch(e){}
  if(!(typeof x43Busy==='function'&&x43Busy()))C.push({x:P.x+(Math.random()-.5)*14,z:P.z+(Math.random()-.5)*14,w:2,n:'гравець'});
  let tot=0;for(const c of C)tot+=c.w;let r=Math.random()*tot;for(const c of C){r-=c.w;if(r<=0)return c;}return C[0]||{x:P.x,z:P.z};
}
function heleInit(G){
  try{if(typeof x42Hooks==='function')x42Hooks(G);}catch(e){}                                                  // влучання куль і вибухів по корпусу — навіть коли наші гелікоптери вимкнено (?off=helm,helc)
  try{(X42.wx||(X42.wx=[])).push(()=>x43On('hele')&&heleMats(G.THREE),()=>x43On('helx')&&helxGlow(G.THREE),()=>x43On('jet2')&&jet2Buf(),()=>x43On('jet2')&&jet2Ready()&&!JET2.fin&&jet2Fin());}catch(e){}   // фарбу ворожого борта, спалах і гул літака готуємо заздалегідь, а не в мить появи
  try{if(typeof WAR_LBL!=='undefined')WAR_LBL.heli='гелікоптер';}catch(e){}
  if(typeof warTargets==='function'){const o=warTargets;warTargets=function(G2){const out=o.apply(this,arguments);try{if(SALT_FEAT.hele!==false)for(const h of HELE.list)if(!h.dead&&!h.gone&&h.st!=='down')out.push({ref:h,kind:'heli',h:4,w:16,c:()=>WAR._c.set(h.pos.x,h.pos.y+2,h.pos.z)});}catch(e){}return out;};}
  try{(HELM.tsrc||(HELM.tsrc=[])).push(()=>{const L=[];for(const h of HELE.list)if(!h.dead&&!h.gone&&h.st!=='down')L.push(h._tg||(h._tg=helxHeliTarget(h,'Борт: ворожий гелікоптер — пуск!')));return L;});}catch(e){}
}
function heleStep(G,dt){
  if(!X42.data){x42Load();return;}const T=G.THREE,ref=typeof warRef==='function'?warRef():G.player.pos;helxCore(G,dt);
  if(!HELE.list.length&&(HELE.spawnT-=dt)<=0&&typeof WAR!=='undefined'&&SALT_FEAT.war!==false){HELE.spawnT=(190+Math.random()*130)*(SALT.lite?1.4:1);
    const a=Math.random()*6.283,d=1800,x=ref.x+Math.cos(a)*d,z=ref.z+Math.sin(a)*d,y=Math.max(saltH(x,z),saltH(ref.x,ref.z))+90;
    if(heleMake(G,new T.Vector3(x,y,z),Math.atan2(ref.x-x,ref.z-z)))try{const dir=typeof shCompass==='function'?shCompass(Math.cos(a),Math.sin(a)):'';warRadio('Увага! Ворожий гелікоптер'+(dir?' з '+dir:'')+' — в укриття!',4);sfx('alert',null,.7,1);}catch(e){}}
  for(let i=HELE.list.length-1;i>=0;i--){const h=HELE.list[i];
    if(h.gone){HELE.list.splice(i,1);continue;}
    if(h.dead){if((h.wreckT-=dt)<=0)x42HeliDrop(G,h);continue;}
    if(h.st==='down'){x42HeliFall(G,h,dt);x42Snd(h,G);continue;}
    heleFly(G,h,dt,ref);if(!h.gone){x42HeliSpin(h,dt,20);x42Snd(h,G);}}
}
function heleFly(G,h,dt,ref){
  h.t+=dt;const p=h.pos,vd=h.vd,T=G.THREE;let agl=h.agl,amax=6;
  if(h.st==='in'||h.st==='turn'){if(!h.tg||h.st==='in'&&!h.tgT){h.tg=heleTarget(G,h);h.tgT=1;}
    const dx=h.tg.x-p.x,dz=h.tg.z-p.z,d=Math.hypot(dx,dz)||1;vd.set(dx/d*62,0,dz/d*62);
    if(h.st==='turn'){h.rt-=dt;if(h.rt>0){vd.set(h.ex*60,0,h.ez*60);agl=h.agl+50;}else{h.st='in';h.tgT=0;h.tg=null;return heleFly(G,h,0,ref);}}
    else{const off=Math.abs(((Math.atan2(dx,dz)-h.yaw+9.4248)%6.2832)-3.1416);
      if(d<700&&!h.said){h.said=true;try{warRadio('Ворожий гелікоптер заходить на '+(h.tg.n||'нас')+'!',3);}catch(e){}}
      if(d<620&&d>330&&off<.22){h.st='fire';h.ft=0;h.fk=0;HELE.stat.run++;}
      else if(d<300){h.st='pass';h.rt=2;}}}
  else if(h.st==='fire'){const dx=h.tg.x-p.x,dz=h.tg.z-p.z,d=Math.hypot(dx,dz)||1;vd.set(dx/d*58,0,dz/d*58);h.ft-=dt;
    if(h.ft<=0&&h.fk<8){h.ft=.11;const tb=h.tubes[h.fk%h.tubes.length];h.fk++;HELE.stat.rockets++;h.M.g.updateMatrixWorld(true);
      const s=new T.Vector3(tb[0],tb[1],tb[2]).applyMatrix4(h.M.g.matrixWorld),ax=h.tg.x+(Math.random()-.5)*20,az=h.tg.z+(Math.random()-.5)*20,aim=new T.Vector3(ax,saltH(ax,az)+.4,az);
      try{helxRocket(G,s,aim,null,'nar','enemy',h.vel);}catch(e){}}
    if(h.fk>=8){h.st='pass';h.rt=1.6;}}
  else if(h.st==='pass'){h.rt-=dt;const fx=Math.sin(h.yaw),fz=Math.cos(h.yaw);vd.set(fx*62,0,fz*62);
    if(h.rt<=0){h.runs--;h.said=false;if(h.runs<=0){h.st='out';h.ex=fx;h.ez=fz;try{warRadio('Ворожий гелікоптер відходить.',2.6);}catch(e){}}
      else{const sd=Math.random()<.5?1:-1,a=h.yaw+sd*(1.9+Math.random()*.6);h.ex=Math.sin(a);h.ez=Math.cos(a);h.st='turn';h.rt=13+Math.random()*5;try{if(typeof helxFlares==='function')helxFlares(G,h,6);}catch(e){}}}}
  else if(h.st==='out'){vd.set(h.ex*64,0,h.ez*64);agl=170;if(Math.hypot(p.x-ref.x,p.z-ref.z)>2600){HELE.stat.left++;x42HeliDrop(G,h);return;}}
  if(h.brk&&X43.t-h.brk<4){const fx=Math.sin(h.yaw+1.2),fz=Math.cos(h.yaw+1.2);vd.set(fx*64,0,fz*64);agl+=30;amax=8;}
  const fl=x42FloorC(h,dt||.016);vd.y=Math.max(-6,Math.min(8,(fl+agl-p.y)*.4));if(dt>0)x42HeliFly(h,dt,amax,3.2);
}
function x43Busy(){return !!(SALT.fly&&SALT.fly.on)&&!SALT.droneOnly;}
x43Mod('hele',heleInit,heleStep);
