/* ===== об'єкти на місцевості за позначками мапи (прапорець SALT_FEAT.poi2) =====
   Що мапа головного екрана позначає значком, те й стає на місцевості. Лише додає: нічого з наявного не замінює.
   · АЗС (векторні плитки, шар poi, class=fuel): бетонний майданчик, навіс на колонах зі світлом, два острівці з колонками,
     стела з кольоровими полями без цифр, магазинчик (якщо на мапі поруч немає будівлі). Навіс — уздовж найближчої дороги.
   · Аеродром (шар aeroway): злітні смуги — бетон по рельєфу з розміткою без цифр (осьова, крайові, «зебра» порогу лише на справжніх
     кінцях, знаки прицілювання, зона приземлення); руліжки — асфальт із жовтою осьовою; перони й вертолітні майданчики — бетон;
     на вільному місці біля перону — диспетчерська вежа, два ангари, вітровказ. Шматки смуги з сусідніх плиток зшиваються в одну.
   · Електростанції (OSM, Overpass, раз на ~8 км руху, з кешем): ТЕС/ТЕЦ, АЕС, ГЕС — наявними будівниками bld2 (відомі станції зі
     списку bld2 лишаються, дубль ближче 1,5 км не ставиться); сонячні — ряди панелей на південь; вітрові — башти з лопатями, що крутяться
     (кожен вітряк — у своїй точці з мапи).
   Де смуги, перон чи майданчик АЗС — там у декорі ділянки нічого не росте й не стоїть. Дані, що доїхали пізніше, перебудовують ділянку
   через наявну перевірку «дані змінились» (saltChunkData). Вимкнути: ?off=poi2. */
const POI2={fuel:[],ln:[],lk:new Set(),ar:[],ak:new Set(),ad:[],pl:[],sol:[],wt:[],wf:[],plk:new Set(),grid:new Map(),cv:new Map(),wind:[],m:null,
  q:{st:0,t:0,n:0,busy:false,cx:null,cz:null,ft:0},
  stat:{fuel:0,fuelB:0,fuelX:0,shop:0,rw:0,tw:0,ap:0,ad:0,join:0,rwB:0,twB:0,apB:0,padB:0,tower:0,hangar:0,sock:0,plan:0,tes:0,aes:0,ges:0,sun:0,wind:0,windT:0,sunB:0,windB:0,dup:0,q:0,qErr:'',cache:0}};
