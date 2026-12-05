/* ===== 1143: літаки на аеродромах (прапорець SALT_FEAT.apark) =====
   На перонах аеродромів із мапи (poi2) стоять винищувачі (той самий зразок a_ftr): ряд уздовж краю перону, до п'яти бортів, носом до перону;
   зразок — «у польоті», тож шасі дороблено кодом (три стійки з колесами). Поруч із пероном, де є рівне вільне місце, — до двох укриттів
   (зразок користувача «hardened aircraft shelter»), у більшості з них теж стоїть літак.
   Чиї літаки: квадрат кампанії наш — наші (синьо-жовтий прапорець на кілі), інакше — ворожі (триколор); без кампанії — за зоною боїв.
   Ворожі можна знищити на землі будь-чим (кулі, РПГ, дрон, удар гелікоптера чи винищувача за захватом): беруться в захват як «літак на стоянці»,
   горять і лишаються обгорілими. Наші — не ціль; за влучання по них радіо попереджає. У тепловізор літак на стоянці холодний (двигун не працює).
   Знищений літак не з'являється знову до кінця гри. Вимкнути: ?off=apark. */
const APARK={list:[],dead:new Set(),stat:{apron:0,jets:0,own:0,foe:0,shelter:0,inShelter:0,killed:0,ownHit:0},sayT:-99,gear:null};
function aparkSide(wx,wz){
  try{if(SALT_FEAT.camp!==false&&typeof campLoad==='function'&&typeof CAMP!=='undefined'){const D=campLoad(),C=CAMP.C;if(D.cells[Math.floor(wx/C)+'|'+Math.floor(wz/C)])return 'own';if(Object.keys(D.cells).length)return 'enemy';}}catch(e){}
  try{return g2War(wx-SALT.ox,wz-SALT.oz)>.45?'enemy':'own';}catch(e){return 'own';}
}
function aparkH(a,b,k){const n=Math.sin(a*12.9898+b*78.233+k*37.719)*43758.5453;return n-Math.floor(n);}
/* план перону: місця стоянки (світові координати), один раз на перон */
function aparkPlan(q){
  if(q.park)return q.park;const P=q.park={spots:[],sh:[],side:aparkSide(q.cx,q.cz)},ring=q.ring;if(!ring||ring.length<4)return P;
  let bl=0,ux=1,uz=0;for(let i=0;i+1<ring.length;i++){const dx=ring[i+1].x-ring[i].x,dz=ring[i+1].z-ring[i].z,l=Math.hypot(dx,dz);if(l>bl){bl=l;ux=dx/l;uz=dz/l;}}
  const nx=-uz,nz=ux;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of ring){const dx=p.x-q.cx,dz=p.z-q.cz,u=dx*ux+dz*uz,v=dx*nx+dz*nz;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const W=(u,v)=>[q.cx+ux*u+nx*v,q.cz+uz*u+nz*v],inR=(u,v)=>{const p=W(u,v);return pip2D(p[0],p[1],ring);};
  const okSpot=(u,v)=>inR(u,v)&&inR(u-7,v-6)&&inR(u+7,v-6)&&inR(u-7,v+6)&&inR(u+7,v+6)&&!(typeof poi2PavedW==='function'&&poi2PavedW(W(u,v)[0],W(u,v)[1],4,null,['runway','taxiway']));
  let best=[],bv=0;if(v1-v0>24&&u1-u0>34)for(const v of [v0+13,v1-13]){const L=[];for(let u=u0+14;u<=u1-14;u+=19)if(okSpot(u,v))L.push(u);(P.dbg||(P.dbg={uv:[Math.round(u1-u0),Math.round(v1-v0)],rows:[]})).rows.push(L.length);if(L.length>best.length){best=L;bv=v;}}
  const sg=bv<(v0+v1)/2?1:-1,hx=nx*sg,hz=nz*sg,yaw=Math.atan2(hx,hz);
  const sk=Math.floor(aparkH(q.cx,q.cz,7)*7);best.slice(0,5).forEach((u,i)=>{if(i===sk&&best.length>2)return;const p=W(u,bv);   // одне місце з п'яти може бути порожнім
  P.spots.push({x:p[0],z:p[1],yaw:yaw+(aparkH(q.cx,q.cz,i+9)-.5)*.08,k:Math.round(p[0])+'|'+Math.round(p[1])});});
  /* укриття: за краєм перону, відкритим боком до нього */
  if(best.length)for(const u of [u0+(u1-u0)*.25,u0+(u1-u0)*.75]){if(P.sh.length>=2)break;const v=bv-sg*36,p=W(u,v);P.sh.push({x:p[0],z:p[1],hx:hx,hz:hz,k:'s'+Math.round(p[0])+'|'+Math.round(p[1]),jet:aparkH(p[0],p[1],3)<.75});}
  APARK.stat.apron++;return P;
}
function aparkGear(T){
  if(APARK.gear)return APARK.gear;const st=new T.CylinderGeometry(.06,.06,1,8).translate(0,.5,0),wh=new T.CylinderGeometry(.27,.27,.16,14).rotateZ(Math.PI/2);
  return APARK.gear={st:st,wh:wh,ms:new T.MeshStandardMaterial({color:0x9aa0a4,roughness:.4,metalness:.7}),mw:new T.MeshStandardMaterial({color:0x151515,roughness:.9})};
}
/* літак на землі: модель + шасі кодом + знищуваність + колайдери вздовж фюзеляжу */
function aparkJet(ch,s,side,inSh){
  const G=SALT.G,T=G.THREE,x=s.x-SALT.ox,z=s.z-SALT.oz;if(APARK.dead.has(s.k)||!jet2Ready())return null;if(!JET2.fin)jet2Fin();
  const A=ml2Air('a_ftr'),g=A.g,K=aparkGear(T),bb=A.M.bb,lift=1.25-bb[1],y=saltY(x,z)+(inSh?.12:.06);g.rotation.order='YXZ';g.position.set(x,y+lift,z);g.rotation.y=s.yaw;
  for(const q of [[0,bb[5]*.62],[-1.55,-bb[5]*.12],[1.55,-bb[5]*.12]]){const m=new T.Mesh(K.st,K.ms);m.position.set(q[0],-lift+.27,q[1]);m.scale.y=lift+bb[1]-.2;g.add(m);const w=new T.Mesh(K.wh,K.mw);w.position.set(q[0],-lift+.27,q[1]);w.castShadow=true;g.add(w);}
  const j={g:g,M:A.M,side:side};jet2Mark(T,j);
  const e=warDest(g,260,'jetpark');e.r=7;const o={g:g,e:e,ch:ch,s:s,side:side,bx:[]};
  e.ml2cb=()=>{APARK.dead.add(s.k);APARK.stat.killed++;try{if(side==='enemy'){warRadio('Ворожий літак на стоянці знищено!',3);sfx('taskOk',null,.6,1.1);}else warRadio('Це був наш літак…',3);}catch(_){}};   // обгорілий корпус лишається перешкодою
  const fx=Math.sin(s.yaw),fz=Math.cos(s.yaw);for(const d of [-6,-3,0,3,6]){const px=x+fx*d,pz=z+fz*d,r=d===0||d===-3?2.2:1.1;const b=g2Col(ch,px-r,y+.9,pz-r,px+r,y+(d<-4?4.6:3),pz+r,'metal');if(b)o.bx.push(b);}e.boxes=o.bx;                                                                  // колайдери належать запису руйнування: куля, що влучила в корпус, рахується як влучання в літак
  APARK.list.push(o);APARK.stat.jets++;APARK.stat[side==='own'?'own':'foe']++;if(inSh)APARK.stat.inShelter++;return o;
}
function aparkBuild(ch,B){
  if(SALT_FEAT.apark===false||!B.near||typeof POI2==='undefined'||!POI2.ar||!POI2.ar.length||!SALT.G)return;if(!jet2Ready()){try{if(typeof ml2Miss==='function')ml2Miss(ch,'air');}catch(e){}return;}
  const ox=SALT.ox,oz=SALT.oz,X0=B.X0,Z0=B.Z0,X1=X0+B.CH,Z1=Z0+B.CH,T=SALT.G.THREE;
  for(const q of POI2.ar){if(q.k!=='apron'||!q.bb)continue;if(q.bb[2]-ox<X0-60||q.bb[0]-ox>X1+60||q.bb[3]-oz<Z0-60||q.bb[1]-oz>Z1+60)continue;const P=aparkPlan(q);
    for(const s of P.spots){const x=s.x-ox,z=s.z-oz;if(x<X0||x>=X1||z<Z0||z>=Z1)continue;try{aparkJet(ch,s,P.side,false);}catch(e){console.warn('apark jet',e);}}
    for(const s of P.sh){const x=s.x-ox,z=s.z-oz;if(x<X0||x>=X1||z<Z0||z>=Z1)continue;
      try{let ok=saltFree(x,z,21)&&!saltInBld(x,z)&&!(typeof poi2PavedW==='function'&&poi2PavedW(s.x,s.z,19,null,null));const h0=saltH(x,z);
        for(let a=0;a<6.28&&ok;a+=.785){const px=x+Math.cos(a)*19,pz=z+Math.sin(a)*19,c=g2Land(px,pz);if(c===6||c===7||c===8||Math.abs(saltH(px,pz)-h0)>1.6||(typeof poi2PavedW==='function'&&poi2PavedW(px+ox,pz+oz,1,null,null)))ok=false;}
        if(!ok)continue;const ph=SALT.t.physics,b0=ph.boxes.length,yaw=Math.atan2(s.hx,s.hz)+(APARK.shYaw||0),C={T:T,t:SALT.t,kit:SALT.kit,ch:ch};
        const g=mlPlace(C,'has',x,z,yaw,{sit:'max',dy:-.04,plinth:1,tag:'bld',surf:'concrete'});if(g&&g.parent===SALT.kit.dynRoot){ch.objs.push(g);for(const b of ph.boxes.slice(b0))ch.boxes.push(b);}
        SALT.taken.push({x:x,z:z,r:22,ck:ch});APARK.stat.shelter++;
        if(s.jet)aparkJet(ch,{x:s.x,z:s.z,yaw:Math.atan2(s.hx,s.hz),k:s.k},P.side,true);}catch(e){console.warn('apark shelter',e);}}}
}
if(typeof g2Add==='function')g2Add('apark',aparkBuild);
function aparkInit(G){
  try{if(typeof WAR_LBL!=='undefined')WAR_LBL.jetp='літак на стоянці';}catch(e){}
  if(typeof warTargets==='function'){const o=warTargets;warTargets=function(G2){const out=o.apply(this,arguments);try{if(SALT_FEAT.apark!==false)for(const a of APARK.list)if(a.side==='enemy'&&!a.e.dead)out.push({ref:a,kind:'jetp',h:4.5,w:14,c:()=>WAR._c.copy(a.e.c)});}catch(e){}return out;};}
}
function aparkStep(G,dt){
  if((APARK.cT=(APARK.cT||0)-dt)>0)return;APARK.cT=1;
  for(let i=APARK.list.length-1;i>=0;i--){const a=APARK.list[i];if(SALT.chunks.get(saltChunkKey(a.ch.ix,a.ch.iz))===a.ch)continue;try{G.scene.remove(a.g);const q=DEST.list.indexOf(a.e);if(q>=0)DEST.list.splice(q,1);}catch(e){}APARK.list.splice(i,1);}
}
x43Mod('apark',aparkInit,aparkStep);
