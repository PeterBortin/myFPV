/* ===== car3: цивільний транспорт — перероблений кузов легковика й нові типи (1136) =====
   Власний код у стилі Saltline. Кузов — лофт по поперечниках: підштампований поріг, випукле крило, плечова лінія, вирізані колісні арки,
   звужена догори кабіна (скло окремим об'ємом), стійки йдуть по краю скла. Типи: седан, хетчбек, універсал, позашляховик, пікап, фургон,
   маршрутка, автобус, вантажівка-фургон. Жодних написів. Прапорець SALT_FEAT.car3; збій → saltFeatFail('car3') і старий кузов. */
const CAR3={stat:{built:0},
  K:{
    sedan:{L:4.5,W:1.8,H:1.44,gc:.2,wr:.32,ax:[.3,-.29],belt:[[-1,.66],[-.96,.86],[-.6,.9],[.36,.88],[.9,.77],[.97,.72],[1,.6]],gh:[-.7,-.36,.08,.44],B:[-.04],doors:[-.5,-.04,.42],hand:[.3,-.16],cw:.12},
    hatch:{L:4.0,W:1.74,H:1.5,gc:.2,wr:.31,ax:[.31,-.3],belt:[[-1,.7],[-.97,.9],[.4,.89],[.9,.78],[.97,.72],[1,.6]],gh:[-.985,-.74,.1,.47],B:[-.02],doors:[-.5,-.02,.45],hand:[.33,-.14],cw:.1},
    wagon:{L:4.7,W:1.8,H:1.5,gc:.2,wr:.32,ax:[.3,-.29],belt:[[-1,.7],[-.97,.9],[.36,.88],[.9,.77],[.97,.72],[1,.6]],gh:[-.98,-.86,.08,.42],B:[-.05,-.5],doors:[-.5,-.05,.4],hand:[.28,-.17],rails:1},
    suv:{L:4.65,W:1.92,H:1.76,gc:.27,wr:.39,ax:[.3,-.29],belt:[[-1,.8],[-.97,1.04],[.38,1.02],[.9,.94],[.97,.86],[1,.7]],gh:[-.98,-.84,.1,.42],B:[-.04,-.5],doors:[-.5,-.04,.4],hand:[.28,-.16],rails:1,k:.1},
    pickup:{L:5.3,W:1.88,H:1.78,gc:.28,wr:.39,ax:[.31,-.3],belt:[[-1,.86],[-.985,1.0],[.4,1.0],[.9,.94],[.97,.86],[1,.7]],gh:[-.2,-.13,.2,.46],B:[.12],doors:[-.18,.12,.44],hand:[.36,.06],bed:[-.95,-.24],k:.07},
    van:{L:5.2,W:1.96,H:2.02,gc:.22,wr:.35,ax:[.31,-.29],belt:[[-1,.9],[-.99,1.1],[.6,1.08],[.8,1.0],[.95,.84],[1,.62]],gh:[-.995,-.97,.52,.78],B:[.2],doors:[.2,.6,-.25],hand:[.52,-.2],panel:[-.99,.2],k:.07,tum:.9},
    minibus:{L:6.2,W:2.08,H:2.55,gc:.26,wr:.37,ax:[.3,-.26],belt:[[-1,.95],[-.99,1.2],[.66,1.18],[.84,1.08],[.96,.9],[1,.66]],gh:[-.995,-.975,.6,.82],B:[-.7,-.42,-.14,.14,.4],doors:[.4,.66,.14,-.14],hand:[.6,.1],k:.06,tum:.92,seats:4},
    bus:{L:10.8,W:2.5,H:3.02,gc:.3,wr:.48,tw:.3,ax:[.28,-.26],belt:[[-1,1.0],[-.995,1.3],[.9,1.28],[.985,1.2],[1,.8]],gh:[-.998,-.985,.93,.985],B:[-.86,-.61,-.36,-.11,.14,.39,.64,.86],doors:[],hand:[],k:.03,p:12,tum:.95,seats:8,bus:1,crown:.015}
  }};
