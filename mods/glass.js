/* ===== 1141: скло будинків і машин б'ється (прапорець SALT_FEAT.glass) =====
   Вікно будинку — чотирикутник у спільному меші скла ділянки (saltChunkBuildings): під час побудови записується, де саме в меші він лежить і де стоїть
   (сітка 6 м). Куля гравця чи ворога, осколок, вибух поруч — шибка зникає (вершини стягуються в точку), за нею лишається темна кімната;
   летять скалки (одна InstancedMesh на всю гру), дзенькіт рушія й дрібний дощ скла (синтез). Розбиті вікна пам'ятаються й після перебудови ділянки.
   Машини: злиті з ділянкою (скло — діапазони вершин DEST), окремі (техніка, авто гравця) і трафік: куля, що пройшла крізь шибку, вибиває цю шибку
   (трикутники скла довкола точки); вибух поруч — усе скло. Скло зупинок і кіосків (той самий матеріал) — так само. Броня — ні. */
const GLS={cs:6,m:new Map(),pend:[],broken:new Set(),n:0,sh:null,mats:null,stat:{reg:0,brk:0,car:0,shard:0,blast:0}};
function glsWKey(x,y,z){return Math.round((x+SALT.ox)*4)+'|'+Math.round(y*4)+'|'+Math.round((z+SALT.oz)*4);}
/* з saltChunkBuildings, перед quad(win,…): bk — кошик скла, далі центр вікна (координати гри), уздовж стіни, нормаль, ширина, висота */
function glsReg(bk,x,y,z,ux,uz,nx,nz,w,hh,ch){if(SALT_FEAT.glass===false||!bk)return;GLS.pend.push({b:bk,s:bk.p.length/3,x:x,y:y,z:z,ux:ux,uz:uz,nx:nx,nz:nz,w:w,hh:hh,ck:ch,m:null,dead:false,key:''});}
/* з циклу кошик → меш: прив'язати записані вікна до готового меша */
function glsMesh(m,bk,ch){
  if(!GLS.pend.length)return;
  for(const q of GLS.pend){if(q.b!==bk)continue;q.b=null;q.m=m;q.key=glsWKey(q.x,q.y,q.z);const k=(Math.floor(q.x/GLS.cs)+32768)*65536+(Math.floor(q.z/GLS.cs)+32768);
    let l=GLS.m.get(k);if(!l)GLS.m.set(k,l=[]);l.push(q);GLS.n++;GLS.stat.reg++;if(GLS.broken.has(q.key))glsCollapse(q);}
  GLS.pend.length=0;
}
function glsInit(G){
  if(typeof saltOn==='function')saltOn('chunkDisposed',ch=>{GLS.m.forEach((l,k)=>{const n=l.filter(q=>q.ck!==ch);GLS.n-=l.length-n.length;if(n.length)GLS.m.set(k,n);else GLS.m.delete(k);});});
  G.events.on('impact',h=>{if(!h||!h.point||h.from!=='enemy'||!h.dir||!(h.dist>0)||SALT_FEAT.glass===false)return;
    try{const d=h.dir,o={x:h.point.x-d.x*h.dist,y:h.point.y-d.y*h.dist,z:h.point.z-d.z*h.dist};glsShot(o,d,h.dist,.8);}catch(e){}});
}
function glsCollapse(q){
  if(q.dead)return;q.dead=true;const m=q.m;if(!m||!m.geometry)return;const A=m.geometry.attributes.position;if(!A)return;const a=A.array,o=q.s*3;if(o+18>a.length)return;
  const x=a[o],y=a[o+1],z=a[o+2];for(let i=3;i<18;i+=3){a[o+i]=x;a[o+i+1]=y;a[o+i+2]=z;}A.needsUpdate=true;
}
function glsBreak(q,dx,dy,dz,pw){
  if(q.dead)return;glsCollapse(q);GLS.broken.add(q.key);if(GLS.broken.size>8000)GLS.broken.delete(GLS.broken.values().next().value);GLS.stat.brk++;
  glsShards(q.x,q.y,q.z,q.ux,q.uz,q.w,q.hh,dx,dy,dz,pw);glsSnd(q.x,q.y,q.z,Math.min(1,q.w*q.hh/1.6));
}
/* перша шибка на промені o→d до відстані maxT (+1,2 м: коробки будинку стоять біля стіни приблизно) */
function glsRay(o,d,maxT){
  let best=null,bt=maxT+1.2;const seen=GLS._s||(GLS._s=new Set());seen.clear();const L=Math.min(maxT+1.5,160),cs=GLS.cs;
  for(let s=0;s<=L;s+=cs*.5){const cx=Math.floor((o.x+d.x*s)/cs),cz=Math.floor((o.z+d.z*s)/cs);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=(cx+i+32768)*65536+(cz+j+32768);if(seen.has(k))continue;seen.add(k);const l=GLS.m.get(k);if(!l)continue;
      for(const q of l){if(q.dead||!q.m||!q.m.parent)continue;const den=d.x*q.nx+d.z*q.nz;if(Math.abs(den)<.02)continue;const t=((q.x-o.x)*q.nx+(q.z-o.z)*q.nz)/den;if(t<0||t>bt)continue;
        const hx=o.x+d.x*t-q.x,hy=o.y+d.y*t-q.y,hz=o.z+d.z*t-q.z;if(Math.abs(hx*q.ux+hz*q.uz)>q.w/2+.03||Math.abs(hy)>q.hh/2+.03)continue;bt=t;best=q;}}}
  return best;
}
function glsShot(o,d,dist,pw){if(SALT_FEAT.glass===false||!o||!d)return;const q=glsRay(o,d,dist||0);if(q)glsBreak(q,d.x,d.y,d.z,pw||1);}
/* вибух: вікна в радіусі R (ближчі — усі, далі — частина) і скло машин */
function glsBlast(at,R,rad){
  if(SALT_FEAT.glass===false)return;const cs=GLS.cs,x0=Math.floor((at.x-R)/cs),x1=Math.floor((at.x+R)/cs),z0=Math.floor((at.z-R)/cs),z1=Math.floor((at.z+R)/cs);let n=0;
  for(let ix=x0;ix<=x1;ix++)for(let iz=z0;iz<=z1;iz++){const l=GLS.m.get((ix+32768)*65536+(iz+32768));if(!l)continue;
    for(const q of l){if(q.dead||!q.m||!q.m.parent)continue;const dx=q.x-at.x,dy=q.y-at.y,dz=q.z-at.z,d=Math.hypot(dx,dy,dz);if(d>R||Math.random()>1-(d/R)*(d/R)*.85)continue;
      const k=1/(d||1),pw=1+3*(1-d/R);glsBreak(q,dx*k,dy*k+.2,dz*k,pw);if(++n>40)return;}}
  try{for(const e of DEST.list){if(e.dead||e.kind==='armor'||!e.c||e.c.distanceTo(at)>R*.8)continue;glsDestAll(e,at);}
    for(const c of LIFE.cars){if(c.wreck||!c.g||c.g.position.distanceTo(at)>R*.8)continue;glsObjAll(c.g,at);}}catch(e){}
  GLS.stat.blast++;
}
/* ── машини ── */
function glsMatSet(){
  if(GLS.mats)return GLS.mats;const s=new Set(),CM=SALT.res&&SALT.res.carM;
  if(CM){if(CM.glass)s.add(CM.glass);if(CM.tint)s.add(CM.tint);if(CM.gb)s.add(CM.gb);}try{const g=SALT.t&&SALT.t.mats&&SALT.t.mats.get('glass');if(g)s.add(g);}catch(e){}
  if(CM&&CM.gb)GLS.mats=s;return s;
}
/* влучання кулі в машину (cur — результат відрізка; veh — запис із проксі або null) */
function glsCar(o,d,cur,veh){
  if(!cur)return;let e=veh&&veh.e?veh.e:null,c=veh&&veh.c?veh.c:null;
  if(!e&&!c&&cur.box){for(const q of DEST.list)if(q.boxes&&q.boxes.indexOf(cur.box)>=0){e=q;break;}if(!e)for(const q of LIFE.cars)if(q.box===cur.box){c=q;break;}}
  if(e){if(e.kind==='armor'||e.name==='nrk'||e.dead&&!e.wreck)return;if(e.obj)glsObjRay(e.obj,o,d,cur.dist);else glsDestRay(e,o,d,cur.dist);}
  else if(c&&!c.wreck)glsObjRay(c.g,o,d,cur.dist);
}
/* злиті з ділянкою: перетин променя з трикутниками скла (Мьоллер–Трумбор), шибка — трикутники цього скла в межах 0,85 м від точки */
function glsDestRay(e,o,d,t0){
  const S=glsMatSet();let best=null,bt=t0+3.2;
  for(const r of e.ranges||[]){if(!r.mesh||!S.has(r.mat))continue;const a=r.mesh.geometry.attributes.position.array;
    for(let i=r.s;i+2<r.s+r.c;i+=3){const k=i*3,t=glsTri(o,d,a,k);if(t>Math.max(0,t0-.6)&&t<bt){bt=t;best={r:r,k:k};}}}
  if(!best)return false;const a=best.r.mesh.geometry.attributes.position.array,px=o.x+d.x*bt,py=o.y+d.y*bt,pz=o.z+d.z*bt;glsCut(best.r,px,py,pz,.85);
  GLS.stat.car++;glsShards(px,py,pz,1,0,.6,.4,d.x,d.y,d.z,.8);glsSnd(px,py,pz,.6);return true;
}
function glsTri(o,d,a,k){
  const e1x=a[k+3]-a[k],e1y=a[k+4]-a[k+1],e1z=a[k+5]-a[k+2],e2x=a[k+6]-a[k],e2y=a[k+7]-a[k+1],e2z=a[k+8]-a[k+2];
  const px=d.y*e2z-d.z*e2y,py=d.z*e2x-d.x*e2z,pz=d.x*e2y-d.y*e2x,det=e1x*px+e1y*py+e1z*pz;if(Math.abs(det)<1e-9)return -1;const inv=1/det;
  const tx=o.x-a[k],ty=o.y-a[k+1],tz=o.z-a[k+2],u=(tx*px+ty*py+tz*pz)*inv;if(u<0||u>1)return -1;
  const qx=ty*e1z-tz*e1y,qy=tz*e1x-tx*e1z,qz=tx*e1y-ty*e1x,v=(d.x*qx+d.y*qy+d.z*qz)*inv;if(v<0||u+v>1)return -1;return (e2x*qx+e2y*qy+e2z*qz)*inv;
}
function glsCut(r,px,py,pz,R){
  const A=r.mesh.geometry.attributes.position,a=A.array,R2=R*R;let n=0;
  for(let i=r.s;i+2<r.s+r.c;i+=3){const k=i*3,cx=(a[k]+a[k+3]+a[k+6])/3,cy=(a[k+1]+a[k+4]+a[k+7])/3,cz=(a[k+2]+a[k+5]+a[k+8])/3;
    if((cx-px)*(cx-px)+(cy-py)*(cy-py)+(cz-pz)*(cz-pz)>R2)continue;a[k+3]=a[k+6]=a[k];a[k+4]=a[k+7]=a[k+1];a[k+5]=a[k+8]=a[k+2];n++;}
  if(n)A.needsUpdate=true;return n;
}
function glsDestAll(e,at){const S=glsMatSet();if(e.obj){glsObjAll(e.obj,at);return;}let hit=false;
  for(const r of e.ranges||[]){if(!r.mesh||!S.has(r.mat)||r.glsGone)continue;r.glsGone=true;const A=r.mesh.geometry.attributes.position,a=A.array;
    for(let i=r.s;i+2<r.s+r.c;i+=3){const k=i*3;a[k+3]=a[k+6]=a[k];a[k+4]=a[k+7]=a[k+1];a[k+5]=a[k+8]=a[k+2];}A.needsUpdate=true;hit=true;}
  if(hit&&e.c){const dx=e.c.x-at.x,dz=e.c.z-at.z,l=Math.hypot(dx,dz)||1;glsShards(e.c.x,e.c.y+.5,e.c.z,1,0,1.6,.6,dx/l,.3,dz/l,2.2);glsSnd(e.c.x,e.c.y+.6,e.c.z,1);GLS.stat.car++;}}
