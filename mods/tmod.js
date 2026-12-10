/* ===== 1149: моделі користувача з архівів tater-aircraft і tater-models — сховище й збирач (прапорець SALT_FEAT.tmod) =====
   Запит: «Опрацюй моделі, задай їм механіки (базування на аеродромах, зліт/посадка, проліт, атаки) в залежності від типу судна».
   Тут — лише самі моделі; механіки — у модулях abase (стоянки), aflt (зліт, посадка, проліт), aatk (атаки), tveh (наземна техніка).
   · Літаки з текстурою (Boeing 747-400, Cessna 172RG, F-16C, A-10C): спрощені tools/bake49.py (78–96 тис. трикутників → 20–30 тис.), ліврея — атлас без написів,
     бортових номерів і чужих емблем (tools/liv49.py); рухомі частини — окремими вузлами на своїх шарнірах: шасі (прибирається), гвинт, вентилятори двигунів,
     закрилки, керма, стабілізатори, інтерцептори. Скло — темне.
   · МіГ-29, Су-25, Мі-24 і п'ять машин (Т-72Б, БМП-2, БТР-80, Урал-4320, ЗСУ-23-4) в архіві — прості сітки з кольором вершин. Щоб вони не були «низькополігональними»,
     bake49 їх доробляє: зварює, згладжує підрозбиттям зі збереженням гострих ребер, рахує нормалі зі зламом, додає шасі й деталі; у грі поверх кольору — фактура фарби.
   · Дані — чотири окремі файли за групами: assets/tat_own.js (F-16, A-10), tat_civ.js (Boeing 747, Cessna 172), tat_foe.js (МіГ-29, Су-25, Мі-24), tat_veh.js (машини);
     вантажаться у фоні, коли комусь знадобились (tmodNeed / tmodLoad). Після завантаження — прогрів по одній справі за крок (сітки, матеріали), щоб у мить появи борта гра не смикалась.
   · Тут же — таблиця типів ATYPE: чиє судно, клас, міцність, місце на стоянці, потрібна смуга, швидкості (відрив, крейсерська, глісада), розгін і гальмування, перевантаження, висоти прольоту.
   Простір моделі літака: ніс у +z, низ коліс y = 0, вісь основного шасі z = 0. Машини — ніс у +x. Ліцензія моделей — MIT (assets/LICENSE-tater-MIT.txt).
   Нічого наявного не обгортає й не заміняє. Вимкнути: ?off=tmod (тоді вимикаються й модулі, що без моделей не працюють). */
const TMOD={data:{},m:{},v:{},texSrc:{},want:{},err:{},tex:{},mat:{},st:{},wq:[],wn:{},wT:0,det:{},t:0,
  grp:{f16:'own',a10:'own',b747:'civ',c172:'civ',mig29:'foe',su25:'foe',mi24:'foe'},
  stat:{load:0,geo:0,tex:0,made:0,stat:0,veh:0,ms:0,warm:0,warmPk:0}};