function car3Mats(t){
  const RS=SALT.res,T=t.THREE;
  if(!RS.carM)RS.carM={glass:t.mats.get('glass'),tire:t.mats.get('tire'),rim:t.mats.get('aluminium'),dark:t.mats.get('polymer_black'),
    lampF:t.mats.emissive(0xfff2d8,2.2),lampR:t.mats.emissive(0xff2a1a,1.2),lampO:t.mats.emissive(0xffa020,.8),plate:t.mats.get('paint_white'),paint:{}};
  const CM=RS.carM;
  if(!CM.seat)CM.seat=new T.MeshStandardMaterial({color:0x5f594c,roughness:.92,metalness:0});
  if(!CM.cargo)CM.cargo=new T.MeshStandardMaterial({color:0xb9b6ac,roughness:.78,metalness:.1});
  return CM;
}
/* злиття списку геометрій в одну (без індексів; position/normal/uv) */
function car3Merge(T,list){
  let n=0;const L=list.map(g0=>{const g=g0.index?g0.toNonIndexed():g0;if(!g.attributes.normal)g.computeVertexNormals();n+=g.attributes.position.count;return g;});
  const p=new Float32Array(n*3),nr=new Float32Array(n*3),u=new Float32Array(n*2);let o=0;
  for(const g of L){const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,c=P.count;p.set(P.array.subarray(0,c*3),o*3);nr.set(N.array.subarray(0,c*3),o*3);
    if(U)u.set(U.array.subarray(0,c*2),o*2);else for(let i=0;i<c;i++){u[(o+i)*2]=P.array[i*3]*.5;u[(o+i)*2+1]=P.array[i*3+1]*.5;}o+=c;}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(nr,3));g.setAttribute('uv',new T.BufferAttribute(u,2));g.computeBoundingSphere();return g;
}
function car3Proto(t,kind){
  const T=t.THREE;if(kind!=='truck'&&!CAR3.K[kind])return null;car3Mats(t);
  const lerp=(a,b,k)=>a+(b-a)*Math.max(0,Math.min(1,k)),sm=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k);};
  const BT={},wc=[],put=(m,g,wi)=>{const k=wi==null?m:m+'#'+wi;(BT[k]||(BT[k]={m:m,wi:wi,l:[]})).l.push(g);};
  const box=(m,w,h,d,x,y,z,rz,rx)=>{const g=new T.BoxGeometry(w,h,d);if(rx)g.rotateX(rx);if(rz)g.rotateZ(rz);g.translate(x,y,z);put(m,g);return g;};
  const cyl=(m,r,w,x,y,z,ax,seg,wi)=>{const g=new T.CylinderGeometry(r,r,w,seg||14);if(ax==='x')g.rotateZ(Math.PI/2);else if(ax==='z')g.rotateX(Math.PI/2);g.translate(x,y,z);put(m,g,wi);};
  const V0=new T.Vector3(0,1,0),V1=new T.Vector3(),QQ=new T.Quaternion();
  const bar=(m,a,b,w,d)=>{V1.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const len=V1.length();if(len<.004)return;V1.multiplyScalar(1/len);QQ.setFromUnitVectors(V0,V1);
    const g=new T.BoxGeometry(w,len+.006,d||w);g.applyQuaternion(QQ);g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);put(m,g);};
  /* згладжування ламаної (Catmull-Rom), n відрізків на прогін */
  const smooth=(P,n)=>{const o=[];for(let i=0;i+1<P.length;i++){const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
      for(let k=0;k<n;k++){const s=k/n,s2=s*s,s3=s2*s;o.push([.5*(2*p1[0]+(-p0[0]+p2[0])*s+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*s2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*s3),
        .5*(2*p1[1]+(-p0[1]+p2[1])*s+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*s2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*s3)]);}}
    o.push(P[P.length-1].slice());return o;};
  const SUB=3;
  /* лофт: us — станції, ring(u) → контрольні точки півкільця [z,y] знизу до осі; a..b — діапазон контрольних точок; off — зсув назовні */
  const loft=(m,us,ring,x0,L,o)=>{o=o||{};const a=(o.a||0)*SUB,full=o.b==null,off=o.off||0;
    const H=us.map(u=>{const h=smooth(ring(u),SUB);if(off)for(let i=0;i<h.length;i++){const p=h[Math.max(0,i-1)],q=h[Math.min(h.length-1,i+1)];let dz=q[0]-p[0],dy=q[1]-p[1];const l=Math.hypot(dz,dy)||1;h[i]=[h[i][0]+dy/l*off,h[i][1]-dz/l*off,1];}return h;});
    const K=H[0].length,b=full?K-1:o.b*SUB;
    const strips=[];                                                                      // кожна смуга: список [індекс у півкільці, знак z]
    if(b===K-1){const s=[];for(let i=a;i<=b;i++)s.push([i,1]);for(let i=b-1;i>=a;i--)s.push([i,-1]);strips.push(s);}
    else{const s=[],s2=[];for(let i=a;i<=b;i++)s.push([i,1]);for(let i=b;i>=a;i--)s2.push([i,-1]);strips.push(s,s2);}
    for(const s of strips){const p=[],ix=[],uv=[],R=s.length;
      for(let i=0;i<us.length;i++){const xx=x0+us[i]*L/2;for(const q of s){const h=H[i][q[0]];p.push(xx,h[1],h[0]*q[1]);uv.push(xx*.5,h[1]*.5);}}
      for(let i=0;i+1<us.length;i++)for(let j=0;j+1<R;j++){const a0=i*R+j,a1=a0+R;ix.push(a0,a1,a0+1,a0+1,a1,a1+1);}
      if(o.cap)for(const i of [0,us.length-1]){const c=p.length/3;let sy=0;for(let j=0;j<R;j++)sy+=p[(i*R+j)*3+1];p.push(p[i*R*3],sy/R,0);uv.push(p[i*R*3]*.5,sy/R*.5);
        for(let j=0;j+1<R;j++){const a0=i*R+j;if(i===0)ix.push(c,a0,a0+1);else ix.push(c,a0+1,a0);}}
      const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();put(m,g);}
  };
  const lin=(a,b,n)=>{const o=[];for(let i=0;i<=n;i++)o.push(a+(b-a)*i/n);return o;};
  const wheel=(xx,wr,zc,sd,tw)=>{const wi=wc.length;wc.push([xx,wr,zc]);const w=tw||.2;
    {const g=new T.TorusGeometry(wr*.8,wr*.2,8,24);g.scale(1,1,w/.2*.5+.5);g.translate(xx,wr,zc);put('tire',g,wi);}
    cyl('tire',wr*.82,w,xx,wr,zc,'z',22,wi);cyl('rim',wr*.56,w+.01,xx,wr,zc,'z',18,wi);cyl('dark',wr*.2,w+.03,xx,wr,zc,'z',10,wi);
    for(let k=0;k<5;k++){const a=k/5*Math.PI*2,g=new T.BoxGeometry(.05,wr*.62,.03);g.translate(0,wr*.27,0);g.rotateZ(a);g.translate(xx,wr,zc+sd*w*.5);put('rim',g,wi);}
    for(let k=0;k<5;k++){const a=k/5*Math.PI*2+.6,g=new T.CylinderGeometry(.014,.014,.03,6);g.rotateX(Math.PI/2);g.translate(xx+Math.cos(a)*wr*.13,wr+Math.sin(a)*wr*.13,zc+sd*(w*.5+.02));put('rim',g,wi);}
    {const g=new T.TorusGeometry(wr*.585,.012,6,22);g.translate(xx,wr,zc+sd*(w*.5+.006));put('rim',g,wi);}
    {const g=new T.CylinderGeometry(wr*.17,wr*.2,.03,12);g.rotateX(Math.PI/2);g.translate(xx,wr,zc+sd*(w*.5+.03));put('rim',g,wi);}};
  /* кузов за параметрами Q зі зсувом x0; повертає довідник форми */
  const body=(Q,x0)=>{
    const L=Q.L,W=Q.W,HR=Q.H,g=Q.gh,hwf=u=>W/2*(1-(Q.k==null?.15:Q.k)*Math.pow(Math.abs(u),Q.p||5));
    const K=Q.belt,belt=u=>{if(u<=K[0][0])return K[0][1];for(let i=0;i+1<K.length;i++)if(u<=K[i+1][0])return lerp(K[i][1],K[i+1][1],sm((u-K[i][0])/(K[i+1][0]-K[i][0])));return K[K.length-1][1];};
    const roof=u=>u<g[0]||u>g[3]?belt(u):u<g[1]?lerp(belt(u),HR,sm((u-g[0])/(g[1]-g[0]))):u>g[2]?lerp(HR,belt(u),sm((u-g[2])/(g[3]-g[2]))):HR;
    const axx=Q.ax.map(a=>a*L),Ra=Q.wr+.085,tw=Q.tw||.2;
    const bot=u=>{const x=u*L/2;let y=Q.gc+.1*sm((Math.abs(u)-.9)/.1);for(const xa of axx){const d=Math.abs(x-xa);if(d<Ra)y=Math.max(y,Q.wr+Math.sqrt(Ra*Ra-d*d));}return Math.min(y,belt(u)-.14);};
    const cr=Q.crown==null?.025:Q.crown;
    const ringL=u=>{const hw=hwf(u),yb=bot(u),yt=belt(u),h=yt-yb;
      return [[hw*.76,yb],[hw*.95,yb+Math.min(.06,h*.2)],[hw,yb+h*.4],[hw*.995,yb+h*.72],[hw*.968,yt-Math.min(.05,h*.2)],[hw*.9,yt-.008],[hw*.6,yt+cr*.6],[0,yt+cr]];};
    const um=(g[1]+g[2])/2,hG=HR-belt(um)+.03,tum=Q.tum||.78;
    const ringG=u=>{const hw=hwf(u),yb=belt(u)-.03,yt=Math.max(roof(u),yb+.004),h=yt-yb,k=Math.min(1,h/hG),wb=hw*.9,wt=lerp(wb,hw*tum,k);
      return [[wb,yb],[lerp(wb,wt,.5),yb+h*.5],[wt,yt-Math.min(.07,h*.3)],[wt*.92,yt-Math.min(.02,h*.1)],[wt*.5,yt+.012*k],[0,yt+.018*k]];};
    /* станції нижнього кузова: рівномірні + густіше на арках і на зламах пояса */
    let us=lin(-1,1,Q.bus?44:34);for(const xa of axx)for(const c of [1,.93,.74,.42,0,-.42,-.74,-.93,-1])us.push((xa+Ra*c)/(L/2));for(const k of K)us.push(k[0]);for(const e of [.955,.98,.993])us.push(e,-e);
    us=us.filter(u=>u>=-1&&u<=1).sort((a,b)=>a-b).filter((u,i,A)=>i===0||u-A[i-1]>.006);
    loft('paint',us,ringL,x0,L,{cap:true});
    const ug=lin(g[0],g[1],5).concat(lin(g[1],g[2],Q.bus?10:6).slice(1),lin(g[2],g[3],6).slice(1));
    loft('glass',ug,ringG,x0,L,{});
    {const e0=g[1]-(g[1]-g[0])*.14,e1=g[2]+(g[3]-g[2])*.1;loft('paint',[e0].concat(lin(g[1],g[2],Q.bus?10:6),[e1]),ringG,x0,L,{a:2,b:5,off:.008});}                       // дах
    if(Q.panel)loft('paint',lin(Q.panel[0],Q.panel[1],8),ringG,x0,L,{a:0,b:2,off:.008});                                                                              // глухі борти фургона
    const gp=(ring,u,ci,sd,off)=>{const p=ring(u)[ci];return [x0+u*L/2,p[1],(p[0]+(off||0))*sd];};
    const chain=(m,ring,ci,u0,u1,n,w,d,off)=>{for(const sd of [-1,1])for(let i=0;i<n;i++)bar(m,gp(ring,lerp(u0,u1,i/n),ci,sd,off),gp(ring,lerp(u0,u1,(i+1)/n),ci,sd,off),w,d);};
    const cw=Q.cw||.08;
    chain('paint',ringG,2,g[3]-(g[3]-g[2])*.04,g[2],6,.07,.06,.004);chain('paint',ringG,2,g[0]+(g[1]-g[0])*.04,g[1],6,cw,.06,.004);                                 // стійки А і С — по краю скла
    chain('paint',ringG,2,g[1],g[2],4,.05,.05,.004);                                                                                                                 // брус даху над дверима
    chain('dark',ringG,0,g[0]+.02,g[3]-.02,10,.035,.03,.012);                                                                                                         // ущільнювач уздовж пояса
    for(const u of Q.B||[])for(const sd of [-1,1])bar('paint',gp(ringG,u,0,sd,.006),gp(ringG,u,2,sd,.006),Q.bus?.14:.08,.05);                                         // середні стійки
    const sideZ=(u,y)=>{const R=ringL(u);for(let i=0;i+1<R.length;i++)if(y>=R[i][1]&&y<=R[i+1][1]){const k=(y-R[i][1])/((R[i+1][1]-R[i][1])||1);return R[i][0]+(R[i+1][0]-R[i][0])*k;}return hwf(u);};
    for(const u of Q.doors||[])for(const sd of [-1,1])for(let i=1;i<5;i++)bar('dark',gp(ringL,u,i,sd,.003),gp(ringL,u,i+1,sd,.003),.014,.012);                        // шви дверей ідуть по обводу борту
    for(const u of Q.hand||[])for(const sd of [-1,1]){const y=belt(u)-.13,z=sideZ(u,y);box('dark',.2,.06,.012,x0+u*L/2,y,sd*(z+.004));box('rim',.15,.03,.03,x0+u*L/2,y,sd*(z+.014));}
    {const u0=(axx[1]+Ra+.05)/(L/2),u1=(axx[0]-Ra-.05)/(L/2);if(u1>u0+.1){chain('dark',ringL,2,u0,u1,6,.04,.02,.004);chain('dark',ringL,1,u0,u1,6,.06,.03,.002);}}   // молдинг на борту й накладка порога
    /* арки, колеса, днище */
    for(const xa of axx){const ua=xa/(L/2),hw=hwf(ua);
      for(const sd of [-1,1]){const gT=new T.TorusGeometry(Ra+.004,.028,6,18,Math.PI);gT.translate(x0+xa,Q.wr,sd*(sideZ(ua,Q.wr+Ra*.8)-.004));put('dark',gT);
        wheel(x0+xa,Q.wr,sd*(hw-tw/2-.035),sd,tw);}
      box('dark',Ra*2+.1,Q.wr+Ra-Q.gc+.04,W-2*(tw+.12),x0+xa,(Q.gc+Q.wr+Ra+.04)/2,0);}
    box('dark',L*.9,.14,W*.78,x0,Q.gc+.09,0);
    /* ніс і корма: бампери з темною вставкою, решітка, фари, ліхтарі, порожні номери */
    const xn=x0+L/2,xt=x0-L/2,yn=belt(1),yr=belt(-1),hn=hwf(1),hr=hwf(-1),ybn=bot(1);
    box('dark',.06,.12,hn*1.7,xn+.005,ybn+.1,0);box('dark',.06,.12,hr*1.7,xt-.005,bot(-1)+.1,0);
    box('dark',.03,Math.min(.16,(yn-ybn)*.34),hn*.9,xn+.004,yn-.17,0);for(let k=0;k<3;k++)box('rim',.036,.012,hn*.86,xn+.006,yn-.22+k*.05,0);
    box('plate',.02,.12,.5,xn+.035,ybn+.12,0);box('plate',.02,.12,.5,xt-.012,Math.max(bot(-1)+.3,yr-.3),0);
    for(const sd of [-1,1]){const zl=sd*(hn-.22);
      box('lampF',.03,.1,.26,xn+.002,yn-.1,zl);box('glass',.02,.13,.3,xn+.02,yn-.1,zl);box('rim',.03,.016,.33,xn+.012,yn-.03,zl);box('rim',.03,.016,.33,xn+.012,yn-.17,zl);
      box('lampO',.035,.045,.07,xn-.03,yn-.1,sd*(hn+.005));
      const zr=sd*(hr-.2);box('lampR',.03,Q.bus?.34:.12,.26,xt-.004,yr-(Q.bus?.3:.09),zr);box('lampO',.034,.05,.07,xt-.006,yr-(Q.bus?.52:.09),zr+sd*.1);box('dark',.03,.016,.3,xt-.008,yr-.02,zr);
      const um2=g[3]-(g[3]-g[2])*.12,ym=belt(um2)+.09,zm=hwf(um2)*.9+.1;box('paint',.1,.09,.18,x0+um2*L/2,ym,sd*zm);box('rim',.012,.07,.15,x0+um2*L/2-.052,ym,sd*zm);box('dark',.05,.03,.1,x0+um2*L/2,ym-.03,sd*(zm-.1));}
    {const g2=new T.CylinderGeometry(.035,.035,.22,10);g2.rotateZ(Math.PI/2);g2.translate(xt-.02,bot(-1)+.04,W*.26);put('rim',g2);}
    for(const zs of [-.24,.2]){const uw=g[3]-(g[3]-g[2])*.1;bar('dark',[x0+uw*L/2+.02,belt(uw)+.03,zs*W],[x0+uw*L/2-.04,belt(uw)+.1,zs*W+.42],.014,.014);}                    // двірники
    /* салон */
    {const uf=lerp(g[2],g[3],.2),fx=x0+uf*L/2-.75,sh=belt(um)-.42;
      for(const zs of [-1,1]){const z=zs*W*.22;box('seat',.5,.12,.46,fx,sh,z);box('seat',.1,.56,.46,fx-.24,sh+.3,z,-.09);box('seat',.09,.16,.24,fx-.28,sh+.68,z);}
      box('dark',.3,.14,W*.78,fx+.78,belt(uf)-.1,0);{const gs=new T.TorusGeometry(.17,.022,6,16);gs.rotateY(Math.PI/2);gs.rotateZ(.5);gs.translate(fx+.56,belt(uf)+.02,W*.22);put('dark',gs);}
      const rows=Q.seats||(Q.panel||Q.bed?0:1);
      for(let r=0;r<rows;r++){const rx=Q.seats?fx-1.1-r*(Q.bus?.95:.85):fx-.95;if(rx<x0+g[0]*L/2+.5)break;
        if(Q.seats){for(const zs of [-1,1]){box('seat',.44,.1,W*.3,rx,sh+.02,zs*W*.26);box('seat',.08,.5,W*.3,rx-.2,sh+.3,zs*W*.26);}}
        else{box('seat',.5,.12,W*.76,rx,sh,0);box('seat',.1,.4,W*.74,rx-.24,sh+.24,0,.2);}}}
    if(Q.rails)for(const sd of [-1,1]){const u0=lerp(g[1],g[2],.06),u1=lerp(g[1],g[2],.94),z=sd*hwf(um)*tum*.86;bar('rim',[x0+u0*L/2,HR+.07,z],[x0+u1*L/2,HR+.07,z],.03,.03);for(const u of [u0,(u0+u1)/2,u1])box('dark',.06,.07,.04,x0+u*L/2,HR+.035,z);}
    if(Q.bed){const u0=Q.bed[0],u1=Q.bed[1],hb=hwf(-.6);box('dark',(u1-u0)*L/2,.014,hb*1.72,x0+(u0+u1)*L/4,belt(-.6)+cr+.004,0);                                         // кузов пікапа під тентом-кришкою
      for(const sd of [-1,1])bar('rim',[x0+u0*L/2,belt(-.6)+cr+.03,sd*hb*.88],[x0+u1*L/2,belt(-.6)+cr+.03,sd*hb*.88],.035,.035);
      box('dark',.02,.3,hb*1.5,xt-.006,yr-.2,0);}
    if(Q.bus){for(const dd of [[.9,.76],[-.02,-.18]]){for(const u of [dd[0],dd[1],(dd[0]+dd[1])/2])for(let i=1;i<5;i++)bar('dark',gp(ringL,u,i,1,.004),gp(ringL,u,i+1,1,.004),.02,.014);
        const uc=(dd[0]+dd[1])/2,y0=bot(uc)+.12,y1=belt(uc)-.08;box('glass',(dd[0]-dd[1])*L/2*.8,(y1-y0)*.6,.012,x0+uc*L/2,y0+(y1-y0)*.62,sideZ(uc,(y0+y1)/2)+.006);}        // двоє дверей на правому борту
      box('dark',.05,.24,W*.56,xn-.16,HR-.2,0);box('dark',1.6,.16,1.3,x0-L*.2,HR+.09,0);box('dark',1.2,.12,1.1,x0+L*.22,HR+.07,0);                                         // маршрутне табло без написів, люки й кондиціонер на даху
      for(const sd of [-1,1])chain('rim',ringL,3,-.96,.96,16,.03,.014,.004);}
    {const g3=new T.CylinderGeometry(.004,.006,.5,4);g3.translate(x0+g[1]*L/2+.3,HR+.26,-hwf(g[1])*.5);put('dark',g3);}
    return {belt:belt,sideZ:sideZ,hwf:hwf,um:um,g:g};
  };
  let size,F,extra={};
  if(kind==='truck'){
    const QC={L:2.3,W:2.34,H:2.72,gc:.5,wr:.5,tw:.28,ax:[-.12],belt:[[-1,1.5],[.7,1.5],[.93,1.42],[1,1.0]],gh:[-.985,-.9,.5,.93],B:[],doors:[-.5,.52],hand:[-.38],k:.04,p:8,tum:.93,crown:.02},x0=2.55;
    F=body(QC,x0);
    for(const sd of [-1,1])box('dark',6.6,.2,.12,-.35,.78,sd*.44);for(const x of [-3.2,-1.6,0,1.2])box('dark',.1,.14,.9,x,.78,0);                                           // рама
    box('cargo',5.1,2.45,2.44,-1.15,.92+1.225,0);                                                                                                                       // фургон
    for(const sd of [-1,1]){for(const x of [-3.7,1.4])box('rim',.07,2.47,.07,x+(x<0?.035:-.035),.92+1.225,sd*1.2);for(const y of [.94,3.36]){box('rim',5.1,.06,.06,-1.15,y,sd*1.2);}
      box('rim',.04,.04,.5,-3.71,2.1,sd*.4);box('lampR',.04,.12,.26,-3.72,.86,sd*.86);box('lampO',.04,.12,.1,-3.72,.86,sd*1.06);
      wheel(-2.25,.5,sd*(1.17-.24),sd,.48);const gT=new T.BoxGeometry(1.3,.05,.56);gT.translate(-2.25,1.1,sd*.92);put('dark',gT);box('dark',.04,.36,.5,-2.95,.86,sd*.92);}
    for(const x of [-3.7,-2.4,-1.15,.1])box('rim',.05,.05,2.44,x,.9,0);box('dark',.08,.12,2.2,-3.68,.56,0);box('plate',.02,.12,.5,-3.73,.62,0);
    {const g2=new T.CylinderGeometry(.27,.27,.9,16);g2.rotateZ(Math.PI/2);g2.translate(.2,.66,1.0);put('rim',g2);box('dark',.5,.4,.4,.3,.62,-1.0);}                          // бак і ящик акумуляторів
    box('dark',.1,1.5,.1,1.36,1.7,-.9);{const g2=new T.CylinderGeometry(.05,.05,1.2,8);g2.translate(1.34,2.5,-.9);put('rim',g2);}                                         // вихлоп за кабіною
    size=[7.5,3.4,2.44];extra.sideZ=(u,y)=>u<.35?1.22:F.sideZ(Math.max(-1,Math.min(1,(u*3.75-x0)/1.15)),y);extra.HB=1.5;extra.wsU=.9;
  }else{const Q=CAR3.K[kind];F=body(Q,0);size=[Q.L,Q.H,Q.W];extra.sideZ=F.sideZ;extra.HB=F.belt(0);extra.wsU=(F.g[2]+F.g[3])/2;}
  const parts=[];for(const k in BT){const b=BT[k];parts.push(b.wi==null?[b.m,car3Merge(T,b.l)]:[b.m,car3Merge(T,b.l),b.wi]);}
  CAR3.stat.built++;let nv=0;for(const p of parts)nv+=p[1].attributes.position.count;(CAR3.stat.v||(CAR3.stat.v={}))[kind]=nv;
  return Object.assign({parts:parts,size:size,wc:wc,c2:1,c3:1},extra);
}
/* вибір типу й кольору: легковиків менше, решти цивільного транспорту більше */
function car3Pick(r,ctx,wide){
  if(SALT_FEAT.car3===false)return r<(ctx==='park'?.33:.3)?'van':'sedan';
  const Wt=ctx==='park'?[['sedan',.17],['hatch',.15],['wagon',.1],['suv',.13],['pickup',.13],['van',.16],['minibus',.16]]
    :wide?[['sedan',.1],['hatch',.09],['wagon',.07],['suv',.1],['pickup',.1],['van',.14],['minibus',.14],['bus',.12],['truck',.14]]
    :[['sedan',.15],['hatch',.14],['wagon',.1],['suv',.13],['pickup',.14],['van',.18],['minibus',.16]];
  let a=0;for(const w of Wt){a+=w[1];if(r<a)return w[0];}return Wt[0][0];
}
function car3Col(kind,r){
  if(SALT_FEAT.car3!==false){if(kind==='bus')return [0xd8a31c,0xe4e2dc,0x2f5d8a,0xd8a31c][(r*4)|0];if(kind==='truck')return [0xe4e2dc,0x24405f,0x7a2420,0x3d6b4a][(r*4)|0];if(kind==='minibus')return [0xd8a31c,0xe4e2dc,0xe4e2dc,0x8a8d90,0x24405f][(r*5)|0];}
  return CAR_COLS[(r*CAR_COLS.length)|0];
}