/* окремий об'єкт (геометрія може бути спільною з іншими машинами — тому меш скла ховається, а не правиться) */
function glsObjRay(obj,o,d,t0){
  const G=SALT.G,T=G.THREE,S=glsMatSet(),rc=GLS.rc||(GLS.rc=new T.Raycaster()),L=[];obj.traverse(q=>{if(q.isMesh&&q.visible&&S.has(q.material))L.push(q);});if(!L.length)return false;
  rc.set(GLS._o?GLS._o.set(o.x,o.y,o.z):(GLS._o=new T.Vector3(o.x,o.y,o.z)),GLS._d?GLS._d.set(d.x,d.y,d.z):(GLS._d=new T.Vector3(d.x,d.y,d.z)));rc.near=Math.max(0,t0-.8);rc.far=t0+3.2;
  obj.updateMatrixWorld(true);const h=rc.intersectObjects(L,false)[0];if(!h)return false;h.object.visible=false;GLS.stat.car++;
  glsShards(h.point.x,h.point.y,h.point.z,1,0,.7,.45,d.x,d.y,d.z,.8);glsSnd(h.point.x,h.point.y,h.point.z,.6);return true;
}
function glsObjAll(obj,at){const S=glsMatSet();let p=null;obj.traverse(q=>{if(q.isMesh&&q.visible&&S.has(q.material)){q.visible=false;p=q;}});
  if(p){const v=obj.position,dx=v.x-at.x,dz=v.z-at.z,l=Math.hypot(dx,dz)||1;glsShards(v.x,v.y+1,v.z,1,0,1.6,.6,dx/l,.3,dz/l,2.2);glsSnd(v.x,v.y+1,v.z,1);GLS.stat.car++;}}
