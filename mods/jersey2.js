/* ===== 1142: бетонні блоки двох типів, зібрані кодом (прапорець SALT_FEAT.jersey2) =====
   Зразки користувача (75-mgs_barriers) узято як креслення, сітки будуються кодом:
   · тип А (3,75 × 1,13 × 0,57 м): профіль «Нью-Джерсі» — вертикальна п'ята, похила нижня частина, майже прямовисна верхня, фаска по гребеню;
     торці скошені вгорі, по боках — п'ять заглиблених філенок між ребрами, на гребені — дві іржаві монтажні петлі;
   · тип Б (3,75 × 1,03 × 0,57 м): той самий профіль без філенок, знизу два вирізи під вила навантажувача.
   Грані пласкі (рівне затінення), бетон — матеріал рушія concrete_dirty. Блоки однієї ділянки зливаються в одну сітку на матеріал.
   Де стоять (лише додаються до наявних блоків kit12 і рушія, нічого не замінюють):
   · у зоні боїв — ряди вздовж узбіччя (2–5 блоків, іноді з поворотом кутом — стрілецька позиція), не на проїжджій частині;
   · на промзоні — склад запасних блоків: ряди впритул або торець до торця, подалі від доріг.
   Колізія — ланцюжок коротких коробок уздовж блока; кулі бетон не пробивають. Ворожий штаб бачить ряди як укриття (точки ai2Anchors). */
const J2={geo:null,mat:null,anc:[],stat:{rows:0,yard:0,blocks:0,chunks:0}};
const J2_TYPES=[{L:3.75,H:1.13,prof:[[0,.285],[.1,.285],[.45,.137],[1.075,.106],[1.13,.084]],cham:.2,panels:5,loops:true},
                {L:3.75,H:1.03,prof:[[0,.285],[.12,.285],[.38,.126],[.985,.096],[1.03,.074]],cham:.27,panels:0,notch:[[-1.27,-.66],[.66,1.27]],nh:.075}];