function tmodOn(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.tmod!==false;}
/* дані приходять окремими файлами за групами: own (F-16, A-10), civ (Boeing 747, Cessna 172), foe (МіГ-29, Су-25, Мі-24), veh (п'ять машин) */
function tatAddData(g,D){
  TMOD.data[g]=D;TMOD.stat.load++;if(g==='veh'){for(const k in D.m)TMOD.v[k]=D.m[k];}else{for(const k in D.m)TMOD.m[k]=D.m[k];if(D.tex)for(const k in D.tex)TMOD.texSrc[k]=D.tex[k];}
  /* прогрів: сітки й матеріали готуємо по одній справі за крок, щоб поява борта не давала ривка */
  const T=typeof SALT!=='undefined'&&SALT.G&&SALT.G.THREE||(typeof window!=='undefined'&&window.THREE);if(!T)return;const Q=(l,f)=>{TMOD.wq.push({g:g,l:l,f:f});TMOD.wn[g]=(TMOD.wn[g]||0)+1;};
  if(g==='veh'){for(const k in D.m){const M=D.m[k];Q(k+':mat',()=>tmodMats(T,M,'v_'+k));Q(k+':hull',()=>{M.hull._g=M.hull._g||tmodGeo(T,M.hull);});Q(k+':tur',()=>{if(M.tur)M.tur.geo._g=M.tur.geo._g||tmodGeo(T,M.tur.geo);for(const W of M.wh||[])W.geo._g=W.geo._g||tmodGeo(T,W.geo);});}}
  else for(const k in D.m){const M=D.m[k];Q(k+':mat',()=>tmodMats(T,M,k));for(const c in M.body)Q(k+':'+c,()=>{M.body[c]._g=M.body[c]._g||tmodGeo(T,M.body[c]);});
    Q(k+':parts',()=>{for(const p of M.parts)for(const c in p.geo)p.geo[c]._g=p.geo[c]._g||tmodGeo(T,p.geo[c]);});for(const c of ['paint','parts','glass'])Q(k+':st-'+c,()=>tmodStaticGeo(T,k,c));}
}
function tmodLoad(g){
  if(TMOD.data[g]||TMOD.want[g]||typeof document==='undefined'||!tmodOn())return;TMOD.want[g]=true;const s=document.createElement('script');s.src='assets/tat_'+g+'.js';s.async=true;
  s.onerror=()=>{TMOD.err[g]=true;console.warn('tmod: не вантажаться моделі «'+g+'»');};document.head.appendChild(s);
}
function tmodHas(id){return !!TMOD.m[id];}
function tmodHasV(id){return !!TMOD.v[id];}
/* тип готовий до появи: дані прийшли й прогрів його групи закінчився (інакше розпаковка сіток упала б на мить появи — ривок) */
function tmodNeed(id){const g=TMOD.grp[id];if(g&&!TMOD.data[g])tmodLoad(g);return !!TMOD.m[id]&&!(TMOD.wn[g]>0);}
function tmodReadyV(){return !!TMOD.data.veh&&!(TMOD.wn.veh>0);}
function tmodInit(G){}
function tmodStep(G,dt){
  TMOD.t+=dt;if(!TMOD.wq.length||(TMOD.wT-=dt)>0)return;TMOD.wT=.25;const q=TMOD.wq.shift(),t0=performance.now();try{q.f();}catch(e){console.warn('tmod warm',e);}TMOD.wn[q.g]--;const wms=performance.now()-t0;if(wms>15)(TMOD.stat.slow||(TMOD.stat.slow=[])).push(q.l+' '+wms.toFixed(0));const ms=performance.now()-t0;TMOD.stat.warm++;if(ms>TMOD.stat.warmPk)TMOD.stat.warmPk=+ms.toFixed(1);
}
/* типи суден: чиє, клас, розміри й льотні дані (метри, м/с, радіани). На цю таблицю спираються стоянки (abase), польоти (aflt) й атаки (aatk).
   r — радіус місця на стоянці; fr — радіус фюзеляжу (колайдер); rwy — найкоротша смуга, з якої тип працює; vr — швидкість відриву; vc — крейсерська; va — на глісаді;
   acc/brk — розгін і гальмування на смузі; vt — руління; g — перевантаження у віражі; cl — кут набору; rot — кут тангажу на відриві; alt — висоти прольоту над землею. */
