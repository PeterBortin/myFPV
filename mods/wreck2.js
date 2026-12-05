/* ===== 1142: іржава рештка легковика (прапорець SALT_FEAT.wreck2) =====
   Зразок користувача «Rusted Car» (кузов + чотири сидіння), запечений у WR42D: прибрано зайві лінії й дрібне сміття з експорту, сидіння,
   що стояли збоку від кузова, поставлено всередину, масштаб — справжній легковик (довжина ≈4,1 м). Текстура іржі — з архіву користувача (512 px,
   написів і номерів немає), сидіння — шкіра. Кузов без коліс і дверей лежить на землі, крізь вікна видно салон.
   Де лежить (лише додається): двори приватного сектору біля хат; узбіччя й кювети в зоні боїв (під кутом до дороги, трохи перекошена);
   зрідка — край поля біля дороги. До двох на ділянку. Колізія: нижня частина кузова й дах — коробками (вікна лишаються прострільними). */
const WR2={geo:null,mats:null,stat:{yard:0,road:0,field:0}};
function wr2Res(T){
  if(WR2.geo)return true;if(typeof WR42D==='undefined')return false;
  WR2.geo=[x42Geo(T,WR42D.body),x42Geo(T,WR42D.seats)];
  const tl=new T.TextureLoader(),tx=tl.load(WR42D.tex),ts=tl.load(WR42D.tex2);for(const t of [tx,ts]){try{t.colorSpace=T.SRGBColorSpace;}catch(e){}try{t.anisotropy=4;}catch(e){}t.wrapS=t.wrapT=T.RepeatWrapping;}
  WR2.mats=[0x9c8f84,0x776d65,0xa49d8b].map(c=>new T.MeshStandardMaterial({map:tx,color:c,roughness:.93,metalness:.28,side:T.DoubleSide}));
  WR2.mSeat=new T.MeshStandardMaterial({map:ts,roughness:.86,metalness:0,side:T.DoubleSide});return true;
}
function wr2Put(ch,x,z,yaw,R,tilt){
  const G=SALT.G,T=G.THREE,g=new T.Group(),b=new T.Mesh(WR2.geo[0],WR2.mats[(R()*3)|0]),s=new T.Mesh(WR2.geo[1],WR2.mSeat);b.castShadow=true;b.receiveShadow=true;s.receiveShadow=true;g.add(b);g.add(s);
  const c=Math.cos(yaw),sn=Math.sin(yaw),fz=1.9;let y=1e9;for(const q of [[-1,-1],[1,-1],[1,1],[-1,1]]){const lx=q[0]*.7,lz=q[1]*fz;y=Math.min(y,saltY(x+lx*c+lz*sn,z-lx*sn+lz*c));}
  g.position.set(x,y-.04,z);g.rotation.order='YXZ';g.rotation.set(tilt?(R()-.5)*.1:0,yaw,tilt?(R()-.5)*.12:0);g.userData.noMerge=true;SALT.kit.dynRoot.add(g);ch.objs.push(g);
  const ac=Math.abs(c),as=Math.abs(sn);
  for(const o of [-1.35,0,1.35]){const px=x+sn*o,pz=z+c*o,hx=ac*.76+as*.68,hz=as*.76+ac*.68;g2Col(ch,px-hx,y-.05,pz-hz,px+hx,y+.78,pz+hz,'metal');if(Math.abs(o)<1)g2Col(ch,px-hx*.9,y+1.16,pz-hz*.9,px+hx*.9,y+1.46,pz+hz*.9,'metal');}
  SALT.taken.push({x:x,z:z,r:2.6,ck:ch});return g;
}
function wr2Build(ch,B){
  if(SALT_FEAT.wreck2===false||!B.near||!SALT.G)return;const T=SALT.G.THREE;if(!wr2Res(T))return;const R=B.rnd,lite=!!(SALT.droneOnly||SALT.lite),I=g2War(B.X0+B.CH/2,B.Z0+B.CH/2);let made=0;const mine=[];
  const pick=()=>[B.X0+4+R()*(B.CH-8),B.Z0+4+R()*(B.CH-8)];
  const ok=(x,z)=>{try{if(!saltFree(x,z,2.6)||saltInBld(x,z))return false;if(typeof k12Clear==='function'&&!k12Clear(x,z,5))return false;for(const q of mine)if(Math.hypot(q[0]-x,q[1]-z)<8)return false;
    for(const q of SALT.taken)if(q.ck===ch&&Math.hypot(q.x-x,q.z-z)<(q.r||2)+2.4)return false;const c=g2Land(x,z);return c>=0&&c!==6&&c!==8&&c!==9;}catch(e){return false;}};
  /* двір біля хати */
  if(R()<(lite?.1:.2))for(let k=0;k<20;k++){const p=pick(),x=p[0],z=p[1];if(g2Land(x,z)!==3)continue;const rd=g2RoadDist(x,z);if(rd.d<4)continue;
    let nb=false;try{for(const b of SALT.near)if(b.type==='house'&&Math.hypot(b.cx-x,b.cz-z)<b.hw+b.hd+14){nb=true;break;}}catch(e){}if(!nb||!ok(x,z))continue;
    const yaw=(rd.ux!=null?Math.atan2(rd.ux,rd.uz):0)+((R()*4)|0)*Math.PI/2+(R()-.5)*.35;wr2Put(ch,x,z,yaw,R,false);mine.push(p);made++;WR2.stat.yard++;break;}
  /* узбіччя в зоні боїв */
  if(made<2&&R()<(I>.25?.3:.04)*(lite?.6:1))for(let k=0;k<24;k++){const p=pick(),x=p[0],z=p[1],rd=g2RoadDist(x,z);if(rd.ux==null||rd.d<2.4||rd.d>6.5||!ok(x,z))continue;
    const yaw=Math.atan2(rd.ux,rd.uz)+(R()<.5?0:Math.PI)+(R()-.5)*1.1;wr2Put(ch,x,z,yaw,R,true);mine.push(p);made++;WR2.stat.road++;break;}
  /* край поля біля дороги */
  if(made<2&&R()<(lite?.02:.05))for(let k=0;k<14;k++){const p=pick(),x=p[0],z=p[1];if(g2Land(x,z)!==1)continue;const rd=g2RoadDist(x,z);if(rd.d<3||rd.d>12||!ok(x,z))continue;
    wr2Put(ch,x,z,R()*6.283,R,true);made++;WR2.stat.field++;break;}
}
if(typeof g2Add==='function')g2Add('wreck2',wr2Build);