/* ── скалки: одна InstancedMesh ── */
function glsShInit(){
  if(GLS.sh)return GLS.sh;const G=SALT.G,T=G.THREE,N=280,g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([-.05,-.04,0,.06,-.03,0,-.01,.07,0, .06,-.03,0,.035,.05,0,-.01,.07,0],3));g.computeVertexNormals();
  const mt=new T.MeshStandardMaterial({color:0xa9bcc2,roughness:.06,metalness:.4,transparent:true,opacity:.6,side:T.DoubleSide,depthWrite:false});
  const im=new T.InstancedMesh(g,mt,N);im.count=0;im.frustumCulled=false;im.userData.noMerge=true;im.name='x41-shards';im.renderOrder=2;G.scene.add(im);
  GLS.sh={im:im,N:N,a:[],m4:new T.Matrix4(),q:new T.Quaternion(),e:new T.Euler(),s:new T.Vector3(),p:new T.Vector3()};return GLS.sh;
}
function glsShards(x,y,z,ux,uz,w,hh,dx,dy,dz,pw){
  const S=glsShInit(),n=Math.max(6,Math.min(22,Math.round(w*hh*9)));
  for(let i=0;i<n;i++){if(S.a.length>=S.N)S.a.shift();const a=(Math.random()-.5)*w,b=(Math.random()-.5)*hh,sp=(.5+Math.random())*pw*1.6;
    S.a.push({x:x+ux*a,y:y+b,z:z+uz*a,vx:dx*sp+(Math.random()-.5)*1.4,vy:dy*sp+Math.random()*1.2,vz:dz*sp+(Math.random()-.5)*1.4,rx:Math.random()*6,ry:Math.random()*6,rz:Math.random()*6,
      wx:(Math.random()-.5)*16,wy:(Math.random()-.5)*16,wz:(Math.random()-.5)*16,t:0,life:2.5+Math.random()*2,sc:.5+Math.random()*.9,rest:false});}
  GLS.stat.shard+=n;
}
function glsStep(G,dt){
  const S=GLS.sh;if(!S||!S.a.length){if(S&&S.im.count){S.im.count=0;}return;}const A=S.a,rel=!!SALT.relief;let n=0;
  for(let i=A.length-1;i>=0;i--){const s=A[i];s.t+=dt;if(s.t>s.life){A.splice(i,1);continue;}
    if(!s.rest){s.vy-=9.8*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.z+=s.vz*dt;s.rx+=s.wx*dt;s.ry+=s.wy*dt;s.rz+=s.wz*dt;
      const g=(rel?saltY(s.x,s.z):saltH(s.x,s.z))+.006;if(s.y<=g){s.y=g;if(Math.abs(s.vy)>2.2&&Math.random()<.5){s.vy*=-.25;s.vx*=.4;s.vz*=.4;}else{s.rest=true;s.rx=Math.PI/2;s.rz=0;}}}}
  for(let i=0;i<A.length&&n<S.N;i++){const s=A[i],k=s.t>s.life-.4?Math.max(0,(s.life-s.t)/.4):1;S.e.set(s.rx,s.ry,s.rz);S.q.setFromEuler(S.e);S.s.setScalar(s.sc*k);S.p.set(s.x,s.y,s.z);
    S.m4.compose(S.p,S.q,S.s);S.im.setMatrixAt(n++,S.m4);}
  S.im.count=n;S.im.instanceMatrix.needsUpdate=true;
}
/* звук: дзенькіт рушія + дрібний дощ скла (синтез) */
function glsSnd(x,y,z,sz){
  const G=SALT.G,p={x:x,y:y,z:z};try{G.audio.play('impact_glass',{pos:p,gain:.9+.3*sz,pitch:.82+Math.random()*.2});if(sz>.5)G.audio.play('impact_glass',{pos:p,gain:.7,pitch:.62+Math.random()*.15,delay:.05});}catch(e){}
  const b=x41Buf('grain',.9,(a,sr,n)=>{for(let k=0;k<70;k++){const t0=Math.pow(Math.random(),1.6)*.75,f=2600+Math.random()*5200,m=Math.round((.008+Math.random()*.03)*sr),o=Math.round(t0*sr),g=(1-t0/.9)*(.3+Math.random()*.7);
    for(let i=0;i<m&&o+i<n;i++)a[o+i]+=Math.sin(2*Math.PI*f*i/sr)*Math.exp(-i/(m*.25))*g;}});
  const c=x41Ctx();if(b&&c)x41Play(b,{pos:p,gain:.35+.4*sz,ref:5,when:c.currentTime+.12,rate:.9+Math.random()*.2});
}