const ATYPE={
  b747:{n:'Боїнг 747',nm:'пасажирський лайнер',cls:'liner',side:'civ',r:37,fr:3.3,hp:2400,rwy:1700,vr:80,vc:125,vmax:230,va:76,acc:2.3,brk:2.4,vt:9,g:1.5,cl:.13,rot:.2,alt:[900,1250],fl:.16,sn:{k:.7,g:3,ref:260}},
  c172:{n:'Сессна 172',nm:'легкий літак',cls:'light',side:'civ',r:7.5,fr:.7,hp:110,rwy:300,vr:29,vc:50,vmax:60,va:33,acc:2.1,brk:2.6,vt:7,g:2.4,cl:.1,rot:.12,alt:[220,360],fl:.4,sn:{prop:1,k:1,g:1.15,ref:60}},
  f16:{n:'F-16',nm:'винищувач',cls:'fighter',side:'own',r:9,fr:.9,hp:420,rwy:600,vr:76,vc:190,vmax:260,va:72,acc:9.5,brk:4.6,vt:11,g:7.5,cl:.36,rot:.22,alt:[450,800],fl:.3,sn:{k:1.05,g:2.4,ref:140}},
  a10:{n:'A-10',nm:'штурмовик',cls:'attack',side:'own',r:10.5,fr:.9,hp:720,rwy:600,vr:64,vc:135,vmax:180,va:62,acc:5.2,brk:4,vt:10,g:5,cl:.2,rot:.17,alt:[130,220],fl:.35,sn:{k:.86,g:2.2,ref:130}},
  mig29:{n:'МіГ-29',nm:'винищувач',cls:'fighter',side:'enemy',r:9.5,fr:1.2,hp:420,rwy:600,vr:78,vc:195,vmax:265,va:74,acc:9.5,brk:4.4,vt:11,g:7.5,cl:.36,rot:.22,alt:[450,800],sn:{k:.98,g:2.5,ref:145}},
  su25:{n:'Су-25',nm:'штурмовик',cls:'attack',side:'enemy',r:9.8,fr:.9,hp:640,rwy:600,vr:66,vc:140,vmax:190,va:64,acc:5.6,brk:4,vt:10,g:5.2,cl:.2,rot:.17,alt:[120,200],sn:{k:.9,g:2.3,ref:130}},
  mi24:{n:'Мі-24',nm:'ударний гелікоптер',cls:'heli',side:'enemy',r:10.5,fr:1.1,hp:760,rwy:0,vc:62,alt:[55,85]}
};
function tmodBin(s,C){const b=atob(s),n=b.length,u=new Uint8Array(n);for(let i=0;i<n;i++)u[i]=b.charCodeAt(i);return new C(u.buffer);}
/* запечена сітка: позиції Uint16, нормалі Int8, [UV Uint16], [колір Uint8, sRGB → лінійний], індекси */
function tmodGeo(T,D){
  const n=D.n,q=tmodBin(D.p,Uint16Array),nq=tmodBin(D.nm,Int8Array),ix=tmodBin(D.ix,D.i32?Uint32Array:Uint16Array),P=new Float32Array(n*3),N=new Float32Array(n*3);
  for(let i=0;i<n;i++)for(let k=0;k<3;k++){P[i*3+k]=D.lo[k]+q[i*3+k]/65535*(D.hi[k]-D.lo[k]);N[i*3+k]=nq[i*3+k]/127;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));
  if(D.uv){const u=tmodBin(D.uv,Uint16Array),U=new Float32Array(n*2);for(let i=0;i<n;i++){U[i*2]=D.ulo[0]+u[i*2]/65535*(D.uhi[0]-D.ulo[0]);U[i*2+1]=D.ulo[1]+u[i*2+1]/65535*(D.uhi[1]-D.ulo[1]);}g.setAttribute('uv',new T.BufferAttribute(U,2));}
  if(D.c){const c=tmodBin(D.c,Uint8Array),C=new Float32Array(n*3);for(let i=0;i<n*3;i++)C[i]=Math.pow(c[i]/255,2.2);g.setAttribute('color',new T.BufferAttribute(C,3));}
  g.setIndex(new T.BufferAttribute(ix,1));g.computeBoundingSphere();TMOD.stat.geo++;return g;
}
/* ліврея: картинка з даних; на слабких пристроях — удвічі менша */
function tmodTex(T,key){
  if(TMOD.tex[key])return TMOD.tex[key];const src=TMOD.texSrc[key];if(!src)return null;const t=new T.Texture();t.flipY=false;try{t.colorSpace=T.SRGBColorSpace;}catch(e){}try{t.anisotropy=4;}catch(e){}
  const im=new Image();im.onload=()=>{try{const lite=typeof SALT!=='undefined'&&(SALT.lite||SALT.mob);if(lite&&Math.max(im.width,im.height)>1024){const c=document.createElement('canvas');c.width=im.width>>1;c.height=im.height>>1;c.getContext('2d').drawImage(im,0,0,c.width,c.height);t.image=c;}else t.image=im;t.needsUpdate=true;}catch(e){}};
  im.src=src;TMOD.stat.tex++;return TMOD.tex[key]=t;
}
/* фактура фарби для моделей із кольором вершин (сіра, множиться на колір): стики листів, заклепки, потьоки, подряпини; kind: 'air' | 'veh' */
function tmodDetail(T,kind){
  if(TMOD.det[kind])return TMOD.det[kind];const S=512,PX=256,c=document.createElement('canvas');c.width=c.height=PX;const x=c.getContext('2d');x.scale(PX/S,PX/S);   // малюємо в 512 одиницях на полотні 256 px — учетверо менше роботи, а на 2,4 м повтору цього досить
  let sd=kind==='air'?913:377;const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  x.fillStyle=kind==='air'?'#e6e6e6':'#dcdcdc';x.fillRect(0,0,S,S);
  for(let i=0;i<260;i++){const a=R()*(kind==='air'?.07:.04);x.fillStyle=R()<.5?'rgba(0,0,0,'+a+')':'rgba(255,255,255,'+a*.8+')';const w=20+R()*90,h=20+R()*90;x.fillRect(R()*S-w/2,R()*S-h/2,w,h);}            // нерівний тон
  const im=x.getImageData(0,0,PX,PX),d=im.data;for(let i=0;i<d.length;i+=4){const n=(R()-.5)*(kind==='air'?10:18);d[i]+=n;d[i+1]+=n;d[i+2]+=n;}x.putImageData(im,0,0);                       // зерно
  const step=kind==='air'?S/4:S/2;x.lineWidth=2;
  for(let k=0;k<S;k+=step){x.strokeStyle='rgba(0,0,0,.34)';x.beginPath();x.moveTo(k+1,0);x.lineTo(k+1,S);x.moveTo(0,k+1);x.lineTo(S,k+1);x.stroke();
    x.strokeStyle='rgba(255,255,255,.2)';x.beginPath();x.moveTo(k+3,0);x.lineTo(k+3,S);x.moveTo(0,k+3);x.lineTo(S,k+3);x.stroke();
    x.fillStyle='rgba(0,0,0,.3)';for(let q=6;q<S;q+=kind==='air'?10:16){x.fillRect(k+5,q,2.4,2.4);x.fillRect(q,k+5,2.4,2.4);x.fillRect(k-6,q,2.4,2.4);x.fillRect(q,k-6,2.4,2.4);}}       // стики й заклепки
  for(let i=0;i<(kind==='air'?10:5);i++){const px=R()*S,py=R()*S,w=24+R()*50,h=16+R()*34;x.strokeStyle='rgba(0,0,0,.26)';x.strokeRect(px,py,w,h);x.fillStyle='rgba(0,0,0,.28)';for(const q of [[px+3,py+3],[px+w-4,py+3],[px+3,py+h-4],[px+w-4,py+h-4]])x.fillRect(q[0],q[1],1.6,1.6);}   // лючки
  for(let i=0;i<(kind==='air'?26:44);i++){const px=R()*S,py=R()*S,l=18+R()*(kind==='air'?60:90),g=x.createLinearGradient(px,py,px,py+l);g.addColorStop(0,'rgba(0,0,0,'+(.1+R()*.12)+')');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(px,py,1.5+R()*3.5,l);}   // потьоки
  x.strokeStyle='rgba(255,255,255,.16)';for(let i=0;i<(kind==='air'?40:90);i++){const px=R()*S,py=R()*S,a=R()*6.283,l=3+R()*14;x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);x.stroke();}                 // подряпини
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;try{t.colorSpace=T.SRGBColorSpace;}catch(e){}try{t.anisotropy=4;}catch(e){}return TMOD.det[kind]=t;
}
/* матеріали типу: paint — ліврея, parts — колір вершин, glass — темне скло */
function tmodMats(T,M,id){
  if(TMOD.mat[id])return TMOD.mat[id];const m=M.mat,o={};
  if(M.tex)o.paint=new T.MeshStandardMaterial({map:tmodTex(T,M.tex),roughness:m.paint.r,metalness:m.paint.m});
  o.parts=new T.MeshStandardMaterial({vertexColors:true,roughness:m.parts.r,metalness:m.parts.m});if(m.parts.det)o.parts.map=tmodDetail(T,m.parts.det);
  if(m.glass)o.glass=new T.MeshStandardMaterial({color:new T.Color(m.glass.c[0],m.glass.c[1],m.glass.c[2]),transparent:m.glass.o<.99,opacity:m.glass.o,roughness:m.glass.r,metalness:m.glass.m,depthWrite:m.glass.o>=.99});
  for(const k in o)o[k].name='tat-'+id+'-'+k;return TMOD.mat[id]=o;
}
function tmodPart(T,G,mats,into,shadow){for(const k of ['paint','parts','glass']){if(!G[k])continue;const g=G[k]._g||(G[k]._g=tmodGeo(T,G[k])),q=new T.Mesh(g,mats[k]);q.castShadow=shadow&&k!=='glass';q.receiveShadow=k!=='glass';if(k==='glass')q.renderOrder=2;into.add(q);}}
/* борт із рухомими частинами. Повертає {g, id, M, part:{ключ:{g,ax,t,a,hide}}, lists…}; g.rotation.order='YXZ' */
function tmodAir(T,id){
  const M=TMOD.m[id];if(!M)return null;const t0=typeof performance!=='undefined'?performance.now():0,mats=tmodMats(T,M,id),g=new T.Group();g.rotation.order='YXZ';g.userData.noMerge=true;
  const body=new T.Group();g.add(body);tmodPart(T,M.body,mats,body,true);
  const A={g:g,body:body,id:id,M:M,part:{},gear:[],spin:[],flap:[],elev:[],rud:[],stab:[],spoil:[],gk:0,sa:0};
  for(const p of M.parts){const q=new T.Group();q.position.set(p.pv[0],p.pv[1],p.pv[2]);tmodPart(T,p.geo,mats,q,p.t==='gear');g.add(q);const e={g:q,ax:new T.Vector3(p.ax[0],p.ax[1],p.ax[2]),t:p.t,a:p.a||0,hide:!!p.hide,k:p.k};A.part[p.k]=e;(A[p.t]||(A[p.t]=[])).push(e);}
  TMOD.stat.made++;if(t0)TMOD.stat.ms=Math.max(TMOD.stat.ms,performance.now()-t0);return A;
}
/* шасі: k = 0 випущене … 1 прибране */
function tmodGear(A,k){A.gk=k;for(const e of A.gear){e.g.quaternion.setFromAxisAngle(e.ax,e.a*k);e.g.visible=!(e.hide&&k>.985);}}
/* гвинт і вентилятори: кут накопичується */
function tmodSpin(A,dt,w){A.sa=(A.sa+w*dt)%6.2832;for(const e of A.spin)e.g.quaternion.setFromAxisAngle(e.ax,A.sa);}
/* керма (радіани; додатний кут — задня кромка вниз / ліворуч): закрилки, руль висоти чи стабілізатор, руль напряму, інтерцептори */
function tmodSurf(A,o){
  if(o.flap!=null)for(const e of A.flap)e.g.quaternion.setFromAxisAngle(e.ax,-o.flap);
  if(o.elev!=null){for(const e of A.elev)e.g.quaternion.setFromAxisAngle(e.ax,-o.elev);for(const e of A.stab)e.g.quaternion.setFromAxisAngle(e.ax,-o.elev+(o.roll||0)*(e.g.position.x>0?1:-1));}
  if(o.rud!=null)for(const e of A.rud)e.g.quaternion.setFromAxisAngle(e.ax,o.rud);
  if(o.spoil!=null)for(const e of A.spoil)e.g.quaternion.setFromAxisAngle(e.ax,o.spoil);
}
/* злита геометрія стоянки для одного матеріалу (paint | parts | glass); кешується */
function tmodStaticGeo(T,id,k){
  const M=TMOD.m[id];if(!M)return null;const S=TMOD.st[id]||(TMOD.st[id]={});if(k in S)return S[k];const L=[];if(M.body[k])L.push([M.body[k],null]);for(const p of M.parts)if(p.geo[k])L.push([p.geo[k],p.pv]);
  if(!L.length)return S[k]=null;let nv=0,ni=0;const G=L.map(q=>q[0]._g||(q[0]._g=tmodGeo(T,q[0])));for(const g of G){nv+=g.attributes.position.count;ni+=g.index.count;}
      const P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=G.some(g=>g.attributes.uv)?new Float32Array(nv*2):null,C=k==='parts'?new Float32Array(nv*3):null,I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let vo=0,io=0;
      G.forEach((g,j)=>{const pv=L[j][1],p=g.attributes.position.array,n=g.attributes.position.count;P.set(p,vo*3);if(pv)for(let i=0;i<n;i++){P[(vo+i)*3]+=pv[0];P[(vo+i)*3+1]+=pv[1];P[(vo+i)*3+2]+=pv[2];}
        N.set(g.attributes.normal.array,vo*3);if(U&&g.attributes.uv)U.set(g.attributes.uv.array,vo*2);if(C&&g.attributes.color)C.set(g.attributes.color.array,vo*3);const ix=g.index.array;for(let i=0;i<ix.length;i++)I[io+i]=ix[i]+vo;vo+=n;io+=ix.length;});
      const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));if(U)g.setAttribute('uv',new T.BufferAttribute(U,2));if(C)g.setAttribute('color',new T.BufferAttribute(C,3));
      g.setIndex(new T.BufferAttribute(I,1));g.computeBoundingSphere();S[k]=g;return g;
}
/* нерухомий борт на стоянці: усе злито в одну сітку на матеріал (три виклики малювання замість двох десятків) */
function tmodStatic(T,id){
  const M=TMOD.m[id];if(!M)return null;const mats=tmodMats(T,M,id);for(const k of ['paint','parts','glass'])tmodStaticGeo(T,id,k);const S=TMOD.st[id];
  const g=new T.Group();g.rotation.order='YXZ';g.userData.noMerge=true;for(const k of ['paint','parts','glass']){if(!S[k])continue;const q=new T.Mesh(S[k],mats[k]);q.castShadow=k!=='glass';q.receiveShadow=k!=='glass';if(k==='glass')q.renderOrder=2;g.add(q);}
  TMOD.stat.stat++;return {g:g,id:id,M:M};
}