const POI2_HARD=['runway','taxiway','apron','helipad','pad'];
function poi2On(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.poi2!==false;}
/* ── сітка 40 м (світові координати) і версії клітинок: зміна даних у клітинці → ділянка поруч перебудовується ── */
function poi2Bump(x0,z0,x1,z1){for(let i=Math.floor(x0/40);i<=Math.floor(x1/40);i++)for(let j=Math.floor(z0/40);j<=Math.floor(z1/40);j++){const k=i*100003+j;POI2.cv.set(k,(POI2.cv.get(k)||0)+1);}}
function poi2GridAdd(x0,z0,x1,z1,o){for(let i=Math.floor(x0/40);i<=Math.floor(x1/40);i++)for(let j=Math.floor(z0/40);j<=Math.floor(z1/40);j++){const k=i*100003+j;let l=POI2.grid.get(k);if(!l)POI2.grid.set(k,l=[]);l.push(o);POI2.cv.set(k,(POI2.cv.get(k)||0)+1);}}
function poi2GridDel(L){POI2.grid.forEach((l,k)=>{const n=l.filter(o=>o.L!==L);if(n.length!==l.length){POI2.cv.set(k,(POI2.cv.get(k)||0)+1);if(n.length)POI2.grid.set(k,n);else POI2.grid.delete(k);}});}
/* внесок у «версію даних» ділянки (saltChunkData): сума версій клітинок довкола ділянки */
function poi2Data(ix,iz){
  if(!POI2.cv.size||!poi2On())return 0;const CH=SALT.CH,x0=SALT.ox+ix*CH-50,z0=SALT.oz+iz*CH-50,x1=x0+CH+100,z1=z0+CH+100;let v=0;
  for(let i=Math.floor(x0/40);i<=Math.floor(x1/40);i++)for(let j=Math.floor(z0/40);j<=Math.floor(z1/40);j++)v+=POI2.cv.get(i*100003+j)||0;
  return v*1e6;
}
/* ── дані з векторних плиток (світові координати) ── */
/* розбір обʼєкта плитки (кличе tileElements): p2 — АЗС, aw — лінія смуги/руліжки, awa — площа аеропорту */
function poi2Tile(t,f){
  if(!poi2On())return;const E=WE,cut=p=>p[0]<=.5||p[0]>=E-.5||p[1]<=.5||p[1]>=E-.5;
  if(f.L==='p2'){for(const r0 of f.rings)for(const q of r0){if(q[0]<0||q[0]>E||q[1]<0||q[1]>E)continue;poi2Add(tileXZ(t,q[0],q[1]),f.c);}}
  else if(f.L==='aw'){for(const r0 of f.rings)for(const r of clipLine(r0)){if(r.length<2)continue;poi2AeroLine(f.c,r.map(p=>tileXZ(t,p[0],p[1])),cut(r[0]),cut(r[r.length-1]));}}
  else if(f.L==='awa'){for(const r0 of f.rings){if(r0.length<4)continue;const ar=ringArea(r0);if(!ar||(ar<0&&t.vec&&t.vec.src==='ofm'))continue;const r=clipPoly(r0.slice(0,-1));if(r.length<3)continue;const pts=r.map(p=>tileXZ(t,p[0],p[1]));pts.push(pts[0]);poi2AeroArea(f.c,pts);}}
}
function poi2Add(p,cls){
  if(!poi2On()||!p||cls!=='fuel')return;for(const f of POI2.fuel)if(Math.abs(f.x-p.x)<30&&Math.abs(f.z-p.z)<30)return;
  const f={x:p.x,z:p.z,pl:undefined};POI2.fuel.push(f);POI2.stat.fuel++;poi2GridAdd(p.x-60,p.z-60,p.x+60,p.z+60,{t:'f',f:f});
}
/* лінія смуги/руліжки: pts — світові {x,z}; ca/cb — кінець обрізаний краєм плитки (не справжній кінець смуги) */
function poi2AeroLine(cls,pts,ca,cb){
  if(!poi2On()||!pts||pts.length<2||(cls!=='runway'&&cls!=='taxiway'))return;
  const a=pts[0],b=pts[pts.length-1],key=cls+'|'+Math.round(a.x)+'|'+Math.round(a.z)+'|'+Math.round(b.x)+'|'+Math.round(b.z);if(POI2.lk.has(key))return;POI2.lk.add(key);
  let P=pts.slice(),A=!!ca,Bc=!!cb;
  /* зшивання з шматком із сусідньої плитки: обрізані кінці збігаються (до 3 м) */
  for(let guard=0;guard<4;guard++){let hit=null;
    for(const L of POI2.ln){if(L.k!==cls)continue;const p0=L.pts[0],p1=L.pts[L.pts.length-1],q0=P[0],q1=P[P.length-1],near=(u,v)=>Math.hypot(u.x-v.x,u.z-v.z)<3;
      if(L.cb&&A&&near(p1,q0)){hit={L:L,pts:L.pts.concat(P.slice(1)),ca:L.ca,cb:Bc};break;}
      if(L.ca&&Bc&&near(p0,q1)){hit={L:L,pts:P.concat(L.pts.slice(1)),ca:A,cb:L.cb};break;}
      if(L.ca&&A&&near(p0,q0)){hit={L:L,pts:P.slice().reverse().concat(L.pts.slice(1)),ca:Bc,cb:L.cb};break;}
      if(L.cb&&Bc&&near(p1,q1)){hit={L:L,pts:L.pts.concat(P.slice(0,-1).reverse()),ca:L.ca,cb:A};break;}}
    if(!hit)break;POI2.ln.splice(POI2.ln.indexOf(hit.L),1);poi2GridDel(hit.L);P=hit.pts;A=hit.ca;Bc=hit.cb;POI2.stat.join++;if(cls==='runway')POI2.stat.rw--;else POI2.stat.tw--;}
  const L=poi2LineMake(cls,P,A,Bc);if(!L)return;POI2.ln.push(L);
  for(let i=0;i+1<L.pts.length;i++){const p=L.pts[i],q=L.pts[i+1],W=L.w;poi2GridAdd(Math.min(p.x,q.x)-W,Math.min(p.z,q.z)-W,Math.max(p.x,q.x)+W,Math.max(p.z,q.z)+W,{t:'s',L:L,i:i});}
  POI2.stat[cls==='runway'?'rw':'tw']++;
}
function poi2LineMake(cls,P,ca,cb){
  const pts=[P[0]];for(let i=1;i<P.length;i++){const q=pts[pts.length-1];if(Math.hypot(P[i].x-q.x,P[i].z-q.z)>.5)pts.push(P[i]);}if(pts.length<2)return null;
  const L={k:cls,pts:pts,ca:ca,cb:cb,sl:[],su:[],cum:[0],ext:[],len:0};
  for(let i=0;i+1<pts.length;i++){const l=Math.hypot(pts[i+1].x-pts[i].x,pts[i+1].z-pts[i].z);L.sl.push(l);L.su.push([(pts[i+1].x-pts[i].x)/l,(pts[i+1].z-pts[i].z)/l]);L.len+=l;L.cum.push(L.len);}
  if(L.len<20)return null;
  if(cls==='runway')L.w=(ca||cb||L.len>=1200)?45:L.len<700?23:30;else L.w=18;
  /* подовження відрізка на зламі — щоб із зовнішнього боку повороту не було щілини */
  for(let i=0;i<pts.length;i++){if(i===0||i===pts.length-1){L.ext.push(0);continue;}const u=L.su[i-1],v=L.su[i],c=Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1])),th=Math.acos(c);L.ext.push(L.w/2*Math.min(1,Math.tan(th/2)));}
  let dx=pts[pts.length-1].x-pts[0].x,dz=pts[pts.length-1].z-pts[0].z;const dl=Math.hypot(dx,dz)||1;L.dx=dx/dl;L.dz=dz/dl;return L;
}
/* площа: перон, вертолітний майданчик, смуга-площа; аеродром — лише межа (для вежі й ангарів) */
function poi2AeroArea(cls,ring){
  if(!poi2On()||!ring||ring.length<4)return;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9,cx=0,cz=0;for(const p of ring){cx+=p.x;cz+=p.z;if(p.x<x0)x0=p.x;if(p.z<z0)z0=p.z;if(p.x>x1)x1=p.x;if(p.z>z1)z1=p.z;}
  cx/=ring.length;cz/=ring.length;const key=cls+'|'+Math.round(cx)+'|'+Math.round(cz)+'|'+ring.length;if(POI2.ak.has(key))return;POI2.ak.add(key);
  if(cls==='aerodrome'){
    for(const A of POI2.ad){const b=A.bb;if(x0<=b[2]+30&&x1>=b[0]-30&&z0<=b[3]+30&&z1>=b[1]-30){A.rings.push(ring);b[0]=Math.min(b[0],x0);b[1]=Math.min(b[1],z0);b[2]=Math.max(b[2],x1);b[3]=Math.max(b[3],z1);A.cx=(b[0]+b[2])/2;A.cz=(b[1]+b[3])/2;return;}}
    POI2.ad.push({k:'aerodrome',rings:[ring],bb:[x0,z0,x1,z1],cx:(x0+x1)/2,cz:(z0+z1)/2,plan:null});POI2.stat.ad++;return;}
  if(cls!=='apron'&&cls!=='helipad'&&cls!=='runway'&&cls!=='taxiway')return;
  if(poi2AreaAdd({k:cls,ring:ring,cx:cx,cz:cz,bb:[x0,z0,x1,z1]}))POI2.stat.ap++;
}
function poi2AreaAdd(A){
  let tri=[];try{tri=triPoly(A.ring);}catch(e){tri=[];}if(tri.length<9)return false;A.tri=tri;POI2.ar.push(A);
  for(let i=0;i+8<tri.length;i+=9){const tx0=Math.min(tri[i],tri[i+3],tri[i+6]),tx1=Math.max(tri[i],tri[i+3],tri[i+6]),tz0=Math.min(tri[i+2],tri[i+5],tri[i+8]),tz1=Math.max(tri[i+2],tri[i+5],tri[i+8]);poi2GridAdd(tx0,tz0,tx1,tz1,{t:'t',A:A,i:i});}
  return true;
}
function poi2Circle(x,z,r,n){const R=[];for(let i=0;i<n;i++){const a=i/n*6.2832;R.push({x:x+Math.cos(a)*r,z:z+Math.sin(a)*r});}R.push(R[0]);return R;}
function poi2InTri(x,z,ax,az,bx,bz,cx,cz){const d1=(x-bx)*(az-bz)-(ax-bx)*(z-bz),d2=(x-cx)*(bz-cz)-(bx-cx)*(z-cz),d3=(x-ax)*(cz-az)-(cx-ax)*(z-az);return !((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0));}
function poi2SegD(x,z,ax,az,bx,bz){const ux=bx-ax,uz=bz-az,L2=ux*ux+uz*uz||1;let t=((x-ax)*ux+(z-az)*uz)/L2;t=t<0?0:t>1?1:t;return Math.hypot(x-ax-ux*t,z-az-uz*t);}
/* чи місце (світові координати) — смуга, руліжка, перон, майданчик АЗС; skip — не враховувати цю лінію/площу; only — лише такі класи */
function poi2PavedW(wx,wz,pad,skip,only){
  const l=POI2.grid.get(Math.floor(wx/40)*100003+Math.floor(wz/40));if(!l)return false;pad=pad||0;
  for(let q=0;q<l.length;q++){const o=l[q];
    if(o.t==='s'){if(o.L===skip||(only&&only.indexOf(o.L.k)<0))continue;const a=o.L.pts[o.i],b=o.L.pts[o.i+1];if(poi2SegD(wx,wz,a.x,a.z,b.x,b.z)<o.L.w/2+pad)return true;}
    else if(o.t==='t'){if(o.A===skip||(only&&only.indexOf(o.A.k)<0))continue;const T=o.A.tri,i=o.i;if(poi2InTri(wx,wz,T[i],T[i+2],T[i+3],T[i+5],T[i+6],T[i+8]))return true;
      if(pad&&Math.min(poi2SegD(wx,wz,T[i],T[i+2],T[i+3],T[i+5]),poi2SegD(wx,wz,T[i+3],T[i+5],T[i+6],T[i+8]),poi2SegD(wx,wz,T[i+6],T[i+8],T[i],T[i+2]))<pad)return true;}
    else if(o.t==='f'&&o.f.pl===undefined&&!only){try{poi2FuelPlan(o.f);}catch(e){o.f.pl=null;}if(o.f.pl)return poi2PavedW(wx,wz,pad,skip,only);}
  }
  return false;
}
/* те саме в місцевих координатах (для декору ділянки) */
function poi2Paved(x,z,pad){if(!POI2.grid.size||!poi2On())return false;return poi2PavedW(x+SALT.ox,z+SALT.oz,pad||0,null,null);}
/* найближча дорога (місцеві координати): напрям, найближча точка осі, півширина */
function poi2Road(x,z,R){
  const I=typeof g2Roads==='function'?g2Roads():null;if(!I)return null;const wx=x+SALT.ox,wz=z+SALT.oz,cx=Math.floor(wx/40),cz=Math.floor(wz/40);let best=null,bd=R||45;
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const l=I.m.get((cx+a)*100003+cz+b);if(!l)continue;for(const s of l){if(s.k==='path'||s.k==='rail'||s.k==='metro')continue;const ux=s.bx-s.ax,uz=s.bz-s.az,L2=ux*ux+uz*uz||1;let t=((wx-s.ax)*ux+(wz-s.az)*uz)/L2;t=t<0?0:t>1?1:t;
    const px=s.ax+ux*t,pz=s.az+uz*t,d=Math.hypot(wx-px,wz-pz)-s.hw;if(d<bd){bd=d;const l2=Math.sqrt(L2);best={d:d,ux:ux/l2,uz:uz/l2,px:px-SALT.ox,pz:pz-SALT.oz,hw:s.hw};}}}
  return best;
}
/* статична перевірка місця (місцеві координати): не вода, не будинок з мапи, не дорога — без урахування реквізиту,
   щоб рішення не залежало від того, які ділянки вже збудовано */
