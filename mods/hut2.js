/* ===== 1142: дерев'яні хати, зібрані кодом за зразком користувача WoodHouse (прапорець SALT_FEAT.hut2) =====
   Від зразка — пропорції й склад: дощані стіни, двосхилий дах із ґонтом, кам'яний цоколь, вікно з хрестовиною, двері з порогом і сходинками,
   кутові стовпи, вітрові дошки, що перехрещуються над гребенем. Сама модель — бруски й призми, текстури — кодом (дошки з волокнами й сучками,
   ґонт рядами з тінню нахлесту й лишайником, камінь на розчині). Три варіанти (тон дерева, ґонту, двері ліворуч чи праворуч).
   У хату можна зайти: двері прочинені всередину, підлога на цоколі, стіни — колайдери з прорізами (дерево кулі пробивають, як і решту дощок).
   Де стоять (лише додаються до наявних хатин kit12): двори приватного сектору й села біля хат (літня кухня, комора), край лісу біля поля
   (хатинка лісника). Хата завжди стоїть уздовж осей світу — так колайдери стін точні. Ворожий штаб може використати її як точку двору. */
const HUT2={geo:[],mats:null,tex:null,anc:[],stat:{yard:0,forest:0}};
const HUT2_V=[{pl:0xffffff,sh:0xffffff,door:1},{pl:0xc6beb2,sh:0xcdbca4,door:-1},{pl:0xa9998a,sh:0xb7b9a0,door:1}];
/* ── текстури кодом ── */
function hut2Planks(T){
  const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),r=x42Rnd(4417),rows=10,h=S/rows;
  for(let i=0;i<rows;i++){const y0=i*h,R=70+r()*34,G2=R*.75+(r()-.5)*4,B2=R*.55+(r()-.5)*4;x.fillStyle='rgb('+(R|0)+','+(G2|0)+','+(B2|0)+')';x.fillRect(0,y0,S,h);   // відтінок дошки — лише світліше чи темніше, без рожевого й зеленого
    for(let k=0;k<46;k++){const yy=y0+2+r()*(h-4),a=r()*6,w=.6+r()*1.4;x.strokeStyle=r()<.7?'rgba(28,18,10,'+(.1+r()*.18)+')':'rgba(210,180,140,'+(.06+r()*.08)+')';x.lineWidth=w;x.beginPath();x.moveTo(0,yy);
      for(let px=0;px<=S;px+=32)x.lineTo(px,yy+Math.sin(px*.013+a)*1.6+Math.sin(px*.041+a*2)*.7);x.stroke();}
    for(let k=0;k<2;k++){if(r()<.5)continue;const kx=r()*S,ky=y0+h*(.3+r()*.4),rw=4+r()*7;x.fillStyle='rgba(30,18,10,.55)';x.beginPath();x.ellipse(kx,ky,rw,rw*.55,0,0,6.283);x.fill();x.strokeStyle='rgba(30,18,10,.25)';x.beginPath();x.ellipse(kx,ky,rw*1.9,rw*1.1,0,0,6.283);x.stroke();}
    const jx=r()*S;x.fillStyle='rgba(16,10,6,.7)';x.fillRect(jx,y0,2,h);
    x.fillStyle='rgba(12,8,4,.8)';x.fillRect(0,y0+h-3,S,3);x.fillStyle='rgba(255,230,200,.08)';x.fillRect(0,y0,S,1);}
  for(let k=0;k<26;k++){const gx=r()*S,gy=r()*S,R=30+r()*80,g=x.createRadialGradient(gx,gy,0,gx,gy,R);g.addColorStop(0,'rgba(150,148,138,.13)');g.addColorStop(1,'rgba(150,148,138,0)');x.fillStyle=g;for(const o of [-S,0,S])for(const p of [-S,0,S])x.fillRect(gx-R+o,gy-R+p,R*2,R*2);}
  return c;
}
function hut2Shingles(T){
  const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),r=x42Rnd(7703),rows=8,h=S/rows;x.fillStyle='#2b2723';x.fillRect(0,0,S,S);
  for(let i=0;i<rows;i++){const y0=i*h;let px=-(i%2)*30-r()*20;while(px<S){const w=38+r()*44,t=r(),R=t<.2?50:t<.8?64+r()*18:90,G2=R*.96,B2=R*.9;
      x.fillStyle='rgb('+(R|0)+','+(G2|0)+','+(B2|0)+')';x.fillRect(px+1.5,y0,w-3,h);
      for(let k=0;k<5;k++){x.strokeStyle='rgba(20,16,12,'+(.1+r()*.15)+')';x.lineWidth=1;const lx=px+3+r()*(w-6);x.beginPath();x.moveTo(lx,y0+2);x.lineTo(lx+(r()-.5)*3,y0+h-4);x.stroke();}
      const g=x.createLinearGradient(0,y0+h-16,0,y0+h);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.45)');x.fillStyle=g;x.fillRect(px+1.5,y0+h-16,w-3,16);
      x.fillStyle='rgba(255,240,220,.07)';x.fillRect(px+1.5,y0,w-3,2);
      if(r()<.18){x.fillStyle='rgba(150,160,80,'+(.25+r()*.25)+')';for(let k=0;k<8;k++){x.beginPath();x.arc(px+r()*w,y0+r()*h,1+r()*3.5,0,6.283);x.fill();}}
      px+=w;}}
  return c;
}
function hut2Stones(T){
  const S=512,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),r=x42Rnd(3319);x.fillStyle='#57524a';x.fillRect(0,0,S,S);
  let y=0;while(y<S){const h=40+r()*34;let px=-r()*40;while(px<S){const w=48+r()*70,t=90+r()*60;x.fillStyle='rgb('+(t|0)+','+((t*.95)|0)+','+((t*.86)|0)+')';
      const rr=Math.min(w,h)*.3;x.beginPath();x.moveTo(px+rr+3,y+3);x.arcTo(px+w-3,y+3,px+w-3,y+h-3,rr);x.arcTo(px+w-3,y+h-3,px+3,y+h-3,rr);x.arcTo(px+3,y+h-3,px+3,y+3,rr);x.arcTo(px+3,y+3,px+w-3,y+3,rr);x.fill();
      const g=x.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'rgba(255,250,240,.12)');g.addColorStop(1,'rgba(0,0,0,.25)');x.fillStyle=g;x.fill();px+=w;}y+=h;}
  x42Grain(x,S,.12,3320);
  return c;
}
function hut2Mats(T){
  if(HUT2.mats)return HUT2.mats;const P=hut2Planks(T),Sh=hut2Shingles(T),St=hut2Stones(T);HUT2.tex={pl:P,sh:Sh,st:St};
  const tp=x42Tex(T,P),ts=x42Tex(T,Sh),tt=x42Tex(T,St),S=o=>new T.MeshStandardMaterial(Object.assign({roughness:.9,metalness:0},o));
  HUT2.mats=HUT2_V.map(v=>[S({map:tp,color:v.pl}),S({map:ts,color:v.sh}),S({map:tt}),S({map:tp,color:0x6a5a4a}),S({map:tp,color:0x8a7a68}),S({color:0x2a3438,roughness:.12,metalness:.5,transparent:true,opacity:.42,depthWrite:false})]);
  return HUT2.mats;
}
/* ── будівник: бруски з UV у метрах (у кожного матеріалу свій масштаб), повороти Euler YXZ.
   Грань бруска: a→b — вісь u (на бічних гранях горизонталь, на верхній/нижній — уздовж x), a→d — вісь v; vert — дошки вертикально ── */