/* гелікоптер (Мі-24) у вигляді, який розуміють спільні функції гелікоптерів x42 (політ, гвинти, звук, падіння): {g, rot, tr, disc, td, D:{hub,thub}, kind, rr} + A — борт із шасі */
function tmodHeli(T,id){
  const A=tmodAir(T,id);if(!A||!A.M.heli)return null;const H=A.M.heli,g=A.g,rot=A.part.rot.g,tr=A.part.tr.g,dm=typeof x42DiscMat==='function'?x42DiscMat(T):new T.MeshBasicMaterial({color:0x1b1d1e,transparent:true,opacity:.3,side:T.DoubleSide,depthWrite:false});
  const K=TMOD.hk||(TMOD.hk={d:new T.CircleGeometry(1,40).rotateX(-Math.PI/2),t:new T.CircleGeometry(1,20).rotateY(Math.PI/2)});
  const disc=new T.Mesh(K.d,dm);disc.scale.setScalar(H.rr);disc.position.set(H.hub[0],H.hub[1]+.04,H.hub[2]);disc.renderOrder=2;disc.visible=false;g.add(disc);
  const td=new T.Mesh(K.t,dm);td.scale.setScalar(H.trr);td.position.set(H.thub[0]+.06,H.thub[1],H.thub[2]);td.visible=false;g.add(td);
  return {g:g,rot:rot,tr:tr,disc:disc,td:td,D:{hub:H.hub,thub:H.thub},kind:'bh',rr:H.rr,A:A};
}
/* наземна машина у вигляді техніки рушія: ніс у +x; башта — g.userData.tur; колеса й котки — окремі вузли з userData.wheel (крутяться, на них сідає підвіска).
   Повертає {g, size:[довжина, висота, ширина], M:{h, bb, mz, key}} — те саме, що mlVeh. */