function poi2SFree(x,z,road){
  try{const c=landAt(SALT.ox+x,SALT.oz+z);if(c===6||c<0)return false;if(typeof saltInBld==='function'&&saltInBld(x,z))return false;
    if(typeof g2RoadDist==='function'&&g2RoadDist(x,z).d<(road==null?1:road))return false;return true;}catch(e){return false;}
}
/* ── АЗС: місце вирішується раз (світові координати) ── */
function poi2FuelPlan(f){
  if(f.pl!==undefined)return f.pl;f.pl=null;const lx=f.x-SALT.ox,lz=f.z-SALT.oz,rd=poi2Road(lx,lz,45),C=[];
  if(rd){const ux=rd.ux,uz=rd.uz;let nx=-uz,nz=ux;if((lx-rd.px)*nx+(lz-rd.pz)*nz<0){nx=-nx;nz=-nz;}const off=rd.hw+8;
    for(const sh of [0,-8,8,-16,16])for(const o2 of [0,6])C.push([rd.px+ux*sh+nx*(off+o2),rd.pz+uz*sh+nz*(off+o2),ux,uz,nx,nz]);}
  C.push([lx,lz,1,0,0,1]);
  for(const c of C){let ok=true;for(const u of [-9,0,9]){for(const v of [-5,0,5]){const px=c[0]+c[2]*u+c[4]*v,pz=c[1]+c[3]*u+c[5]*v;if(!poi2SFree(px,pz,.5)||poi2PavedW(px+SALT.ox,pz+SALT.oz,0,null,['runway','taxiway','apron','helipad'])){ok=false;break;}}if(!ok)break;}
    if(!ok)continue;f.pl={x:c[0]+SALT.ox,z:c[1]+SALT.oz,ux:c[2],uz:c[3],nx:c[4],nz:c[5]};break;}
  if(!f.pl){POI2.stat.fuelX++;return null;}
  const p=f.pl,W=(u,v)=>({x:p.x+p.ux*u+p.nx*v,z:p.z+p.uz*u+p.nz*v}),ring=[W(-16,-7),W(16,-7),W(16,7.5),W(-16,7.5)];ring.push(ring[0]);
  poi2AreaAdd({k:'pad',ring:ring,cx:p.x,cz:p.z,bb:[Math.min(...ring.map(q=>q.x)),Math.min(...ring.map(q=>q.z)),Math.max(...ring.map(q=>q.x)),Math.max(...ring.map(q=>q.z))]});
  return f.pl;
}
/* ── власні сітки покриттів і розмітки ділянки: кошики, з яких наприкінці робляться меші ── */
function poi2Mats(t){
  if(POI2.m)return POI2.m;const T=t.THREE;
  POI2.m={c:t.mats.get('concrete',{triplanar:true}),a:t.mats.get('asphalt',{triplanar:true}),
    w:new T.MeshStandardMaterial({color:0xe8e4da,roughness:.82,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),
    y:new T.MeshStandardMaterial({color:0xe2b13c,roughness:.82,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})};
  return POI2.m;
}
function poi2S(){const S={},b=k=>S[k]||(S[k]={p:[],n:[],u:[]});
  S.tri=(k,A,B,C)=>{const q=b(k);let x1=B[0]-A[0],y1=B[1]-A[1],z1=B[2]-A[2],x2=C[0]-A[0],y2=C[1]-A[1],z2=C[2]-A[2],nx=y1*z2-z1*y2,ny=z1*x2-x1*z2,nz=x1*y2-y1*x2;if(ny<0){const t=B;B=C;C=t;nx=-nx;ny=-ny;nz=-nz;}const l=Math.hypot(nx,ny,nz)||1;
    q.p.push(A[0],A[1],A[2],B[0],B[1],B[2],C[0],C[1],C[2]);for(let i=0;i<3;i++)q.n.push(nx/l,ny/l,nz/l);q.u.push(A[0]/4,A[2]/4,B[0]/4,B[2]/4,C[0]/4,C[2]/4);};
  S.quad=(k,A,B,C,D)=>{S.tri(k,A,B,C);S.tri(k,A,C,D);};return S;}
function poi2Flush(S,t,kit){
  const T=t.THREE,M=poi2Mats(t);let n=0;
  for(const k of ['c','a','w','y']){const q=S[k];if(!q||!q.p||!q.p.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(q.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(q.u,2));
    const m=new T.Mesh(g,M[k]);m.name='real-poi2-'+k;m.receiveShadow=true;m.castShadow=false;m.renderOrder=k==='w'||k==='y'?2:1;m.userData.noMerge=true;kit.dynRoot.add(m);n++;}
  return n;
}
/* висота покриття: та сама сітка землі, що бачить гравець, + підйом шару */
function poi2Y(x,z,lift){return saltY(x,z)+lift;}
/* клітинка покриття на воді, в будинку з мапи або на проїзній частині дороги — пропускається */
function poi2CellOk(x,z){try{const c=landAt(SALT.ox+x,SALT.oz+z);if(c===6||c<0)return false;if(typeof saltInBld==='function'&&saltInBld(x,z))return false;if(typeof g2RoadDist==='function'&&g2RoadDist(x,z).d<-.4)return false;}catch(e){}return true;}
/* стрічка лінії (смуга/руліжка) у межах ділянки: клітинки ~3 м по рельєфу; ділянці належить клітинка, чий центр у ній */
function poi2LineSurf(S,L,X0,Z0,X1,Z1,lift){
  const ox=SALT.ox,oz=SALT.oz,hw=L.w/2,bk=L.k==='runway'?'c':'a',over=L.k==='runway'?null:['runway'];let made=0;
  for(let i=0;i+1<L.pts.length;i++){
    const ax=L.pts[i].x-ox,az=L.pts[i].z-oz,ux=L.su[i][0],uz=L.su[i][1],nx=-uz,nz=ux,s0=-L.ext[i],s1=L.sl[i]+L.ext[i+1];
    let lo=1e9,hi=-1e9,vlo=1e9,vhi=-1e9;for(const c of [[X0,Z0],[X1,Z0],[X1,Z1],[X0,Z1]]){const s=(c[0]-ax)*ux+(c[1]-az)*uz,v=(c[0]-ax)*nx+(c[1]-az)*nz;if(s<lo)lo=s;if(s>hi)hi=s;if(v<vlo)vlo=v;if(v>vhi)vhi=v;}
    if(vhi<-hw||vlo>hw)continue;const a=Math.max(s0,lo-3),b=Math.min(s1,hi+3);if(a>=b)continue;
    const ns=Math.max(1,Math.ceil((s1-s0)/3)),ds=(s1-s0)/ns,nv=Math.max(1,Math.ceil(L.w/3)),dv=L.w/nv;
    const P=(s,v)=>{const x=ax+ux*s+nx*v,z=az+uz*s+nz*v;return [x,poi2Y(x,z,lift),z];};
    for(let si=Math.max(0,Math.floor((a-s0)/ds));si<ns&&s0+si*ds<b;si++)for(let vi=0;vi<nv;vi++){
      const sa=s0+si*ds,sb=sa+ds,va=-hw+vi*dv,vb=va+dv,cs=(sa+sb)/2,cv=(va+vb)/2,cx=ax+ux*cs+nx*cv,cz=az+uz*cs+nz*cv;
      if(cx<X0||cx>=X1||cz<Z0||cz>=Z1)continue;if(!poi2CellOk(cx,cz))continue;
      if(over&&poi2PavedW(cx+ox,cz+oz,0,L,over))continue;
      S.quad(bk,P(sa,va),P(sb,va),P(sb,vb),P(sa,vb));made++;}
  }
  return made;
}
/* площа (перон, майданчик) у межах ділянки: растр 3 м за кутами всередині контуру; клітинки під смугою/руліжкою пропускаються */
function poi2AreaSurf(S,A,X0,Z0,X1,Z1,lift){
  if(A.k==='sun'||A.k==='site')return 0;
  const ox=SALT.ox,oz=SALT.oz,G=3,bx0=Math.max(X0,A.bb[0]-ox),bz0=Math.max(Z0,A.bb[1]-oz),bx1=Math.min(X1,A.bb[2]-ox),bz1=Math.min(Z1,A.bb[3]-oz);if(bx0>=bx1||bz0>=bz1)return 0;
  const i0=Math.floor(bx0/G),i1=Math.ceil(bx1/G),j0=Math.floor(bz0/G),j1=Math.ceil(bz1/G),NI=i1-i0+1,inA=new Uint8Array(NI*(j1-j0+1)),bk=A.k==='taxiway'?'a':'c',skip=A.k==='pad'?null:['runway','taxiway'];
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++)inA[(j-j0)*NI+(i-i0)]=pip2D(i*G+ox,j*G+oz,A.ring)?1:0;
  let made=0;const P=(x,z)=>[x,poi2Y(x,z,lift),z];
  for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++){
    const cx=(i+.5)*G,cz=(j+.5)*G;if(cx<X0||cx>=X1||cz<Z0||cz>=Z1)continue;
    const a=inA[(j-j0)*NI+(i-i0)],b=inA[(j-j0)*NI+(i+1-i0)],c=inA[(j+1-j0)*NI+(i+1-i0)],d=inA[(j+1-j0)*NI+(i-i0)],n=a+b+c+d;if(n<3)continue;
    if(!poi2CellOk(cx,cz))continue;if(skip&&poi2PavedW(cx+ox,cz+oz,0,A,skip))continue;
    const pa=P(i*G,j*G),pb=P((i+1)*G,j*G),pc=P((i+1)*G,(j+1)*G),pd=P(i*G,(j+1)*G);
    if(n===4)S.quad(bk,pa,pb,pc,pd);else if(!a)S.tri(bk,pb,pc,pd);else if(!b)S.tri(bk,pa,pc,pd);else if(!c)S.tri(bk,pa,pb,pd);else S.tri(bk,pa,pb,pc);made++;}
  return made;
}
/* прямокутник розмітки в координатах лінії (s уздовж, v убік), шматками до 3 м, по рельєфу; ділянці належить шматок, чий центр у ній */
function poi2Mark(S,k,L,sa,sb,va,vb,X0,Z0,X1,Z1,lift){
  sa=Math.max(0,sa);sb=Math.min(L.len,sb);if(sb<=sa||vb<=va)return;const ox=SALT.ox,oz=SALT.oz,ns=Math.max(1,Math.ceil((sb-sa)/3)),nv=Math.max(1,Math.ceil((vb-va)/3));
  const at=(s,v)=>{let i=0;while(i<L.sl.length-1&&s>L.cum[i+1])i++;const ss=s-L.cum[i],u=L.su[i],x=L.pts[i].x-ox+u[0]*ss-u[1]*v,z=L.pts[i].z-oz+u[1]*ss+u[0]*v;return [x,poi2Y(x,z,lift),z];};
  for(let a=0;a<ns;a++){const s0=sa+(sb-sa)*a/ns,s1=sa+(sb-sa)*(a+1)/ns,m=at((s0+s1)/2,(va+vb)/2);if(Math.abs(m[0]-(X0+X1)/2)>(X1-X0)/2+8||Math.abs(m[2]-(Z0+Z1)/2)>(Z1-Z0)/2+8)continue;
    for(let b=0;b<nv;b++){const v0=va+(vb-va)*b/nv,v1=va+(vb-va)*(b+1)/nv,c=at((s0+s1)/2,(v0+v1)/2);if(c[0]<X0||c[0]>=X1||c[2]<Z0||c[2]>=Z1)continue;S.quad(k,at(s0,v0),at(s1,v0),at(s1,v1),at(s0,v1));}}
}
/* розмітка смуги без цифр і руліжки; справжні кінці — там, де їх не обрізано краєм плитки */
function poi2Marks(S,L,X0,Z0,X1,Z1,lift,full){
  const ox=SALT.ox,oz=SALT.oz,cx=(X0+X1)/2+ox,cz=(Z0+Z1)/2+oz;let near=false;
  for(let i=0;i+1<L.pts.length&&!near;i++){const a=L.pts[i],b=L.pts[i+1];if(poi2SegD(cx,cz,a.x,a.z,b.x,b.z)<L.w/2+45)near=true;}if(!near)return;
  /* лише відрізок s, що проходить біля ділянки */
  let sMin=1e9,sMax=-1e9;for(let i=0;i+1<L.pts.length;i++){const a=L.pts[i],u=L.su[i],s=(cx-a.x)*u[0]+(cz-a.z)*u[1];if(s>=-60&&s<=L.sl[i]+60){sMin=Math.min(sMin,L.cum[i]+s-60);sMax=Math.max(sMax,L.cum[i]+s+60);}}
  if(sMin>sMax){sMin=0;sMax=L.len;}
  const M=(k,sa,sb,va,vb)=>{const a=Math.max(sa,sMin),b=Math.min(sb,sMax);if(b>a)poi2Mark(S,k,L,a,b,va,vb,X0,Z0,X1,Z1,lift);};
  if(L.k!=='runway'){M('y',0,L.len,-.16,.16);return;}
  const W=L.w,hw=W/2,len=L.len,ends=[];if(!L.ca)ends.push([0,1]);if(!L.cb)ends.push([len,-1]);
  M('w',0,len,hw-1.5,hw-.6);M('w',0,len,-(hw-.6),-(hw-1.5));
  /* осьова: 30 м смуга / 20 м проміжок; фаза — від світової проєкції першої точки, тож шматки збігаються */
  const c0=L.ca?0:60,c1=L.cb?len:len-60,ph=(((L.pts[0].x*L.dx+L.pts[0].z*L.dz)%50)+50)%50;
  for(let s=Math.floor((Math.max(c0,sMin-50)+ph)/50)*50-ph;s<Math.min(c1,sMax);s+=50){const a=Math.max(c0,s),b=Math.min(c1,s+30);if(b>a)M('w',a,b,-.45,.45);}
  const npS=W>=45?6:W>=30?4:3,ai=Math.min(9,hw*.4),aw=W>=45?6:4;
  for(const e of ends){const s0=e[0],d=e[1],R=(a,b)=>d>0?[s0+a,s0+b]:[s0-b,s0-a];
    for(let k=0;k<npS;k++){const vc=hw-2.4-k*3.6;if(vc<1.2)break;const r=R(6,36);M('w',r[0],r[1],vc-.9,vc+.9);M('w',r[0],r[1],-vc-.9,-vc+.9);}
    if(!full||len<500)continue;
    {const r=len>=1000?R(300,345):R(150,180);M('w',r[0],r[1],ai,ai+aw);M('w',r[0],r[1],-ai-aw,-ai);}
    if(len>=1200&&W>=30)for(const q of [[150,3],[450,2],[600,2],[750,1],[900,1]]){if(q[0]+22.5>len/2)break;const r=R(q[0],q[0]+22.5);for(let k=0;k<q[1];k++){const v=ai+.9+k*3.3;if(v+.9>hw-2)break;M('w',r[0],r[1],v-.9,v+.9);M('w',r[0],r[1],-v-.9,-v+.9);}}
  }
}
/* ── будівники (знаряддя X ділянки: B, quad, obox, triUp; місцеві координати, абсолютна висота) ── */
function poi2Box(X,x0,y0,z0,x1,y1,z1,tag){try{X.t.physics.addBox([Math.min(x0,x1),y0,Math.min(z0,z1)],[Math.max(x0,x1),y1,Math.max(z0,z1)],{surface:'concrete',tag:tag||'bld',noNav:!X.full});}catch(e){}}
function poi2Taken(X,x,z,r){SALT.taken.push({x:x,z:z,r:r,ck:X.ch});}
/* АЗС на місці, вирішеному poi2FuelPlan (p — світові координати й осі) */
function poi2Fuel(X,p){
  const cx=p.x-SALT.ox,cz=p.z-SALT.oz,ux=p.ux,uz=p.uz,nx=p.nx,nz=p.nz,L=17,D=9.5,H=5.4,y=saltY(cx,cz);
  const P=(u,v)=>[cx+ux*u+nx*v,cz+uz*u+nz*v],wh=X.B('paint_white'),band=X.B('c:d2622a'),galv=X.B('steel_galv'),conc=X.B('concrete'),dark=X.B('polymer_black'),lamp=X.B('__lamp'),grey=X.B('paint_grey'),yel=X.B('c:e2b13c');
  /* дах навісу і кольорова смуга по краю (без написів) */
  X.obox(wh,cx,y+H+.45,cz,ux,uz,nx,nz,L,.9,D);X.obox(band,cx,y+H+.45,cz,ux,uz,nx,nz,L+.06,.32,D+.06);
  for(const u of [-L/2+1.6,0,L/2-1.6])for(const v of [-2.4,2.4]){const q=P(u,v);X.obox(galv,q[0],y+H/2,q[1],ux,uz,nx,nz,.42,H,.42);poi2Box(X,q[0]-.25,y,q[1]-.25,q[0]+.25,y+H,q[1]+.25,'fence');}
  for(const v of [-3.2,0,3.2]){const q=P(0,v);X.obox(lamp,q[0],y+H-.02,q[1],ux,uz,nx,nz,L-2,.05,.5);}
  for(const v of [-2.4,2.4]){const q=P(0,v);X.obox(conc,q[0],y+.13,q[1],ux,uz,nx,nz,7.4,.26,1.3);
    for(const u of [-1.9,1.9]){const r=P(u,v);X.obox(wh,r[0],y+1.12,r[1],ux,uz,nx,nz,1.05,1.75,.62);X.obox(dark,r[0]+nx*.32,y+1.38,r[1]+nz*.32,ux,uz,nx,nz,.6,.42,.03);X.obox(dark,r[0]-nx*.32,y+1.38,r[1]-nz*.32,ux,uz,nx,nz,.6,.42,.03);
      X.obox(band,r[0],y+1.98,r[1],ux,uz,nx,nz,1.07,.18,.64);X.obox(dark,r[0]+ux*.56,y+1.0,r[1]+uz*.56,ux,uz,nx,nz,.08,.9,.08);poi2Box(X,r[0]-.55,y,r[1]-.55,r[0]+.55,y+2,r[1]+.55,'fence');}
    for(const u of [-3.9,3.9]){const r=P(u,v);X.obox(yel,r[0],y+.55,r[1],ux,uz,nx,nz,.2,.85,.2);}}
  /* стела: лише кольорові поля, без цифр і назви */
  {const q=P(-L/2-3.5,-6),hy=saltY(q[0],q[1]);X.obox(grey,q[0],hy+3.4,q[1],ux,uz,nx,nz,1.7,6.8,.42);X.obox(band,q[0],hy+6.3,q[1],ux,uz,nx,nz,1.72,.7,.44);
    for(let k=0;k<3;k++){X.obox(dark,q[0]+nx*.22,hy+4.6-k*1.05,q[1]+nz*.22,ux,uz,nx,nz,1.3,.7,.02);X.obox(dark,q[0]-nx*.22,hy+4.6-k*1.05,q[1]-nz*.22,ux,uz,nx,nz,1.3,.7,.02);}
    poi2Box(X,q[0]-.9,hy,q[1]-.9,q[0]+.9,hy+6.8,q[1]+.9,'fence');}
  /* магазинчик за навісом — якщо на мапі поруч немає будівлі */
  let near=false;try{const I=saltBIdx();for(let a=-1;a<=1&&!near;a++)for(let b=-1;b<=1&&!near;b++){const l=I.m.get((Math.floor(p.x/40)+a+50000)*131072+(Math.floor(p.z/40)+b+50000));if(l)for(const bd of l)if(Math.hypot(bd.cx-p.x,bd.cz-p.z)<26){near=true;break;}}}catch(e){}
  if(!near){const q=P(0,D/2+6.5);if(poi2SFree(q[0],q[1],1)){const sy=saltY(q[0],q[1]);X.obox(X.B('concrete_painted'),q[0],sy+2,q[1],ux,uz,nx,nz,13,4,7);X.obox(wh,q[0],sy+4.15,q[1],ux,uz,nx,nz,13.6,.3,7.6);
      X.obox(X.B('glass_dirty'),q[0]-nx*3.52,sy+1.7,q[1]-nz*3.52,ux,uz,nx,nz,9,2.4,.05);X.obox(X.B('__lit'),q[0]-nx*3.5,sy+1.7,q[1]-nz*3.5,ux,uz,nx,nz,8.6,2.1,.02);
      X.obox(band,q[0]-nx*3.56,sy+3.4,q[1]-nz*3.56,ux,uz,nx,nz,13.2,.5,.06);poi2Box(X,q[0]-6.5,sy-1,q[1]-6.5,q[0]+6.5,sy+4.2,q[1]+6.5,'bld');poi2Taken(X,q[0],q[1],7.5);POI2.stat.shop++;}}
  poi2Taken(X,cx,cz,11);POI2.stat.fuelB++;
}
/* ── аеродром: вежа, ангари, вітровказ — місця вирішуються раз на аеродром (світові координати), будує та ділянка, де центр обʼєкта ── */
function poi2InAero(A,x,z){for(const r of A.rings)if(pip2D(x,z,r))return true;return false;}
function poi2AeroPlan(A){
  if(A.plan)return A.plan;A.plan=[];POI2.stat.plan++;let ap=null,bd=1e9;
  for(const q of POI2.ar){if(q.k!=='apron'||!poi2InAero(A,q.cx,q.cz))continue;const d=Math.hypot(q.cx-A.cx,q.cz-A.cz);if(d<bd){bd=d;ap=q;}}
  const cx=ap?ap.cx:A.cx,cz=ap?ap.cz:A.cz,ox=SALT.ox,oz=SALT.oz;
  const rws=POI2.ln.filter(L=>L.k==='runway'&&(poi2InAero(A,L.pts[0].x,L.pts[0].z)||poi2InAero(A,L.pts[L.pts.length-1].x,L.pts[L.pts.length-1].z)));
  const cross=(x,z)=>{for(let k=1;k<10;k++){if(poi2PavedW(x+(cx-x)*k/10,z+(cz-z)*k/10,0,null,['runway']))return true;}return false;};
  const fits=(x,z,r)=>{if(!poi2InAero(A,x,z))return false;for(let s=0;s<9;s++){const sx=s?x+Math.cos(s*.785)*r:x,sz=s?z+Math.sin(s*.785)*r:z;if(!poi2SFree(sx-ox,sz-oz,2)||poi2PavedW(sx,sz,2,null,null))return false;}
    for(const o of A.plan)if(Math.hypot(o.x-x,o.z-z)<o.r+r+6)return false;return true;};
  /* промені від центру перону: перша вільна точка за його краєм; спершу — по цей бік смуги */
  const edge=[];for(let k=0;k<24;k++){const a=k/24*6.2832,ux=Math.cos(a),uz=Math.sin(a);let d=0;if(ap)while(d<600&&pip2D(cx+ux*d,cz+uz*d,ap.ring))d+=3;edge.push([ux,uz,d]);}
  const put=(kind,r,pass)=>{for(let st=0;st<14;st++)for(const e of edge){const d=e[2]+r+4+st*8,x=cx+e[0]*d,z=cz+e[1]*d;if(pass===0&&cross(x,z))continue;if(!fits(x,z,r))continue;
      const dd=Math.hypot(cx-x,cz-z)||1;A.plan.push({k:kind,x:x,z:z,ux:(cx-x)/dd,uz:(cz-z)/dd,r:r});poi2Bump(x-1,z-1,x+1,z+1);return true;}return false;};
  for(const w of [['hangar',24],['hangar',24],['tower',8]])if(!put(w[0],w[1],0))put(w[0],w[1],1);
  /* вітровказ — збоку від смуги, за 200 м від справжнього кінця */
  let sock=false;for(const L of rws){if(sock)break;for(const e of [[0,1],[L.len,-1]]){if(sock)break;if((e[0]===0&&L.ca)||(e[0]>0&&L.cb))continue;const s=e[0]+e[1]*200;if(s<0||s>L.len)continue;
      let i=0;while(i<L.sl.length-1&&s>L.cum[i+1])i++;const u=L.su[i],ss=s-L.cum[i];
      for(const sd of [1,-1]){const v=sd*(L.w/2+35),x=L.pts[i].x+u[0]*ss-u[1]*v,z=L.pts[i].z+u[1]*ss+u[0]*v;if(fits(x,z,2.5)){A.plan.push({k:'sock',x:x,z:z,ux:u[0],uz:u[1],r:2.5});poi2Bump(x-1,z-1,x+1,z+1);sock=true;break;}}}}
  if(!sock)put('sock',2.5,1);
  return A.plan;
}
function poi2Tower(X,x,z,ux,uz){
  const y=saltH(x,z),nx=-uz,nz=ux,c=X.B('concrete_painted'),gl=X.B('glass_dirty'),dk=X.B('steel_dark'),wh=X.B('paint_white');
  X.obox(c,x,y+10.5,z,ux,uz,nx,nz,4.6,22,4.6);for(let k=1;k<6;k++)X.obox(dk,x+nx*2.33,y+k*3.6,z+nz*2.33,ux,uz,nx,nz,1.2,1.4,.04);
  X.obox(c,x,y+22.6,z,ux,uz,nx,nz,8.2,1.2,8.2);X.obox(gl,x,y+24.9,z,ux,uz,nx,nz,7.6,3.4,7.6);X.obox(X.B('__lit'),x,y+24.6,z,ux,uz,nx,nz,7.2,2.4,7.2);
  X.obox(wh,x,y+26.8,z,ux,uz,nx,nz,8.8,.5,8.8);X.obox(dk,x,y+27.6,z,ux,uz,nx,nz,8.2,1.1,8.2);
  for(const q of [[2.6,2.6],[-2.6,-2.6]])X.obox(dk,x+ux*q[0]+nx*q[1],y+30.3,z+uz*q[0]+nz*q[1],ux,uz,nx,nz,.12,4.4,.12);
  X.obox(X.B('c:d2622a'),x+ux*2.6+nx*2.6,y+32.6,z+uz*2.6+nz*2.6,ux,uz,nx,nz,.3,.3,.3);
  poi2Box(X,x-2.4,y-1,z-2.4,x+2.4,y+28.2,z+2.4,'bld');poi2Taken(X,x,z,9);POI2.stat.tower++;
}
/* ангар: стіни L (уздовж u — до перону) × Wd, склепіння над прольотом; ворота — з боку перону */
function poi2Hangar(X,x,z,ux,uz){
  const y=saltH(x,z),nx=-uz,nz=ux,L=40,Wd=34,H=9,R=6.5,cor=X.B('corrugated_roof'),wall=X.B('steel_galv'),door=X.B('paint_grey'),dk=X.B('steel_dark'),n=8;
  X.obox(wall,x,y+H/2-.5,z,ux,uz,nx,nz,L,H+1,Wd);
  const pr=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI;pr.push([-Math.cos(a)*Wd/2,H+Math.sin(a)*R]);}
  const Q=(u,v,h)=>[x+ux*u+nx*v,y+h,z+uz*u+nz*v];
  for(let i=0;i<n;i++){const v0=pr[i][0],h0=pr[i][1],v1=pr[i+1][0],h1=pr[i+1][1],dv=v1-v0,dh=h1-h0,l=Math.hypot(dv,dh)||1;
    bld2Q(X.quad,cor,Q(-L/2,v0,h0),Q(L/2,v0,h0),Q(L/2,v1,h1),Q(-L/2,v1,h1),nx*(-dh/l),dv/l,nz*(-dh/l));
    for(const sd of [-1,1])bld2Q(X.quad,wall,Q(sd*L/2,v0,H),Q(sd*L/2,v1,H),Q(sd*L/2,v1,h1),Q(sd*L/2,v0,h0),ux*sd,0,uz*sd);}
  X.obox(door,x+ux*(L/2+.06),y+H*.45,z+uz*(L/2+.06),nx,nz,ux,uz,Wd-4,H*.86,.1);
  for(let k=-3;k<=3;k++)X.obox(dk,x+ux*(L/2+.13)+nx*k*4.2,y+H*.45,z+uz*(L/2+.13)+nz*k*4.2,nx,nz,ux,uz,.16,H*.86,.06);
  X.obox(dk,x-ux*(L/2+.06),y+1.1,z-uz*(L/2+.06),nx,nz,ux,uz,1.1,2.2,.08);
  const xs=[],zs=[];for(const a of [-1,1])for(const b of [-1,1]){xs.push(x+ux*a*L/2+nx*b*Wd/2);zs.push(z+uz*a*L/2+nz*b*Wd/2);}
  poi2Box(X,Math.min(...xs),y-1,Math.min(...zs),Math.max(...xs),y+H+R,Math.max(...zs),'bld');poi2Taken(X,x,z,27);POI2.stat.hangar++;
}
function poi2Sock(X,x,z,ux,uz){
  const y=saltY(x,z),g=X.B('steel_galv'),o=X.B('c:e2722a'),w=X.B('paint_white'),nx=-uz,nz=ux;X.obox(g,x,y+3.2,z,1,0,0,1,.12,6.4,.12);
  for(let k=0;k<5;k++){const r=.42-k*.06,u=.4+k*.62;X.obox(k%2?w:o,x+ux*u,y+6.1-k*.07,z+uz*u,ux,uz,nx,nz,.62,r*2,r*2);}
  poi2Box(X,x-.15,y,z-.15,x+.15,y+6.4,z+.15,'fence');poi2Taken(X,x,z,2.5);POI2.stat.sock++;
}
/* сонячне поле з мапи — справжнє поле, а не дах у забудові: центр не в будинку, у прямокутнику менше 3 будинків. Вирішується раз;
   тоді ж прямокутник стає площею, де декор нічого не садить і не ставить */