/* сітка блока: трикутники без спільних вершин (пласкі нормалі), UV у метрах /2 */
function j2Geo(T,ti){
  const D=J2_TYPES[ti],L=D.L,H=D.H,P=D.prof,hl=L/2,pos=[],uv=[];
  const W=y=>{for(let i=1;i<P.length;i++)if(y<=P[i][0]){const a=P[i-1],b=P[i],k=(y-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*k;}return P[P.length-1][1];};
  /* колонки x: краї філенок із фасками 3 см; ряди y: зламі профілю + межі філенок */
  const xs=[-hl,hl],ys=P.map(q=>q[0]),pb=.14,pt=.95,bv=.03,E=1.62;
  let PX=[];if(D.panels){const n=D.panels,rib=.1,pw=(2*E-(n-1)*rib)/n;for(let i=0;i<n;i++){const a=-E+i*(pw+rib),b=a+pw;PX.push([a,b]);xs.push(a,a+bv,b-bv,b);}ys.push(pb,pb+bv,pt-bv,pt);}
  if(D.notch)for(const q of D.notch)xs.push(q[0],q[0]+.002,q[1]-.002,q[1]);
  xs.push(-hl+D.cham,hl-D.cham);ys.push(H-D.cham*.5);
  const X=[...new Set(xs.map(v=>+v.toFixed(4)))].sort((a,b)=>a-b),Y=[...new Set(ys.map(v=>+v.toFixed(4)))].sort((a,b)=>a-b);
  const ins=(x,y)=>{if(!D.panels||y<=pb||y>=pt)return 0;let kx=0;for(const q of PX){if(x>q[0]&&x<q[1]){kx=Math.min(1,(x-q[0])/bv,(q[1]-x)/bv);break;}}if(!kx)return 0;return .012*kx*Math.min(1,(y-pb)/bv,(pt-y)/bv);};
  /* довжина ряду: торець скошений угорі (фаска cham), знизу торець трохи всередину */
  const ext=y=>{const c=D.cham,y0=H-c*.5;let e=y>=y0?hl-(y-y0)/(H-y0)*c:hl;if(y<.05)e-=.05*(1-y/.05);return e;};
  const bot=x=>{if(D.notch)for(const q of D.notch)if(x>q[0]+.001&&x<q[1]-.001)return D.nh;return 0;};
  const V=(x,y,s)=>{const e=ext(y),xx=Math.max(-e,Math.min(e,x*e/hl)),yy=y<.001?bot(x):y;return [xx,yy,s*(W(yy)-ins(xx,yy))];};
  const tri=(a,b,c,u)=>{pos.push(...a,...b,...c);uv.push(...u(a),...u(b),...u(c));};
  const uS=p=>[p[0]/2,p[1]/2],uT=p=>[p[0]/2,p[2]/2],uE=p=>[p[2]/2,p[1]/2];
  for(const s of [-1,1])for(let j=0;j+1<Y.length;j++)for(let i=0;i+1<X.length;i++){const a=V(X[i],Y[j],s),b=V(X[i+1],Y[j],s),c=V(X[i+1],Y[j+1],s),d=V(X[i],Y[j+1],s);
    if(s>0){tri(a,b,c,uS);tri(a,c,d,uS);}else{tri(a,c,b,uS);tri(a,d,c,uS);}}
  /* гребінь */
  const yt=Y[Y.length-1];for(let i=0;i+1<X.length;i++){const a=V(X[i],yt,-1),b=V(X[i+1],yt,-1),c=V(X[i+1],yt,1),d=V(X[i],yt,1);tri(a,c,b,uT);tri(a,d,c,uT);}
  /* торці */
  for(const e of [-1,1])for(let j=0;j+1<Y.length;j++){const x=e*hl,a=V(x,Y[j],-1),b=V(x,Y[j],1),c=V(x,Y[j+1],1),d=V(x,Y[j+1],-1);if(e>0){tri(a,c,b,uE);tri(a,d,c,uE);}else{tri(a,b,c,uE);tri(a,c,d,uE);}}
  /* низ (з вирізами — кілька смуг) */
  for(let i=0;i+1<X.length;i++){const a=V(X[i],0,-1),b=V(X[i+1],0,-1),c=V(X[i+1],0,1),d=V(X[i],0,1);tri(a,b,c,uT);tri(a,c,d,uT);}
  if(D.notch)for(const q of D.notch)for(const x of [q[0]+.001,q[1]-.001]){const h=D.nh,w=W(0),a=[x,0,-w],b=[x,0,w],c=[x,h,w],d=[x,h,-w];tri(a,b,c,uE);tri(a,c,d,uE);tri(a,c,b,uE);tri(a,d,c,uE);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
function j2Loops(T){const g=[];for(const x of [-.95,.95]){const c=new T.CatmullRomCurve3([new T.Vector3(x-.11,1.06,0),new T.Vector3(x-.1,1.19,0),new T.Vector3(x-.05,1.215,0),new T.Vector3(x+.05,1.215,0),new T.Vector3(x+.1,1.19,0),new T.Vector3(x+.11,1.06,0)],false,'catmullrom',.3);
  const q=new T.TubeGeometry(c,14,.013,6,false);g.push(q.index?q.toNonIndexed():q);}
  let n=0;for(const q of g)n+=q.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2);let o=0;
  for(const q of g){P.set(q.attributes.position.array,o*3);N.set(q.attributes.normal.array,o*3);U.set(q.attributes.uv.array,o*2);o+=q.attributes.position.count;}
  const out=new T.BufferGeometry();out.setAttribute('position',new T.BufferAttribute(P,3));out.setAttribute('normal',new T.BufferAttribute(N,3));out.setAttribute('uv',new T.BufferAttribute(U,2));return out;}
function j2Res(T){
  if(J2.geo)return J2.geo;J2.geo=[j2Geo(T,0),j2Geo(T,1),j2Loops(T)];
  J2.mat=[g2Mat('concrete_dirty'),g2Mat('steel_rust')];return J2.geo;
}
/* злиття блоків ділянки: геометрія-шаблон × положення кожного блока */
function j2Merge(T,src,items){
  let n=0;for(const it of items)n+=src.attributes.position.count;const P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),sp=src.attributes.position.array,sn=src.attributes.normal.array,su=src.attributes.uv.array,c0=src.attributes.position.count;let o=0;
  for(const it of items){const c=Math.cos(it.yaw),s=Math.sin(it.yaw);
    for(let i=0;i<c0;i++){const x=sp[i*3],y=sp[i*3+1],z=sp[i*3+2],dy=it.dy0+(it.dy1-it.dy0)*(x/3.75+.5);   // поворот навколо y; ухил рельєфу — зсувом висоти вздовж блока
      P[o*3]=it.x+x*c+z*s;P[o*3+1]=it.y+y+dy;P[o*3+2]=it.z-x*s+z*c;
      const nx=sn[i*3],ny=sn[i*3+1],nz=sn[i*3+2];N[o*3]=nx*c+nz*s;N[o*3+1]=ny;N[o*3+2]=-nx*s+nz*c;U[o*2]=su[i*2]+it.uo;U[o*2+1]=su[i*2+1];o++;}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setAttribute('uv',new T.BufferAttribute(U,2));g.computeBoundingSphere();return g;
}
function j2Build(ch,B){
  if(SALT_FEAT.jersey2===false||!B.near||!SALT.G)return;const R=B.rnd,T=SALT.G.THREE,lite=!!(SALT.droneOnly||SALT.lite),I=g2War(B.X0+B.CH/2,B.Z0+B.CH/2),items=[];
  const pick=()=>[B.X0+3+R()*(B.CH-6),B.Z0+3+R()*(B.CH-6)],inCh=(x,z)=>x>B.X0+.8&&x<B.X0+B.CH-.8&&z>B.Z0+.8&&z<B.Z0+B.CH-.8;
  const ok=(x,z,r)=>{try{if(!saltFree(x,z,r)||saltInBld(x,z))return false;const c=g2Land(x,z);if(c===6||c===8||c===9||c<0)return false;if(typeof k12Clear==='function'&&!k12Clear(x,z,2.2))return false;for(const q of items)if(Math.hypot(q.x-x,q.z-z)<1.2)return false;return true;}catch(e){return false;}};
  const put=(x,z,yaw,t)=>{const c=Math.cos(yaw),s=Math.sin(yaw),ex=1.8,y0=saltY(x-c*ex,z+s*ex),y1=saltY(x+c*ex,z-s*ex);if(Math.abs(y1-y0)>.6)return false;const y=Math.min(y0,y1);items.push({x:x,z:z,y:y-.03,yaw:yaw,t:t,dy0:y0-y,dy1:y1-y,uo:R()*7});return true;};
  /* А: ряд на узбіччі в зоні боїв */
  if(R()<(I>.2?.38:.05)*(lite?.6:1))for(let k=0;k<26;k++){const p=pick(),x=p[0],z=p[1],rd=g2RoadDist(x,z);if(rd.ux==null||rd.d<1.5||rd.d>4.2||!ok(x,z,1.1))continue;
    const yaw=Math.atan2(-rd.uz,rd.ux),n=2+((R()*4)|0),t=R()<.5?0:1,st=3.82;let made=0,lx=x,lz=z;
    for(let i=0;i<n;i++){const px=x+rd.ux*i*st,pz=z+rd.uz*i*st;if(!inCh(px,pz))break;const r2=g2RoadDist(px,pz);if(r2.d<1.3||r2.d>5.2||!ok(px,pz,1))continue;if(put(px,pz,yaw+(R()-.5)*.05,t)){made++;lx=px;lz=pz;}}
    if(made>=2&&R()<.45){const nx=-rd.uz,nz=rd.ux,sd=g2RoadDist(lx+nx*2.2,lz+nz*2.2).d>g2RoadDist(lx,lz).d?1:-1,px=lx+rd.ux*2.15+nx*sd*1.9,pz=lz+rd.uz*2.15+nz*sd*1.9;   // кут: блок упоперек, від дороги
      if(inCh(px,pz)&&ok(px,pz,1)&&g2RoadDist(px,pz).d>1.3)if(put(px,pz,yaw+Math.PI/2,t))made++;}
    if(made){J2.stat.rows++;J2.anc.push({x:x,z:z,ch:ch});break;}}
  /* Б: склад запасних блоків на промзоні */
  if(R()<(lite?.15:.26))for(let k=0;k<22;k++){const p=pick(),x=p[0],z=p[1];if(g2Land(x,z)!==4)continue;const rd=g2RoadDist(x,z);if(rd.d<4.5||!ok(x,z,3.2))continue;
    const yaw=rd.ux!=null?Math.atan2(-rd.uz,rd.ux):R()*3.1416,c=Math.cos(yaw),s=Math.sin(yaw),side=R()<.55,n=3+((R()*4)|0),t=R()<.6?1:0;let made=0;
    for(let i=0;i<n;i++){const px=x+(side?s*i*.66:c*i*3.8),pz=z+(side?c*i*.66:-s*i*3.8);if(!inCh(px,pz)||g2RoadDist(px,pz).d<3.5)continue;if(!side&&!ok(px,pz,1))continue;if(side&&!ok(px,pz,.5))continue;if(put(px,pz,yaw+(R()-.5)*.03,i%3===2?1-t:t))made++;}
    if(made){J2.stat.yard++;J2.anc.push({x:x,z:z,ch:ch});break;}}
  if(!items.length)return;
  const G3=j2Res(T);for(const ti of [0,1]){const L=items.filter(q=>q.t===ti);if(!L.length)continue;const m=g2Mesh(ch,j2Merge(T,G3[ti],L),J2.mat[0],'jersey2');m.castShadow=true;
    if(ti===0){const lm=g2Mesh(ch,j2Merge(T,G3[2],L),J2.mat[1],'jersey2l');lm.castShadow=false;}}
  for(const q of items){const D=J2_TYPES[q.t],c=Math.cos(q.yaw),s=Math.sin(q.yaw),ac=Math.abs(c),as=Math.abs(s);
    for(const o of [-1.25,0,1.25]){const px=q.x+c*o,pz=q.z-s*o,hx=ac*.63+as*.29,hz=as*.63+ac*.29,yb=q.y+q.dy0+(q.dy1-q.dy0)*(o/3.75+.5);g2Col(ch,px-hx,yb-.05,pz-hz,px+hx,yb+D.H,pz+hz,'concrete');}
    SALT.taken.push({x:q.x,z:q.z,r:2,ck:ch});J2.stat.blocks++;}
  J2.stat.chunks++;
}
if(typeof g2Add==='function')g2Add('jersey2',j2Build);
/* ворожий штаб бачить ряди блоків як укриття (так само, як блоки kit12) */
if(typeof ai2Anchors==='function'){const o=ai2Anchors;ai2Anchors=function(G,c){const L=o.apply(this,arguments);try{if(SALT_FEAT.jersey2!==false&&L&&!L._j2){L._j2=true;
  J2.anc=J2.anc.filter(q=>SALT.chunks.get(saltChunkKey(q.ch.ix,q.ch.iz))===q.ch);
  for(const q of J2.anc){if(Math.hypot(q.x-c.x,q.z-c.z)>190)continue;if(L.some(p=>Math.hypot(p.x-q.x,p.z-q.z)<18))continue;L.push({x:q.x,z:q.z,k:'block',r:5});}}}catch(e){}return L;};}