function hut2Geo(T,vi){
  if(HUT2.geo[vi])return HUT2.geo[vi];const V=HUT2_V[vi],dr=V.door,L=[[],[],[],[],[],[]],SC=[1.6,1.2,1.4,1.6,1.4,1],cols=[];
  const E=new T.Euler(),M=new T.Matrix4(),v=new T.Vector3();
  const FACE=[[1,0,3,2],[4,5,6,7],[0,4,7,3],[5,1,2,6],[2,3,7,6],[0,1,5,4]];                                  // −z, +z, −x, +x, +y, −y
  const box=(m,cx,cy,cz,hx,hy,hz,rx,ry,o)=>{o=o||{};E.set(rx||0,ry||0,0,'YXZ');M.makeRotationFromEuler(E);const C=[];
    for(const q of [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]){v.set(q[0]*hx,q[1]*hy,q[2]*hz).applyMatrix4(M);C.push([cx+v.x,cy+v.y,cz+v.z]);}
    FACE.forEach((f,i)=>{const mm=i===4&&o.top!=null?o.top:i===5&&o.bot!=null?o.bot:m;L[mm].push([C[f[0]],C[f[1]],C[f[2]],C[f[3]],!!o.vert,o.scl||SC[mm]]);});
    if(o.col)cols.push([cx-hx,cy-hy,cz-hz,cx+hx,cy+hy,cz+hz]);};
  /* трикутник фронтону: out — назовні в бік +x; vert — вертикальні дошки */
  const tri=(m,x,za,zb,ya,yb,toPlus,vert)=>{const a=[x,ya,za],b=[x,ya,zb],c=[x,yb,(za+zb)/2];L[m].push(toPlus?[a,c,b,null,vert,SC[m]]:[a,b,c,null,vert,SC[m]]);};
  const W=2.4,D=1.8,t=.12,y0=.35,y1=2.45,fl=.39,A=40*Math.PI/180,ov=.42,ey=y1-ov*Math.tan(A),rise=(D+ov)*Math.tan(A),ry=ey+rise,dx=1.12*dr,wx=-1.08*dr;
  box(2,0,(y0-.3)/2,0,W+.06,(y0+.3)/2,D+.06);cols.push([-W-.06,-.3,-D-.06,W+.06,fl,D+.06]);                     // цоколь (і підлога для ходьби)
  box(0,0,fl-.02,0,W-t,.02,D-t,0,0,{scl:1.2});                                                               // підлога
  box(0,0,(y0+y1)/2,-D+t/2,W,(y1-y0)/2,t/2,0,0,{col:1});                                                      // задня стіна
  /* бокові стіни: в одній — віконце */
  for(const sx of [-1,1]){const x=sx*(W-t/2);
    if(sx===-dr){const zw=0,hw=.32,wy0=1.45,wy1=1.95;box(0,x,(y0+y1)/2,(-D+zw-hw)/2,t/2,(y1-y0)/2,(zw-hw+D)/2,0,0,{col:1});box(0,x,(y0+y1)/2,(D+zw+hw)/2,t/2,(y1-y0)/2,(D-zw-hw)/2,0,0,{col:1});
      box(0,x,(y0+wy0)/2,zw,t/2,(wy0-y0)/2,hw,0,0,{col:1});box(0,x,(wy1+y1)/2,zw,t/2,(y1-wy1)/2,hw,0,0,{col:1});box(5,x,(wy0+wy1)/2,zw,.006,(wy1-wy0)/2,hw);
      for(const yy of [wy0-.03,wy1+.03])box(3,x+sx*.02,yy,zw,t/2+.03,.04,hw+.06);for(const zz of [-hw-.03,hw+.03])box(3,x+sx*.02,(wy0+wy1)/2,zw+zz,t/2+.03,(wy1-wy0)/2+.06,.04);box(3,x+sx*.02,(wy0+wy1)/2,zw,t/2+.01,(wy1-wy0)/2,.02);}
    else box(0,x,(y0+y1)/2,0,t/2,(y1-y0)/2,D,0,0,{col:1});}
  /* фасад: двері й вікно */
  const zf=D-t/2,dw=.43,dh=fl+1.85,ww=.46,wy0=1.2,wy1=1.95,segs=[[-W,Math.min(dx-dw,wx-ww)],[Math.min(dx+dw,wx+ww),Math.max(dx-dw,wx-ww)],[Math.max(dx+dw,wx+ww),W]];
  for(const q of segs)if(q[1]-q[0]>.01)box(0,(q[0]+q[1])/2,(y0+y1)/2,zf,(q[1]-q[0])/2,(y1-y0)/2,t/2,0,0,{col:1});
  box(0,dx,(dh+y1)/2,zf,dw,(y1-dh)/2,t/2,0,0,{col:1});box(0,dx,(y0+fl)/2,zf,dw,(fl-y0)/2,t/2);
  box(0,wx,(y0+wy0)/2,zf,ww,(wy0-y0)/2,t/2,0,0,{col:1});box(0,wx,(wy1+y1)/2,zf,ww,(y1-wy1)/2,t/2,0,0,{col:1});box(5,wx,(wy0+wy1)/2,zf,ww,(wy1-wy0)/2,.006);
  box(3,wx,wy0-.03,zf+.07,ww+.08,.04,t/2+.05);box(3,wx,wy1+.03,zf+.03,ww+.05,.04,t/2+.04);for(const xx of [-ww-.03,ww+.03])box(3,wx+xx,(wy0+wy1)/2,zf+.03,.04,(wy1-wy0)/2+.06,t/2+.03);
  box(3,wx,(wy0+wy1)/2,zf+.01,.025,(wy1-wy0)/2,t/2+.005);box(3,wx,(wy0+wy1)/2+.05,zf+.01,ww,.025,t/2+.005);
  for(const xx of [-dw-.04,dw+.04])box(3,dx+xx,(fl+dh)/2+.02,zf+.02,.045,(dh-fl)/2+.04,t/2+.04);box(3,dx,dh+.05,zf+.02,dw+.09,.05,t/2+.04);
  {const hx=dx-dr*dw,ph=1.3;box(4,hx+.42*dr*Math.cos(ph),fl+.925,zf-.03-.42*Math.sin(ph),.42,.915,.024,0,dr*ph,{vert:1});}     // двері прочинені всередину
  box(3,dx,.065,D+.42,.52,.065,.14,0,0,{col:1});box(3,dx,.13,D+.17,.52,.13,.11,0,0,{col:1});                   // сходинки 13 і 26 см, поріг — 39
  for(const sx of [-1,1])for(const sz of [-1,1])box(3,sx*(W-.03),(y0+y1+.05)/2,sz*(D-.03),.09,(y1-y0+.05)/2,.09,0,0,{vert:1});   // кутові стовпи
  /* фронтони: назовні вертикальні дошки, всередині — горизонтальні */
  for(const sx of [-1,1]){tri(0,sx*W,-D,D,y1,ry-.02,sx>0,true);tri(0,sx*(W-t),-D,D,y1,ry-.02,sx<0,false);}
  /* дах: два схили (зверху ґонт, знизу дошки), лобові дошки, гребінь, вітрові дошки з перехрестям над гребенем */
  const hl=(D+ov)/Math.cos(A),th=.065,nx=Math.sin(A),ny=Math.cos(A);
  for(const sz of [-1,1]){const mz=sz*(D+ov)/2,my=(ey+ry)/2;box(1,0,my-ny*th/2+.005,mz-sz*nx*th/2,W+.3,th/2,hl/2,-A,sz<0?0:Math.PI,{top:1,bot:3});box(3,0,ey-.06,sz*(D+ov),W+.32,.07,.025);}
  box(3,0,ry+.035,0,W+.33,.04,.12);
  for(const sx of [-1,1])for(const sz of [-1,1]){const ext=.34,mz=sz*((D+ov)/2-ext/2*Math.cos(A)),my=(ey+ry)/2+ext/2*Math.sin(A);box(3,sx*(W+.31),my-.06,mz,.022,.09,hl/2+ext/2,-A,sz<0?0:Math.PI);}
  box(0,-.55,fl+.42,-D+t+.2,1.05,.03,.18);box(3,-.55,fl+.2,-D+t+.2,1,.2,.16);                                // лава
  /* у геометрію: групи за матеріалом */
  const pos=[],nor=[],uv=[],groups=[],va=new T.Vector3(),vb=new T.Vector3(),vn=new T.Vector3();
  for(let m=0;m<L.length;m++){const st=pos.length/3;
    for(const q of L[m]){const a=q[0],b=q[1],c=q[2],d=q[3],vt=q[4],s=q[5];
      if(!d){va.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);vb.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);vn.crossVectors(va,vb).normalize();
        for(const p of [a,b,c]){pos.push(p[0],p[1],p[2]);nor.push(vn.x,vn.y,vn.z);uv.push((vt?p[1]:p[2])/s,(vt?p[2]:p[1])/s);}continue;}
      va.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);vb.set(d[0]-a[0],d[1]-a[1],d[2]-a[2]);const lu=va.length(),lv=vb.length();vn.crossVectors(va,vb).normalize();
      const U=[[0,0],[lu,0],[lu,lv],[0,lv]],P4=[a,b,c,d];
      for(const k of [0,1,2,0,2,3]){const p=P4[k],u=U[k];pos.push(p[0],p[1],p[2]);nor.push(vn.x,vn.y,vn.z);uv.push((vt?u[1]:u[0])/s,(vt?u[0]:u[1])/s);}}
    const n=pos.length/3-st;if(n)groups.push([st,n,m]);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  for(const q of groups)g.addGroup(q[0],q[1],q[2]);g.computeBoundingSphere();return HUT2.geo[vi]={g:g,cols:cols};
}
function hut2Put(ch,x,z,q,vi){
  const G=SALT.G,T=G.THREE,R=hut2Geo(T,vi),m=new T.Mesh(R.g,hut2Mats(T)[vi]);m.castShadow=true;m.receiveShadow=true;
  let y=1e9;for(const c of [[-2.5,-1.9],[2.5,-1.9],[2.5,1.9],[-2.5,1.9],[0,0]])y=Math.min(y,saltY(x+c[0],z+c[1]));
  const yaw=q*Math.PI/2;m.position.set(x,y,z);m.rotation.y=yaw;m.userData.noMerge=true;SALT.kit.dynRoot.add(m);ch.objs.push(m);
  const c=Math.round(Math.cos(yaw)),s=Math.round(Math.sin(yaw)),tr=(lx,lz)=>[x+lx*c+lz*s,z-lx*s+lz*c];
  for(const b of R.cols){const p0=tr(b[0],b[2]),p1=tr(b[3],b[5]);g2Col(ch,Math.min(p0[0],p1[0]),y+b[1],Math.min(p0[1],p1[1]),Math.max(p0[0],p1[0]),y+b[4],Math.max(p0[1],p1[1]),b[1]<0?'concrete':'wood');}
  SALT.taken.push({x:x,z:z,r:3.6,ck:ch});const f=tr(0,3.2);HUT2.anc.push({x:f[0],z:f[1],ch:ch});return m;
}
function hut2Build(ch,B){
  if(SALT_FEAT.hut2===false||!B.near||!SALT.G)return;const R=B.rnd,lite=!!(SALT.droneOnly||SALT.lite),T=SALT.G.THREE,o=new T.Vector3(),dn=new T.Vector3(0,-1,0);
  const pick=()=>[B.X0+5+R()*(B.CH-10),B.Z0+5+R()*(B.CH-10)];
  const ok=(x,z)=>{try{if(!saltFree(x,z,3.8)||saltInBld(x,z))return false;if(typeof k12Clear==='function'&&!k12Clear(x,z,9))return false;
      for(const q of SALT.taken)if(Math.hypot(q.x-x,q.z-z)<(q.r||2)+3.6)return false;
      for(const c of [[-2.5,-1.9],[2.5,-1.9],[2.5,1.9],[-2.5,1.9],[0,2.6]]){const k=g2Land(x+c[0],z+c[1]);if(k===6||k===7||k===8||k<0)return false;}
      const h0=saltY(x,z);for(const c of [[-2.5,-1.9],[2.5,-1.9],[2.5,1.9],[-2.5,1.9]])if(Math.abs(saltY(x+c[0],z+c[1])-h0)>.7)return false;
      const cs=VEIL.cs;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=VEIL.m.get((Math.floor(x/cs)+i+32768)*65536+(Math.floor(z/cs)+j+32768));if(l)for(const v of l)if(Math.hypot(v.x-x,v.z-z)<v.r*.6+3.4)return false;}
      for(const c of [[0,0],[-2,-1.4],[2,-1.4],[2,1.4],[-2,1.4]]){const gy=saltH(x+c[0],z+c[1]);o.set(x+c[0],gy+8,z+c[1]);const hh=SALT.G.physics.raycast(o,dn,9);if(hh&&hh.point&&hh.point.y>gy+.35)return false;}
      return true;}catch(e){return false;}};
  /* двір біля хат (село, приватний сектор) */
  if(R()<(lite?.2:.36))for(let k=0;k<22;k++){const p=pick(),x=p[0],z=p[1],c=g2Land(x,z);if(c!==3&&c!==1)continue;const rd=g2RoadDist(x,z);if(rd.d<6)continue;
    let nb=0;try{for(const b of SALT.near)if(b.type==='house'&&Math.hypot(b.cx-x,b.cz-z)<34)nb++;}catch(e){}if(!nb||!ok(x,z))continue;
    let q=(R()*4)|0;if(rd.s&&rd.d<30){const tx=rd.s.ax+(rd.s.bx-rd.s.ax)*.5-(x+SALT.ox),tz=rd.s.az+(rd.s.bz-rd.s.az)*.5-(z+SALT.oz);let bd=-9;for(let k=0;k<4;k++){const d=Math.sin(k*Math.PI/2)*tx+Math.cos(k*Math.PI/2)*tz;if(d>bd){bd=d;q=k;}}}   // дверима до дороги
    hut2Put(ch,x,z,q,(R()*3)|0);HUT2.stat.yard++;return;}
  /* край лісу біля поля */
  if(R()<(lite?.05:.1))for(let k=0;k<20;k++){const p=pick(),x=p[0],z=p[1];if(g2Land(x,z)!==1)continue;let fo=false;for(let a=0;a<6.28;a+=.785)if(g2Land(x+Math.cos(a)*13,z+Math.sin(a)*13)===2){fo=true;break;}if(!fo||!ok(x,z))continue;
    hut2Put(ch,x,z,(R()*4)|0,2);HUT2.stat.forest++;return;}
}
if(typeof g2Add==='function')g2Add('hut2',hut2Build);
if(typeof ai2Anchors==='function'){const o=ai2Anchors;ai2Anchors=function(G,c){const L=o.apply(this,arguments);try{if(SALT_FEAT.hut2!==false&&L&&!L._h2){L._h2=true;
  HUT2.anc=HUT2.anc.filter(q=>SALT.chunks.get(saltChunkKey(q.ch.ix,q.ch.iz))===q.ch);
  for(const q of HUT2.anc){if(Math.hypot(q.x-c.x,q.z-c.z)>190)continue;if(L.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<18))continue;L.push({x:q.x,z:q.z,k:'yard2',r:5});}}}catch(e){}return L;};}