function tmodVeh(T,id){
  const M=TMOD.v[id];if(!M)return null;const mats=tmodMats(T,M,'v_'+id),g=new T.Group();g.userData.ml='t_'+id;g.userData.tat=id;
  const mesh=(G,into,sh)=>{const q=new T.Mesh(G._g||(G._g=tmodGeo(T,G)),mats.parts);q.castShadow=sh!==false;q.receiveShadow=true;into.add(q);return q;};
  mesh(M.hull,g);
  if(M.tur){const t=new T.Group();t.position.set(M.tur.pv[0],M.tur.pv[1],M.tur.pv[2]);t.userData.noMerge=true;mesh(M.tur.geo,t);g.add(t);g.userData.tur=t;}
  for(const W of M.wh||[])for(const p of W.inst){const w=new T.Group();w.position.set(p[0],p[1],p[2]);w.userData.wheel={r:W.r,x:p[0],y:p[1],z:p[2]};w.userData.pr=W.r;w.userData.part='wheel';w.userData.noMerge=true;mesh(W.geo,w,W.sh);g.add(w);}
  TMOD.stat.veh++;return {g:g,size:[M.L,M.H,M.W],M:M.eng||(M.eng={key:'t_'+id,h:M.H,bb:M.bbm,mz:M.mz||null,parts:[]})};
}
x43Mod('tmod',tmodInit,tmodStep);