function poi2SolarOk(F){
  if(F.chk)return F.chk===1;let n=0,inb=false;const b=F.bb;
  try{inb=!!saltInBld(F.x-SALT.ox,F.z-SALT.oz);if(typeof buildings!=='undefined')for(const q of buildings){if(q.cx>b[0]&&q.cx<b[2]&&q.cz>b[1]&&q.cz<b[3]&&++n>=3)break;}}catch(e){}
  F.chk=(inb||n>=3)?2:1;POI2.stat[F.chk===1?'sunOk':'sunX']=(POI2.stat[F.chk===1?'sunOk':'sunX']||0)+1;
  if(F.chk===1){const rg=[{x:b[0],z:b[1]},{x:b[2],z:b[1]},{x:b[2],z:b[3]},{x:b[0],z:b[3]}];rg.push(rg[0]);poi2AreaAdd({k:'sun',ring:rg,cx:F.x,cz:F.z,bb:b.slice()});}
  return F.chk===1;
}
/* ── сонячна: столи панелей на південь (глобальна сітка — ряди збігаються між ділянками) ── */
function poi2Solar(X,F,X0,Z0,X1,Z1){
  const ox=SALT.ox,oz=SALT.oz,PX=4.6,PZ=6.5,b=F.bb,pan=X.B('c:23314a'),back=X.B('steel_galv'),post=X.B('steel_dark');let n=0;
  const i0=Math.ceil(Math.max(b[0],X0+ox)/PX),i1=Math.floor(Math.min(b[2],X1+ox-.01)/PX),j0=Math.ceil(Math.max(b[1],Z0+oz)/PZ),j1=Math.floor(Math.min(b[3],Z1+oz-.01)/PZ);
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const wx=i*PX,wz=j*PZ,x=wx-ox,z=wz-oz;if(x<X0||x>=X1||z<Z0||z>=Z1)continue;
    if(!poi2SFree(x,z,1.5)||!poi2SFree(x+2.1,z,1.5)||!poi2SFree(x-2.1,z,1.5)||poi2PavedW(wx,wz,2,null,POI2_HARD))continue;const y=saltY(x,z);
    bld2Q(X.quad,pan,[x-2.1,y+.85,z+1],[x+2.1,y+.85,z+1],[x+2.1,y+1.85,z-1],[x-2.1,y+1.85,z-1],0,.894,.447);
    bld2Q(X.quad,back,[x-2.1,y+.83,z+.99],[x+2.1,y+.83,z+.99],[x+2.1,y+1.83,z-1.01],[x-2.1,y+1.83,z-1.01],0,-.894,-.447);
    if(X.full&&!SALT.lite){X.obox(post,x,y+.42,z+.85,1,0,0,1,.1,.84,.1);X.obox(post,x,y+.92,z-.85,1,0,0,1,.1,1.84,.1);}n++;}
  if(n){POI2.stat.sunB++;poi2Taken(X,(Math.max(b[0]-ox,X0)+Math.min(b[2]-ox,X1))/2,(Math.max(b[1]-oz,Z0)+Math.min(b[3]-oz,Z1))/2,22);}
  return n;
}
/* ── вітряк: башта в кошик ділянки, гондола й ротор — окремими сітками (спільна геометрія), ротор крутиться ── */
function poi2WindRes(T){
  const R=SALT.res;if(R.p2wind)return R.p2wind;const mat=new T.MeshStandardMaterial({color:0xe8e4da,roughness:.55,metalness:.1}),P=[],N=[],U=[];
  for(let k=0;k<3;k++){const g=new T.BoxGeometry(2.0,31,.36,1,6,1).toNonIndexed(),p=g.attributes.position;for(let i=0;i<p.count;i++){const yy=p.getY(i)+16.5,tp=1-.68*Math.max(0,yy-1)/31;p.setX(i,p.getX(i)*tp);p.setY(i,yy);}
    g.rotateZ(k*2.0944);g.computeVertexNormals();const a=g.attributes;for(let i=0;i<a.position.array.length;i++){P.push(a.position.array[i]);N.push(a.normal.array[i]);}for(let i=0;i<a.uv.array.length;i++)U.push(a.uv.array[i]);g.dispose();}
  const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(P,3));rg.setAttribute('normal',new T.Float32BufferAttribute(N,3));rg.setAttribute('uv',new T.Float32BufferAttribute(U,2));
  const ng=new T.BoxGeometry(2.6,2.8,9);ng.translate(0,0,-2);const hg=new T.SphereGeometry(1.35,12,8);hg.scale(1,1,1.4);hg.translate(0,0,2.8);
  return R.p2wind={mat:mat,rotor:rg,nac:ng,hub:hg};
}
function poi2Wind(X,x,z){
  const T=SALT.G.THREE,y=saltH(x,z),H=80,res=poi2WindRes(T);
  bld2Lathe(X,X.B('paint_white'),x,z,y-1,[[2.2,0],[1.6,H*.5],[1.15,H+1]],X.fine?14:9);poi2Box(X,x-1.8,y-1,z-1.8,x+1.8,y+H,z+1.8,'bld');
  const g=new T.Group();g.name='poi2-wind';const nac=new T.Mesh(res.nac,res.mat),hub=new T.Mesh(res.hub,res.mat),rot=new T.Mesh(res.rotor,res.mat);rot.position.set(0,0,3.3);
  g.add(nac);g.add(hub);g.add(rot);g.position.set(x,y+H+1.4,z);const sd=Math.abs(Math.sin(x*.013+z*.007));g.rotation.y=.6+sd*.25;rot.rotation.z=sd*6.28;
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});g.userData.noMerge=true;SALT.kit.dynRoot.add(g);
  POI2.wind.push({rot:rot,g:g,sp:.95+sd*.35});poi2Taken(X,x,z,6);POI2.stat.windB++;
}
/* майданчик станції (ТЕС, АЕС, ГЕС): коло, у якому декор нічого не садить і не ставить — будує станцію bld2 */
function poi2Site(kind,x,z){
  const key=kind+'|'+Math.round(x/50)+'|'+Math.round(z/50);if(POI2.plk.has('site|'+key))return;POI2.plk.add('site|'+key);const R=kind==='aes'?175:kind==='ges'?120:150;
  poi2AreaAdd({k:'site',ring:poi2Circle(x,z,R,20),cx:x,cz:z,bb:[x-R,z-R,x+R,z+R]});POI2.stat.site=(POI2.stat.site||0)+1;
}
/* ── ділянка: усе з мапи, що потрапляє в її межі (кличе saltChunkBuildings після bld2Chunk) ── */
function poi2Chunk(X,X0,Z0,X1,Z1){
  if(!poi2On())return;const ox=SALT.ox,oz=SALT.oz,full=X.full,lift=full?0:.12,S=poi2S();
  /* наперед вирішені місця (АЗС, аеродром, майданчики відомих станцій) — щоб сусідні ділянки перебудувались ще до декору цієї */
  if(typeof bld2Known==='function'&&typeof bld2On==='function'&&bld2On())for(const k of bld2Known()){if(k.kind!=='tes'&&k.kind!=='aes')continue;if(Math.abs(k.x-ox-(X0+X1)/2)<600&&Math.abs(k.z-oz-(Z0+Z1)/2)<600)poi2Site(k.kind,k.x,k.z);}
  for(const f of POI2.fuel)if(f.pl===undefined&&Math.abs(f.x-ox-(X0+X1)/2)<100&&Math.abs(f.z-oz-(Z0+Z1)/2)<100){try{poi2FuelPlan(f);}catch(e){f.pl=null;console.warn('poi2 fuel plan',e);}}
  for(const A of POI2.ad){const b=A.bb;if(b[2]-ox<X0-60||b[0]-ox>=X1+60||b[3]-oz<Z0-60||b[1]-oz>=Z1+60)continue;try{poi2AeroPlan(A);}catch(e){console.warn('poi2 aero plan',e);}}
  /* покриття й розмітка */
  const seen=new Set();for(let i=Math.floor((X0+ox-60)/40);i<=Math.floor((X1+ox+60)/40);i++)for(let j=Math.floor((Z0+oz-60)/40);j<=Math.floor((Z1+oz+60)/40);j++){const l=POI2.grid.get(i*100003+j);if(!l)continue;for(const o of l){if(o.t==='s')seen.add(o.L);else if(o.t==='t')seen.add(o.A);}}
  for(const o of seen){try{
    if(o.pts){const n=poi2LineSurf(S,o,X0,Z0,X1,Z1,lift+(o.k==='runway'?.09:.07));if(n){POI2.stat[o.k==='runway'?'rwB':'twB']++;poi2Marks(S,o,X0,Z0,X1,Z1,lift+.12,full);
        for(let i=0;i+1<o.pts.length;i++){const a=o.pts[i],u=o.su[i];for(let s=0;s<=o.sl[i];s+=14){const x=a.x-ox+u[0]*s,z=a.z-oz+u[1]*s;if(x>=X0&&x<X1&&z>=Z0&&z<Z1)poi2Taken(X,x,z,o.w/2+2);}}}}
    else if(o.tri){if(o.k==='sun'||o.k==='site')continue;const n=poi2AreaSurf(S,o,X0,Z0,X1,Z1,lift+(o.k==='pad'?.06:.05));if(n){POI2.stat[o.k==='pad'?'padB':'apB']++;
        for(let x=Math.ceil(Math.max(X0,o.bb[0]-ox)/12)*12;x<Math.min(X1,o.bb[2]-ox);x+=12)for(let z=Math.ceil(Math.max(Z0,o.bb[1]-oz)/12)*12;z<Math.min(Z1,o.bb[3]-oz);z+=12)if(pip2D(x+ox,z+oz,o.ring))poi2Taken(X,x,z,7);}}
  }catch(e){console.warn('poi2 surf',e);}}
  if(X.kit)poi2Flush(S,X.t,X.kit);
  /* АЗС — лише на ближніх ділянках */
  if(full)for(const f of POI2.fuel){const p=f.pl;if(!p)continue;const x=p.x-ox,z=p.z-oz;if(x<X0||x>=X1||z<Z0||z>=Z1)continue;try{poi2Fuel(X,p);}catch(e){console.warn('poi2 fuel',e);}}
  /* аеродром: вежа, ангари, вітровказ */
  for(const A of POI2.ad)if(A.plan)for(const o of A.plan){const x=o.x-ox,z=o.z-oz;if(x<X0||x>=X1||z<Z0||z>=Z1)continue;
    try{if(o.k==='tower')poi2Tower(X,x,z,o.ux,o.uz);else if(o.k==='hangar')poi2Hangar(X,x,z,o.ux,o.uz);else if(full)poi2Sock(X,x,z,-o.uz,o.ux);}catch(e){console.warn('poi2 aerodrome',e);}}
  /* сонячні поля й вітряки */
  for(const F of POI2.sol){const b=F.bb;if(b[2]-ox<X0||b[0]-ox>=X1||b[3]-oz<Z0||b[1]-oz>=Z1)continue;try{if(poi2SolarOk(F))poi2Solar(X,F,X0,Z0,X1,Z1);}catch(e){console.warn('poi2 solar',e);}}
  for(const w of POI2.wt){const x=w.x-ox,z=w.z-oz;if(x<X0||x>=X1||z<Z0||z>=Z1)continue;try{if(poi2SFree(x,z,2))poi2Wind(X,x,z);}catch(e){console.warn('poi2 wind',e);}}
}
/* ── електростанції з OSM (Overpass) ── */
function poi2MW(t){const s=String(t['plant:output:electricity']||t['generator:output:electricity']||'');const m=/([\d.,]+)\s*(gw|mw|kw|w)?/i.exec(s);if(!m)return 0;let v=parseFloat(m[1].replace(',','.'));const u=(m[2]||'mw').toLowerCase();if(u==='gw')v*=1000;else if(u==='kw')v/=1000;else if(u==='w')v/=1e6;return v||0;}
function poi2Kind(t){
  if(t.power==='generator')return /wind/i.test(t['generator:source']||'')?'windT':null;
  const s=String(t['plant:source']||t['generator:source']||'').toLowerCase(),nm=String(t.name||t['name:uk']||''),mw=poi2MW(t),hasMW=mw>0;
  if(/nuclear/.test(s))return 'aes';
  if(/hydro|water/.test(s))return (hasMW?mw>=20:/(ГЕС|ГЭС|ГАЕС|ГАЭС|hydro)/i.test(nm))||/(ГАЕС|ГАЭС)/i.test(nm)?'ges':null;
  if(/solar|photovoltaic/.test(s))return (t.location==='roof'||t.location==='rooftop'||t['generator:place']==='roof'||t.building||(hasMW&&mw<.2))?null:'sun';
  if(/wind/.test(s))return 'wind';
  if(/coal|gas|oil|diesel|biomass|biogas|waste|lignite|peat|mazut/.test(s)||/(ТЕЦ|ТЕС|ТЭЦ|ТЭС|ГРЕС|ГРЭС|ДРЕС)/i.test(nm))return (hasMW?mw>=50:/(ТЕЦ|ТЕС|ТЭЦ|ТЭС|ГРЕС|ГРЭС|ДРЕС|CHP|thermal)/i.test(nm))?'tes':null;
  return null;
}
function poi2Plants(els){
  let n=0;const ox=SALT.ox,oz=SALT.oz,known=[];try{for(const k of BLD2.KNOWN){const p=saltBridgeLL(k[1],k[2]);known.push([k[0],p[0]+ox,p[1]+oz]);}}catch(e){}
  for(const e of els){const t=e.tags||{},k=poi2Kind(t);if(!k)continue;const lat=e.lat!=null?e.lat:e.center?e.center.lat:e.bounds?(e.bounds.minlat+e.bounds.maxlat)/2:null,lon=e.lon!=null?e.lon:e.center?e.center.lon:e.bounds?(e.bounds.minlon+e.bounds.maxlon)/2:null;if(lat==null||lon==null)continue;
    const p=saltBridgeLL(lat,lon),wx=p[0]+ox,wz=p[1]+oz,g=k==='windT'?15:150,key=k+'|'+Math.round(wx/g)+'|'+Math.round(wz/g);if(POI2.plk.has(key))continue;POI2.plk.add(key);
    if(k==='windT'){POI2.wt.push({x:wx,z:wz});POI2.stat.windT++;poi2Bump(wx-40,wz-40,wx+40,wz+40);n++;continue;}
    if(k==='wind'){POI2.wf.push({x:wx,z:wz});POI2.stat.wind++;n++;continue;}
    if(k==='sun'){const mw=poi2MW(t),side=mw?Math.max(50,Math.min(320,Math.sqrt(mw*15000))):110,hx=side*.6,hz=side*.42;
      if(POI2.sol.some(q=>Math.hypot(q.x-wx,q.z-wz)<60))continue;POI2.sol.push({x:wx,z:wz,bb:[wx-hx,wz-hz,wx+hx,wz+hz],chk:0});POI2.stat.sun++;poi2Bump(wx-hx-20,wz-hz-20,wx+hx+20,wz+hz+20);n++;continue;}
    let dup=false;for(const q of known)if(q[0]===k&&Math.hypot(q[1]-wx,q[2]-wz)<1500){dup=true;break;}for(const q of POI2.pl)if(q.kind===k&&Math.hypot(q.x-wx,q.z-wz)<1500){dup=true;break;}
    if(dup){POI2.stat.dup++;continue;}POI2.pl.push({kind:k,x:wx,z:wz});poi2Site(k,wx,wz);POI2.stat[k]++;poi2Bump(wx-220,wz-220,wx+220,wz+220);n++;}
  /* вітрова станція без окремих вітряків на мапі — три вітряки довкола центру */
  for(const f of POI2.wf){if(f.done)continue;f.done=1;if(POI2.wt.some(q=>Math.hypot(q.x-f.x,q.z-f.z)<1500))continue;for(let k=0;k<3;k++){const a=k*2.1+.4,r=k?140:0,x=f.x+Math.cos(a)*r,z=f.z+Math.sin(a)*r;POI2.wt.push({x:x,z:z});poi2Bump(x-40,z-40,x+40,z+40);}}
  if(n&&typeof BLD2!=='undefined')BLD2.kn=null;
  return n;
}
async function poi2Power(wx,wz){
  const q=POI2.q;if(q.busy)return;q.busy=true;q.n++;POI2.stat.q++;q.cx=wx;q.cz=wz;const lat=oLat-wz/M_PER_LAT,lon=oLon+wx/mPerLon,ck='pw2_'+lat.toFixed(2)+'_'+lon.toFixed(2);
  try{let c=null;try{c=typeof cacheGet==='function'?await cacheGet(ck):null;}catch(e){}if(c&&c.elements){POI2.stat.cache++;poi2Plants(c.elements);q.st=2;return;}
    const ll=lat.toFixed(5)+','+lon.toFixed(5),body='data='+encodeURIComponent('[out:json][timeout:25];(nwr["power"="plant"](around:12000,'+ll+');node["power"="generator"]["generator:source"="wind"](around:12000,'+ll+'););out center;');
    const ctrls=[];let tid=null;
    try{const tasks=MIRRORS.map(u=>{const c=new AbortController();ctrls.push(c);return fetch(u,{method:'POST',body:body,signal:c.signal}).then(r=>{if(!r.ok)throw new Error('http '+r.status);return r.json();});});
      const j=await Promise.race([anyOf(tasks),new Promise((_,rej)=>{tid=setTimeout(()=>rej(new Error('timeout')),16000);})]);
      if(!j||!j.elements)throw new Error('empty');poi2Plants(j.elements);try{if(typeof cacheSet==='function')cacheSet(ck,{elements:j.elements});}catch(_){}q.st=2;}
    finally{clearTimeout(tid);ctrls.forEach(c=>{try{c.abort();}catch(_){}});}
  }catch(e){POI2.stat.qErr=String(e&&e.message||e).slice(0,60);q.st=3;}
  finally{q.busy=false;}
}
function poi2Step(G,dt){
  if(!poi2On())return;const q=POI2.q;q.t+=dt;
  /* запит станцій: через 4 с після старту, далі — коли гравець відійшов на 8 км від місця попереднього запиту (до 5 разів за гру) */
  if(!q.busy&&q.t>4&&q.n<5&&typeof oLat!=='undefined'&&typeof MIRRORS!=='undefined'){const P=G.player.pos,wx=P.x+SALT.ox,wz=P.z+SALT.oz;
    if(q.cx==null||Math.hypot(wx-q.cx,wz-q.cz)>8000||(q.st===3&&q.t-q.ft>90)){q.ft=q.t;poi2Power(wx,wz);}}
  if(POI2.wind.length){const c=G.camera.position;let dead=0;for(const w of POI2.wind){if(!w.g.parent){dead++;continue;}if(Math.abs(w.g.position.x-c.x)>1200||Math.abs(w.g.position.z-c.z)>1200)continue;w.rot.rotation.z+=dt*w.sp;}
    if(dead>8)POI2.wind=POI2.wind.filter(w=>w.g.parent);}
}
