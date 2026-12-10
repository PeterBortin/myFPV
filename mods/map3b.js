/* ===== 1143: споруди за типом будинку й позначками мапи (прапорець SALT_FEAT.map3b; працює поверх map3) =====
   Що де ставиться (усе — на ближніх ділянках, кожна річ проходить правила m3Ok: не на полотні, не в будинку, не у воді, на рівному):
   • школа — навіс над входом, прапор, лавки, дитмайданчик, спортмайданчик із воротами й розміткою; садок — навіс, лавки, дитмайданчик;
   • лікарня / амбулаторія — навіс із червоним хрестом, місце «швидкої» з розміткою, лавки, позаду генератор (у лікарні ще резервуар);
   • крамниця / супермаркет / кафе — навіс уздовж фасаду, стоянка з розміткою (супермаркет), позаду сміттєвий бак і піддони; кафе — столики під парасолями;
   • громадська будівля, офіс, готель, станція, спортзал — навіс, лавки, урна; громадська — ще й прапор;
   • цех / склад — піддони, бочки, стелаж труб або контейнер, резервуар; великий цех — димар (лише в промзоні й не ближче 25 м до житла);
   • гаражі — ворота вздовж довгого боку; ферма — силоси, тюки сіна, загін із жердин;
   • багатоквартирний — у дворі дитмайданчик (кожен третій будинок), сміттєві баки; якщо на першому поверсі крамниця — навіс.
   Ділянки з мапи: цвинтар — ряди могил (хрести, плити) і низька огорожа; спортмайданчик / стадіон — ворота, розмітка, трибуна; дитмайданчик;
   двір школи, садка, лікарні — огорожа з металевих секцій; промзона й військова ділянка — бетонний паркан із плит. Огорожа рветься на дорогах (в'їзд).
   Точки з мапи: зупинка — павільйон із лавкою на узбіччі, обличчям до дороги; водонапірна вежа; щогла зв'язку; димар; силоси; резервуар;
   підстанція (трансформатори за огорожею, портал); криниця; стоянка; базар — ряд яток. Огорожі й мури з OSM — лініями, як на мапі.
   Модель чи збірка — з наявних (x_playground, x_well, x_transformer, dumpster, pallet_stack, barrel, generator, m_shl, rl_bch, ятки m_*), решта — з брусків і циліндрів
   одним інстанс-мешем на матеріал. Без написів. Вимкнути: ?off=map3b. */
const M3B={geo:{},stat:{bld:0,area:0,point:0,fence:0,grave:0,box:0,skipRule:0}};
function m3bGeo(k){const T=SALT.G.THREE;return M3B.geo[k]||(M3B.geo[k]=(()=>{const g=k==='cn'?new T.CylinderGeometry(0,.5,1,14):new T.CylinderGeometry(.5,.5,1,14);g.translate(0,.5,0);return g;})());}
function m3Kit(ch){return {ch:ch,bx:{},cy:{},cn:{},n:0};}
function m3F(x,z,a,y){return {x:x,z:z,a:a,c:Math.cos(a),s:Math.sin(a),y:y!=null?y:saltY(x,z)};}
function m3W(F,lx,lz){return [F.x+lx*F.c+lz*F.s,F.z-lx*F.s+lz*F.c];}
/* брусок у рамці споруди: (lx,ly,lz) — середина основи; gnd — висота береться з рельєфу під самим бруском */
function m3Box(K,F,mat,lx,ly,lz,sx,sy,sz,col,ry,rx,rz,gnd){const p=m3W(F,lx,lz);(K.bx[mat]||(K.bx[mat]=[])).push({x:p[0],y:(gnd?saltY(p[0],p[1]):F.y)+ly,z:p[1],sx:sx,sy:sy,sz:sz,ry:F.a+(ry||0),rx:rx||0,rz:rz||0,c:col==null?0xffffff:col});K.n++;}
function m3Cyl(K,F,mat,lx,ly,lz,d,h,col,cone,rx,rz,d2){const p=m3W(F,lx,lz),L=cone?K.cn:K.cy;(L[mat]||(L[mat]=[])).push({x:p[0],y:F.y+ly,z:p[1],sx:d,sy:h,sz:d2||d,ry:F.a,rx:rx||0,rz:rz||0,c:col==null?0xffffff:col});K.n++;}
function m3Col(K,F,lx,lz,hx,hz,y0,y1,s){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of [[-hx,-hz],[hx,-hz],[hx,hz],[-hx,hz]]){const p=m3W(F,lx+q[0],lz+q[1]);if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<z0)z0=p[1];if(p[1]>z1)z1=p[1];}g2Col(K.ch,x0,F.y+y0,z0,x1,F.y+y1,z1,s||'metal');}
function m3Flush(K){for(const m in K.bx)g2Inst(K.ch,K.bx[m],g2Mat(m));for(const m in K.cy)g2Inst(K.ch,K.cy[m],g2Mat(m),{geo:m3bGeo('cy')});for(const m in K.cn)g2Inst(K.ch,K.cn[m],g2Mat(m),{geo:m3bGeo('cn')});M3B.stat.box+=K.n;}
function m3Take(K,x,z,r){SALT.taken.push({x:x,z:z,r:r,ck:K.ch});if(M3B.log)M3B.log.push([x,z,r]);}
/* наявна збірка рушія (kit.place) / запечена модель (mlPlace) — із правилом розміщення */
function m3Put(K,name,x,z,yaw,rule,r){
  if(!m3Ok(x,z,r||1.2,rule)){M3B.stat.skipRule++;return null;}const ch=K.ch,ph=SALT.t.physics,kit=SALT.kit,b0=ph.boxes.length;let o=null;
  try{o=kit.place(name,x,z,yaw||0,{seed:1+((g2Hash(x,z,3)*9973)|0)},saltY(x,z),{dynamic:true});}catch(e){return null;}if(!o)return null;const bx=ph.boxes.slice(b0);
  if(typeof SALT_DEST_HP!=='undefined'&&SALT_DEST_HP[name]&&o.parent===kit.dynRoot&&typeof o.userData.update!=='function'&&typeof saltDestAdd==='function'){kit.dynRoot.remove(o);saltDestAdd(ch,o,bx,name);}
  else{if(o.parent===kit.dynRoot)ch.objs.push(o);for(const b of bx)ch.boxes.push(b);}
  m3Take(K,x,z,r||1.2);M3B.stat[name]=(M3B.stat[name]||0)+1;return o;
}
function m3Ml(K,key,x,z,yaw,rule,r,o){
  if(typeof MLD==='undefined'||!MLD.m||!MLD.m[key]||typeof mlPlace!=='function')return null;if(!m3Ok(x,z,r||1.2,rule)){M3B.stat.skipRule++;return null;}
  const ch=K.ch,ph=SALT.t.physics,b0=ph.boxes.length;let g=null;try{g=mlPlace({T:SALT.G.THREE,t:SALT.t,kit:SALT.kit,ch:ch},key,x,z,yaw||0,typeof ml2O==='function'?ml2O(key,o||{}):(o||{}));}catch(e){return null;}if(!g)return null;
  if(g.parent===SALT.kit.dynRoot){ch.objs.push(g);for(const b of ph.boxes.slice(b0))ch.boxes.push(b);}m3Take(K,x,z,r||1.2);M3B.stat[key]=(M3B.stat[key]||0)+1;return g;
}
/* ── дрібні споруди з брусків ── */
function m3Canopy(K,F,lx,w,d,h,col,cross){
  const p=m3W(F,lx,d*.5);if(!m3Ok(p[0],p[1],Math.min(w,d)*.4,'yard'))return false;
  for(const sx of [-w/2+.15,w/2-.15])m3Box(K,F,'steel_dark',lx+sx,-.3,d-.2,.1,h+.3,.1);m3Box(K,F,'paint_white',lx,h,d/2,w,.16,d,col==null?0x8d9aa3:col);m3Box(K,F,'steel_dark',lx,h-.1,d-.2,w,.1,.08);
  if(cross){m3Box(K,F,'paint_white',lx,h+.2,d-.02,.9,.26,.06,0xb3261e);m3Box(K,F,'paint_white',lx,h-.12,d-.02,.26,.9,.06,0xb3261e);}
  for(const sx of [-w/2+.15,w/2-.15])m3Col(K,F,lx+sx,d-.2,.08,.08,0,h,'metal');return true;
}
function m3Flag(K,F,lx,lz){const p=m3W(F,lx,lz);if(!m3Ok(p[0],p[1],.4,'yard'))return;const y=saltY(p[0],p[1])-F.y;m3Cyl(K,F,'steel_galv',lx,y,lz,.09,7.2);m3Box(K,F,'paint_white',lx+.75,y+6.5,lz,1.4,.42,.03,0x1f5fbf);m3Box(K,F,'paint_white',lx+.75,y+6.08,lz,1.4,.42,.03,0xf2c81e);m3Col(K,F,lx,lz,.08,.08,y,y+7.2,'metal');}
function m3Bench(K,F,lx,lz,ry){const p=m3W(F,lx,lz);if(m3Ml(K,'rl_bch',p[0],p[1],F.a+(ry||0),'yard',.9))return;if(!m3Ok(p[0],p[1],.8,'yard'))return;const y=saltY(p[0],p[1])-F.y;
  for(const s of [-.7,.7])m3Box(K,F,'steel_dark',lx+s,y,lz,.06,.44,.4,null,ry);m3Box(K,F,'wood_dark',lx,y+.44,lz,1.7,.05,.42,null,ry);m3Box(K,F,'wood_dark',lx,y+.6,lz-.19,1.7,.34,.04,null,ry);}
/* місця стоянки з розміткою; amb — місце «швидкої» (червоно-біле) */
function m3Bays(K,F,lx,lz,n,amb){
  const w=2.6,d=5.2;let k=0;for(let i=0;i<n;i++){const x=lx+(i-(n-1)/2)*w,p=m3W(F,x,lz+d/2);if(!m3Ok(p[0],p[1],2.2,'park'))continue;k++;
    for(const sx of [-w/2,w/2])for(let t=0;t<3;t++)m3Box(K,F,'paint_white',x+sx,.02,lz+.9+t*1.7,.1,.012,1.6,amb?0xb3261e:0xe8e4da,0,0,0,true);
    if(amb)for(let t=0;t<3;t++)m3Box(K,F,'paint_white',x,.02,lz+1.2+t*1.5,1.6,.012,.22,t&1?0xe8e4da:0xb3261e,0,0,0,true);}
  return k;
}
function m3Parasol(K,F,lx,lz,col){const p=m3W(F,lx,lz);if(!m3Ok(p[0],p[1],1.3,'yard'))return;const y=saltY(p[0],p[1])-F.y;m3Cyl(K,F,'wood_dark',lx,y+.7,lz,.9,.05);m3Cyl(K,F,'steel_dark',lx,y,lz,.06,2.3);m3Cyl(K,F,'paint_white',lx,y+2.05,lz,2.6,.5,col,true);
  for(const q of [[.8,0],[-.8,0]])m3Box(K,F,'wood_dark',lx+q[0],y,lz+q[1],.4,.45,.4);m3Col(K,F,lx,lz,.45,.45,y,y+.75,'wood');}
/* футбольні ворота й розмітка: рамка в центрі поля, довга вісь — локальна x */
function m3Pitch(K,F,L,W,stand){
  for(const sd of [-1,1]){const x=sd*(L/2-.5);for(const z of [-3.66,3.66])m3Cyl(K,F,'paint_white',x,0,z,.11,2.44,0xe8e4da);m3Box(K,F,'paint_white',x,2.44,0,.11,.11,7.43,0xe8e4da);
    for(const z of [-3.66,3.66])m3Box(K,F,'steel_galv',x+sd*.9,0,z,.05,1.9,.05,null,0,0,sd*-.42);m3Col(K,F,x,3.66,.1,.1,0,2.5,'metal');m3Col(K,F,x,-3.66,.1,.1,0,2.5,'metal');}
  const seg=(x0,z0,x1,z1)=>{const l=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.round(l/4));for(let i=0;i<n;i++){const t=(i+.5)/n;m3Box(K,F,'paint_white',x0+(x1-x0)*t,.03,z0+(z1-z0)*t,Math.abs(x1-x0)>.1?l/n:.1,.012,Math.abs(z1-z0)>.1?l/n:.1,0xe8e4da,0,0,0,true);}};
  const a=L/2-.5,b=W/2-.5;seg(-a,-b,a,-b);seg(-a,b,a,b);seg(-a,-b,-a,b);seg(a,-b,a,b);seg(0,-b,0,b);
  if(stand)for(let r=0;r<3;r++){m3Box(K,F,'concrete_dirty',0,0,b+2.2+r*.8,Math.min(L*.6,40),.45+r*.4,.8);m3Box(K,F,'wood_dark',0,.45+r*.4,b+2.2+r*.8,Math.min(L*.6,40),.05,.34);}
  if(stand)m3Col(K,F,0,b+3,Math.min(L*.3,20),1.3,0,1.3,'concrete');
}
/* секція огорожі між двома точками (локальні координати сцени): conc — бетонні плити, bar — металеві секції, wall — мур, pick — низька оградка */
function m3FenceSeg(K,ax,az,bx,bz,type,inC,skip){
  const len=Math.hypot(bx-ax,bz-az);if(len<1)return 0;const n=Math.max(1,Math.round(len/2.5)),ux=(bx-ax)/len,uz=(bz-az)/len,pl=len/n,yaw=Math.atan2(-uz,ux);let k=0;
  for(let i=0;i<n;i++){const t=(i+.5)/n,mx=ax+(bx-ax)*t,mz=az+(bz-az)*t;if(!inC(mx,mz)||K.fn>=260)continue;if(skip&&skip(mx,mz))continue;
    if(g2RoadDist(mx,mz).d<M3_RULE.fence.road||g2Land(mx,mz)===6||saltInBld(mx,mz)||Math.hypot(mx,mz)<6)continue;
    if(typeof c3SegOk==='function'&&!c3SegOk(mx-ux*pl/2,mz-uz*pl/2,mx+ux*pl/2,mz+uz*pl/2,.3))continue;
    const F=m3F(mx,mz,yaw,Math.min(saltY(mx-ux*pl/2,mz-uz*pl/2),saltY(mx+ux*pl/2,mz+uz*pl/2))),H=type==='pick'?1.05:type==='bar'?1.7:2.05;
    if(type==='conc'){m3Box(K,F,'concrete_dirty',0,-.3,0,pl-.06,2.3,.1);m3Box(K,F,'concrete',-pl/2,-.3,0,.2,2.5,.2);}
    else if(type==='wall'){m3Box(K,F,'brick',0,-.3,0,pl,2.25,.25);m3Box(K,F,'concrete',0,1.95,0,pl,.08,.33);}
    else{const c=type==='pick'?0x2b3a4d:0x3f5a43,nb=type==='pick'?5:7;m3Box(K,F,'paint_white',-pl/2,-.3,0,.08,H+.35,.08,c);for(const y of [.18,H-.14])m3Box(K,F,'paint_white',0,y,0,pl,.045,.045,c);for(let b=0;b<nb;b++)m3Box(K,F,'paint_white',-pl/2+(b+.5)*pl/nb,.18,0,.03,H-.3,.03,c);}
    const st=Math.abs(ux)<.12||Math.abs(uz)<.12?1:4;for(let q=0;q<st;q++){const c0=-pl/2+pl*q/st,c1=c0+pl/st,x0=mx+ux*c0,z0=mz+uz*c0,x1=mx+ux*c1,z1=mz+uz*c1;g2Col(K.ch,Math.min(x0,x1)-.08,F.y-.3,Math.min(z0,z1)-.08,Math.max(x0,x1)+.08,F.y+H,Math.max(z0,z1)+.08,type==='conc'||type==='wall'?'concrete':'metal');}
    K.fn++;k++;}
  M3B.stat.fence+=k;return k;
}
/* огорожа вздовж межі ділянки; ворота — там, де межа найближча до дороги (рахується раз на ділянку) */
function m3FenceRing(K,A,type,inC){
  const ox=SALT.ox,oz=SALT.oz,p=A.pts;
  if(A.gate===undefined){let bd=30,g=null;for(let i=0;i+1<p.length;i++){if(A.cut&&A.cut[i])continue;const mx=(p[i].x+p[i+1].x)/2-ox,mz=(p[i].z+p[i+1].z)/2-oz,d=g2RoadDist(mx,mz).d;if(d<bd&&d>.8){bd=d;g=[mx+ox,mz+oz];}}A.gate=g;}
  const G=A.gate,skip=G?(x,z)=>Math.hypot(x+ox-G[0],z+oz-G[1])<2.4:null;
  for(let i=0;i+1<p.length;i++){if(A.cut&&A.cut[i])continue;m3FenceSeg(K,p[i].x-ox,p[i].z-oz,p[i+1].x-ox,p[i+1].z-oz,type,inC,skip);}
}
/* високі споруди */
function m3WTower(K,F){m3Cyl(K,F,'concrete',0,-.4,0,2.2,.9);m3Cyl(K,F,'steel_galv',0,.4,0,1.3,12,0xb9bcb6);m3Cyl(K,F,'steel_galv',0,12.4,0,3.4,1.2,0xb9bcb6,true,Math.PI);m3Cyl(K,F,'steel_galv',0,12.4,0,3.4,4.6,0xb9bcb6);m3Cyl(K,F,'steel_rust',0,17,0,3.5,.9,null,true);
  for(let y=1;y<16.5;y+=.4)m3Box(K,F,'steel_dark',0,y,y<12.4?.7:1.76,.4,.03,.03);m3Col(K,F,0,0,.7,.7,0,12.4,'metal');m3Col(K,F,0,0,1.7,1.7,12.4,17.6,'metal');}
function m3Mast(K,F,H){const w=1.5;m3Box(K,F,'concrete',0,-.3,0,w+1.2,.5,w+1.2);
  for(let y=0,i=0;y<H;y+=3,i++){const c=i%2?0xe8e4da:0xb3261e,h=Math.min(3,H-y);for(const q of [[-1,-1],[1,-1],[1,1],[-1,1]])m3Box(K,F,'paint_white',q[0]*w/2,y+.2,q[1]*w/2,.09,h,.09,c);
    for(const q of [[0,-1,w,.05],[0,1,w,.05],[-1,0,.05,w],[1,0,.05,w]])m3Box(K,F,'paint_white',q[0]*w/2,y+.2+h-.05,q[1]*w/2,q[2],.05,q[3],c);
    for(const q of [[0,-1,0],[0,1,0],[-1,0,1.5708],[1,0,1.5708]])m3Box(K,F,'steel_galv',q[0]*w/2,y+.2,q[1]*w/2,.04,Math.hypot(h,w),.04,null,q[2],0,(i%2?1:-1)*Math.atan2(w,h));}
  for(const y of [H-2.5,H-5.5])for(const q of [[1,0],[-1,0],[0,1]])m3Box(K,F,'paint_white',q[0]*(w/2+.25),y,q[1]*(w/2+.25),.28,1.9,.28,0xd7d7d2);m3Cyl(K,F,'paint_white',0,H-8.5,w/2+.5,1.1,.35,0xd7d7d2,false,1.5708);
  m3Box(K,F,'paint_white',0,H+.2,0,.16,.2,.16,0xb3261e);m3Col(K,F,0,0,w/2+.1,w/2+.1,0,H,'metal');}
function m3Chimney(K,F,H){const n=5;for(let i=0;i<n;i++){const d=3.4-i*.32;m3Cyl(K,F,'brick',0,i*H/n-(i?0:.5),0,d,H/n+(i?0:.5));}for(const y of [H-2.2,H-5.8])m3Cyl(K,F,'paint_white',0,y,0,2.3,1.5,y>H-3?0xb3261e:0xe8e4da);m3Col(K,F,0,0,1.6,1.6,0,H,'concrete');}
function m3Silos(K,F,n){for(let i=0;i<n;i++){const x=(i-(n-1)/2)*4.6;m3Cyl(K,F,'concrete',x,-.4,0,4.2,.7);m3Cyl(K,F,'steel_galv',x,.3,0,4,10.5);m3Cyl(K,F,'steel_galv',x,10.8,0,4.1,1.5,null,true);for(let y=1;y<10.5;y+=.4)m3Box(K,F,'steel_dark',x,y,2.03,.4,.03,.03);m3Col(K,F,x,0,1.9,1.9,0,11.6,'metal');}
  m3Box(K,F,'steel_dark',0,11.4,0,(n-1)*4.6+.8,.08,.6);}
function m3Hay(K,F,n,rnd){for(let i=0;i<n;i++){const x=(i%4)*1.5-2.2+(rnd()-.5)*.3,z=((i/4)|0)*1.4;m3Cyl(K,F,'wood_dark',x+.6,.65,z,1.3,1.2,0xc9a85a,false,0,1.5708);}m3Col(K,F,0,Math.max(0,((n-1)/4|0))*.7,3,1+((n-1)/4|0)*.7,0,1.3,'wood');}
function m3Subst(K,F){
  m3Box(K,F,'concrete_dirty',0,-.25,0,9,.33,7);for(const x of [-2.2,2.2]){const p=m3W(F,x,0);if(!m3Put(K,'x_transformer',p[0],p[1],F.a,'def',1.4)){m3Box(K,F,'paint_white',x,.08,0,1.8,1.9,1.3,0x8d9aa3);for(let f=0;f<5;f++)m3Box(K,F,'steel_dark',x-.7+f*.35,.3,.72,.05,1.3,.2);m3Col(K,F,x,0,.9,.7,0,2,'metal');}}
  for(const x of [-3.6,3.6]){m3Box(K,F,'concrete',x,0,-2.4,.26,6.2,.26);m3Col(K,F,x,-2.4,.15,.15,0,6.2,'concrete');}m3Box(K,F,'steel_galv',0,6,-2.4,7.6,.2,.2);for(const x of [-2.2,0,2.2])m3Cyl(K,F,'paint_white',x,5.3,-2.4,.16,.7,0x6b4a3a);
  const C=[[-4.5,-3.5],[4.5,-3.5],[4.5,3.5],[-4.5,3.5]],all=()=>true;for(let i=0;i<4;i++){const a=m3W(F,C[i][0],C[i][1]),b=m3W(F,C[(i+1)%4][0],C[(i+1)%4][1]);m3FenceSeg(K,a[0],a[1],b[0],b[1],'bar',all,i===2?((x,z)=>Math.hypot(x-(a[0]+b[0])/2,z-(a[1]+b[1])/2)<1.4):null);}
}
/* ── план біля будинку: рамка на середині «лицьового» боку (до найближчої дороги), +z — від стіни ── */
function m3bSides(g,lx,lz){
  const S=[[g.ux,g.uz,g.L/2,g.W,6],[-g.ux,-g.uz,g.L/2,g.W,6],[-g.uz,g.ux,g.W/2,g.L,0],[g.uz,-g.ux,g.W/2,g.L,0]];
  for(const s of S){s[5]=g2RoadDist(lx+s[0]*(s[2]+2),lz+s[1]*(s[2]+2)).d;s[6]=m3F(lx+s[0]*s[2],lz+s[1]*s[2],Math.atan2(s[0],s[1]));}
  let f=S[2];for(const s of S)if(s[5]+s[4]<f[5]+f[4])f=s;const b=S[S.indexOf(f)^1];return {S:S,f:f,b:b,F:f[6],Fb:b[6],fw:f[3],fd:f[5]};
}
function m3bHouse(K,b,B){
  const m=m3Class(b),k=m.k,g=m.g,lx=g.cx-SALT.ox,lz=g.cz-SALT.oz,map=m.src!=='geo',hh=(Math.imul(Math.round(b.cx*3)|0,0x9E3779B1)^Math.imul(Math.round(b.cz*3)|0,0x85EBCA6B))>>>0,rnd=g2Rnd(hh&0xffff,hh>>>16);
  if(k==='house'||k==='shed'||k==='service')return;if(!map&&k!=='farm'&&k!=='garage'&&k!=='apt')return;
  const Q=m3bSides(g,lx,lz),F=Q.F,Fb=Q.Fb,fw=Q.fw,put=(Fr,name,x,z,rule,r,ry)=>{const p=m3W(Fr,x,z);return m3Put(K,name,p[0],p[1],Fr.a+(ry||0),rule,r);};M3B.stat.bld++;
  if(k==='school'||k==='kinder'){m3Canopy(K,F,0,5,2.6,3.1,0x8d9aa3);if(k==='school')m3Flag(K,F,fw*.3,5);m3Bench(K,F,-4,2.2);m3Bench(K,F,4,2.2);
    for(const c of [[Fb,0,9],[Q.S[0][6],0,9],[Q.S[1][6],0,9],[F,-fw*.35,10]]){if(put(c[0],'x_playground',c[1],c[2],'play',5))break;}
    if(k==='school')for(const c of [[Fb,0,26],[Q.S[0][6],0,26],[Q.S[1][6],0,26]]){const p=m3W(c[0],c[1],c[2]);if(m3Ok(p[0],p[1],17,'pitch')){m3Pitch(K,m3F(p[0],p[1],c[0].a),36,20,false);m3Take(K,p[0],p[1],19);break;}}}
  else if(k==='hospital'||k==='clinic'){m3Canopy(K,F,0,k==='hospital'?7:4.5,3.2,3.2,0xe8e4da,true);if(Q.fd>9)m3Bays(K,F,fw*.3,3.6,k==='hospital'?2:1,true);m3Bench(K,F,-5,2.2);m3Bench(K,F,5,2.2);
    put(Fb,'generator',fw*.25,2.6,'yard',1.2);if(k==='hospital')put(Fb,'x_tank',-fw*.25,3.4,'yard',2);}
  else if(k==='shop'||k==='market'||k==='food'){const w=Math.max(3.5,Math.min(fw*.6,k==='market'?12:6));m3Canopy(K,F,0,w,2.4,3,[0xd2622a,0x8d9aa3,0x3f5a43,0xffb347][hh%4]);
    if(k==='market'&&Q.fd>12)m3Bays(K,F,0,4.2,Math.max(2,Math.min(8,Math.floor(fw/2.7))),false);
    if(k==='food'){m3Parasol(K,F,-w/2-2.2,3,0xd2622a);m3Parasol(K,F,w/2+2.2,3,0xffb347);}
    put(Fb,'dumpster',fw*.3,2.4,'yard',1.3,Math.PI);put(Fb,'pallet_stack',-fw*.25,2.2,'yard',1);if(k==='market')put(Fb,'pallet_stack',-fw*.25+1.6,2.3,'yard',1);}
  else if(k==='public'||k==='office'||k==='hotel'||k==='station'||k==='sport'){m3Canopy(K,F,0,k==='station'?8:4.5,2.6,3.2,0x8d9aa3);if(k==='public')m3Flag(K,F,fw*.3,4.5);m3Bench(K,F,-4.5,2.2);if(k!=='office')m3Bench(K,F,4.5,2.2);const p=m3W(F,3,1.4);m3Ml(K,'l_trs',p[0],p[1],F.a,'yard',.5);}
  else if(k==='ind'||k==='ware'){const Y=Q.S[2]===Q.f||Q.S[3]===Q.f?Fb:Q.S[2][6];put(Y,'pallet_stack',-3,2.4,'ind',1);put(Y,'pallet_stack',-1.2,2.6,'ind',1);for(let i=0;i<2+(hh&1);i++)put(Y,'barrel',2+i*.9,2.2+(i&1)*.7,'ind',.5);
    put(Y,k==='ware'?'container20':'x_pipe_rack',fw*.3,5,'ind',3.4);if(g.A>1200)put(Fb,'x_tank',-fw*.3,5.5,'ind',2.6);
    if(k==='ind'&&g.A>1800&&(hh&1)){const p=m3W(Q.S[0][6],0,7);if(m3Ok(p[0],p[1],3.5,M3_RULE.ind)){m3Chimney(K,m3F(p[0],p[1],0),30+(hh>>3)%12);m3Take(K,p[0],p[1],4);}}}
  else if(k==='garage'){const s=Q.S[2][5]<=Q.S[3][5]?Q.S[2]:Q.S[3],Fg=s[6],n=Math.max(1,Math.floor((g.L-.8)/3.4)),COL=[0x6b4a3a,0x3f5a43,0x55606b,0x7a3b2c,0x8d9aa3];
    for(let i=0;i<n;i++){const x=(i-(n-1)/2)*3.4,hgt=Math.min(2.15,g.h-.5);m3Box(K,Fg,'paint_white',x,.06,.05,2.7,hgt,.07,COL[(hh+i*7)%5]);m3Box(K,Fg,'steel_dark',x,hgt+.06,.06,2.86,.08,.1);m3Box(K,Fg,'steel_dark',x,.9,.1,.06,.3,.03);}}
  else if(k==='farm'){const E=Q.S[0][6],p=m3W(E,0,5.5);if(m3Ok(p[0],p[1],5,'tower')){m3Silos(K,m3F(p[0],p[1],E.a),2+(hh&1));m3Take(K,p[0],p[1],6.5);}
    const q=m3W(Fb,fw*.2,4.5);if(m3Ok(q[0],q[1],3.5,'yard')){m3Hay(K,m3F(q[0],q[1],Fb.a),5+(hh%6),rnd);m3Take(K,q[0],q[1],3.6);}
    const c=m3W(F,-fw*.25,9);if(m3Ok(c[0],c[1],7,'yard')){const Fp=m3F(c[0],c[1],F.a),R=[[-7,-5],[7,-5],[7,5],[-7,5]],all=()=>true;for(let i=0;i<4;i++){const a=m3W(Fp,R[i][0],R[i][1]),d=m3W(Fp,R[(i+1)%4][0],R[(i+1)%4][1]);m3Rails(K,a[0],a[1],d[0],d[1],i===0);}}}
  else if(k==='apt'){if(hh%3===0)for(const c of [[Fb,0,11],[Fb,fw*.3,13],[Fb,-fw*.3,13]]){if(put(c[0],'x_playground',c[1],c[2],'play',5))break;}
    if(map||hh%2===0){put(Q.S[0][6],'dumpster',0,3,'yard',1.3);put(Q.S[0][6],'dumpster',1.9,3,'yard',1.3);}
    if(m.sub==='shop'||m.sub==='food'||m.sub==='clinic')m3Canopy(K,F,-fw*.25,4,2,3,m.sub==='clinic'?0xe8e4da:[0xd2622a,0x8d9aa3,0x3f5a43][hh%3],m.sub==='clinic');}
}
/* загін із жердин (ферма): стовпчики й дві жердини; gap — прохід посередині секції */
function m3Rails(K,ax,az,bx,bz,gap){const len=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.round(len/2.4)),ux=(bx-ax)/len,uz=(bz-az)/len,pl=len/n,yaw=Math.atan2(-uz,ux);
  for(let i=0;i<n;i++){if(gap&&i===(n>>1))continue;const mx=ax+ux*(i+.5)*pl,mz=az+uz*(i+.5)*pl;if(g2RoadDist(mx,mz).d<1||saltInBld(mx,mz))continue;const F=m3F(mx,mz,yaw);m3Box(K,F,'wood_dark',-pl/2,-.3,0,.12,1.5,.12);for(const y of [.5,.95])m3Box(K,F,'wood_dark',0,y,0,pl,.08,.05);
    g2Col(K.ch,Math.min(mx-ux*pl/2,mx+ux*pl/2)-.06,F.y,Math.min(mz-uz*pl/2,mz+uz*pl/2)-.06,Math.max(mx-ux*pl/2,mx+ux*pl/2)+.06,F.y+1.1,Math.max(mz-uz*pl/2,mz+uz*pl/2)+.06,'wood');}}
/* ── ділянки з мапи ── */
function m3bArea(K,A,B,inC){
  const ox=SALT.ox,oz=SALT.oz,c=A.c;
  if(c==='school'||c==='kinder'||c==='hospital'){if(A.a<45000)m3FenceRing(K,A,'bar',inC);return;}
  if(c==='industrial'||c==='military'||c==='quarry'){if(A.a<(c==='military'?150000:60000)&&A.a>600)m3FenceRing(K,A,'conc',inC);return;}
  if(c==='cem'){m3FenceRing(K,A,'pick',inC);let bl=0,ux=1,uz=0;const p=A.pts;for(let i=0;i+1<p.length;i++){const dx=p[i+1].x-p[i].x,dz=p[i+1].z-p[i].z,l=Math.hypot(dx,dz);if(l>bl){bl=l;ux=dx/l;uz=dz/l;}}
    const yaw=Math.atan2(-uz,ux),R=Math.hypot(A.bb[2]-A.bb[0],A.bb[3]-A.bb[1])/2;let n=0;
    for(let u=-R;u<=R&&n<220;u+=3.1)for(let v=-R;v<=R&&n<220;v+=4.6){if(Math.abs(Math.round(v/4.6))%5===2)continue;const wx=A.cx+ux*u-uz*v,wz=A.cz+uz*u+ux*v,x=wx-ox,z=wz-oz;if(!inC(x,z)||!pip2D(wx,wz,p))continue;const h=g2Hash(Math.round(wx),Math.round(wz),5);if(h<.14)continue;
      if(!m3Ok(x,z,.9,'grave'))continue;const F=m3F(x+(h-.5)*.5,z,yaw),t=(h*97|0)%6;m3Box(K,F,'concrete_dirty',0,-.05,0,.95,.2,1.95,t>3?0x9a9a94:0xffffff);
      if(t<2){const col=[0x2b3a4d,0x1c1c1c][t];m3Box(K,F,'paint_white',0,.1,-.85,.07,1.5,.07,col);m3Box(K,F,'paint_white',0,1.15,-.85,.7,.07,.07,col);m3Box(K,F,'paint_white',0,.72,-.85,.42,.06,.06,col,0,0,.35);}
      else if(t<4){m3Box(K,F,'concrete',0,.12,-.82,.62,t===2?1.05:.8,.13,t===2?0x3a3a3c:0x55565a);m3Box(K,F,'concrete',0,.1,-.82,.8,.12,.3,0x55565a);}
      else{m3Box(K,F,'wood_dark',0,.1,-.85,.09,1.4,.09);m3Box(K,F,'wood_dark',0,1.05,-.85,.62,.09,.09);}
      n++;}
    M3B.stat.grave+=n;if(n)M3B.stat.area++;return;}
  const x=A.cx-ox,z=A.cz-oz;if(!inC(x,z))return;
  if(c==='pitch'||c==='stadium'||c==='track'){let bl=0,ux=1,uz=0;const p=A.pts;for(let i=0;i+1<p.length;i++){const dx=p[i+1].x-p[i].x,dz=p[i+1].z-p[i].z,l=Math.hypot(dx,dz);if(l>bl){bl=l;ux=dx/l;uz=dz/l;}}
    let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const q of p){const dx=q.x-A.cx,dz=q.z-A.cz,u=dx*ux+dz*uz,v=-dx*uz+dz*ux;if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v;}
    const L=Math.min(105,u1-u0-2),W=Math.min(68,v1-v0-2);if(L<16||W<9||saltInBld(x,z)||g2RoadDist(x,z).d<3)return;m3Pitch(K,m3F(x,z,Math.atan2(-uz,ux)),L,W,c==='stadium');m3Take(K,x,z,Math.min(L,W)/2);M3B.stat.area++;return;}
  if(c==='play'){if(m3Put(K,'x_playground',x,z,0,'play',4.5)){const F=m3F(x,z,0);m3Bench(K,F,6,0,1.5708);M3B.stat.area++;}}
}
/* ── точки з мапи ── */
function m3bPoint(K,p,x,z,B){
  const k=p.k,hh=(g2Hash(Math.round(p.x),Math.round(p.z),9)*1e6)|0;
  if(k==='stop'){const rd=g2RoadDist(x,z);if(!rd.s||rd.d>28)return;const s=rd.s,wx=p.x,wz=p.z,sl=Math.hypot(s.bx-s.ax,s.bz-s.az)||1,t=Math.max(0,Math.min(sl,(wx-s.ax)*rd.ux+(wz-s.az)*rd.uz)),px=s.ax+rd.ux*t,pz=s.az+rd.uz*t;
    let nx=wx-px,nz=wz-pz,l=Math.hypot(nx,nz);if(l<.05){nx=-rd.uz;nz=rd.ux;l=1;}nx/=l;nz/=l;const sx=px+nx*(s.hw+2.6)-SALT.ox,sz=pz+nz*(s.hw+2.6)-SALT.oz,yaw=Math.atan2(-nx,-nz),F=m3F(sx,sz,yaw);
    if(m3Ml(K,'m_shl',sx,sz,yaw,'stop',1.6,{y:saltY(sx,sz)+.1})){const q=m3W(F,2.6,0);m3Ml(K,'l_trs',q[0],q[1],yaw,'stop',.4);M3B.stat.point++;return;}
    if(!m3Ok(sx,sz,1.6,'stop'))return;const c=[0x1f5fbf,0x3f5a43,0x8d9aa3][hh%3];m3Box(K,F,'concrete_dirty',0,-.2,0,4.2,.3,2);m3Box(K,F,'paint_white',0,.1,-.85,4,2.3,.1,c);for(const sd of [-1.95,1.95])m3Box(K,F,'paint_white',sd,.1,-.15,.1,2.3,1.4,c);
    m3Box(K,F,'corrugated_roof',0,2.4,-.05,4.4,.1,2.1);m3Box(K,F,'wood_dark',0,.55,-.6,3.2,.06,.4);for(const sd of [-1.4,1.4])m3Box(K,F,'steel_dark',sd,.1,-.6,.06,.45,.36);
    m3Col(K,F,0,-.85,2,.08,0,2.4,'metal');m3Col(K,F,-1.95,-.15,.07,.7,0,2.4,'metal');m3Col(K,F,1.95,-.15,.07,.7,0,2.4,'metal');m3Take(K,sx,sz,2.4);M3B.stat.point++;return;}
  if(saltInBld(x,z))return;                                                                       // вежу чи димар, намальовані на мапі контуром будинку, поверх будинку не ставимо
  const F=m3F(x,z,(hh%628)/100);
  if(k==='play'){if(m3Put(K,'x_playground',x,z,F.a,'play',4.5))M3B.stat.point++;}
  else if(k==='well'){if(m3Put(K,'x_well',x,z,F.a,'well',1.3))M3B.stat.point++;}
  else if(k==='pitch'){if(!m3AreaAt(p.x,p.z,{pitch:1,stadium:1})&&m3Ok(x,z,15,'pitch')){m3Pitch(K,F,30,18,false);m3Take(K,x,z,17);M3B.stat.point++;}}
  else if(k==='wtower'){if(m3Ok(x,z,2.2,'tower')){m3WTower(K,F);m3Take(K,x,z,3);M3B.stat.point++;}}
  else if(k==='mast'){if(m3Ok(x,z,1.8,'tower')){m3Mast(K,F,27+(hh%7)*3);m3Take(K,x,z,2.5);M3B.stat.point++;}}
  else if(k==='chimney'){if(m3Ok(x,z,2.4,'tower')){m3Chimney(K,F,28+(hh%10)*1.5);m3Take(K,x,z,3);M3B.stat.point++;}}
  else if(k==='silo'){if(m3Ok(x,z,4.5,'tower')){m3Silos(K,F,2);m3Take(K,x,z,6);M3B.stat.point++;}}
  else if(k==='tank'){if(m3Put(K,'x_tank',x,z,F.a,'tower',2.6))M3B.stat.point++;}
  else if(k==='subst'){if(m3Ok(x,z,5.5,'tower')){m3Subst(K,F);m3Take(K,x,z,6.5);M3B.stat.point++;}}
  else if(k==='parking'){const rd=g2RoadDist(x,z),Fp=m3F(x,z,rd.s?Math.atan2(rd.ux,rd.uz):0);if(m3Bays(K,Fp,0,-2.6,5,false)){m3Take(K,x,z,5);M3B.stat.point++;}}
  else if(k==='bazaar'){const ST=['m_frt','m_veg','m_chs','m_fsh','m_pop'];let n=0;for(let i=0;i<5;i++){const q=m3W(F,(i-2)*3.4,0);if(m3Ml(K,ST[(hh+i)%5],q[0],q[1],F.a,'yard',1.5))n++;
      else if(m3Ok(q[0],q[1],1.4,'yard')){const Fs=m3F(q[0],q[1],F.a),c=[0xd2622a,0xffb347,0x3f5a43,0x1f5fbf,0xe8e4da][(hh+i)%5];m3Box(K,Fs,'wood_dark',0,0,0,2.4,.85,1.1);for(const sx of [-1.15,1.15])m3Box(K,Fs,'steel_dark',sx,0,.5,.05,2.2,.05);m3Box(K,Fs,'paint_white',0,2.2,.1,2.7,.07,1.9,c,0,.18);m3Col(K,Fs,0,0,1.2,.55,0,.9,'wood');m3Take(K,q[0],q[1],1.5);n++;}}
    if(n)M3B.stat.point++;}
}
function m3bBuild(ch,B){
  if(!m3On()||!B.near||!SALT.G||typeof M3==='undefined')return;const ox=SALT.ox,oz=SALT.oz,X0=B.X0,Z0=B.Z0,X1=X0+B.CH,Z1=Z0+B.CH,K=m3Kit(ch),inC=(x,z)=>x>=X0&&x<X1&&z>=Z0&&z<Z1;K.fn=0;
  M3.self=true;try{
  const I=saltBIdx(),seen=new Set();
  for(let i=Math.floor((X0+ox)/40);i<=Math.floor((X1+ox)/40);i++)for(let j=Math.floor((Z0+oz)/40);j<=Math.floor((Z1+oz)/40);j++){const l=I.m.get((i+50000)*131072+(j+50000));if(!l)continue;
    for(const b of l){if(seen.has(b))continue;seen.add(b);if(!inC(b.cx-ox,b.cz-oz)||(SALT.ruin&&SALT.ruin.get(b)))continue;try{m3bHouse(K,b,B);}catch(e){console.warn('map3b bld',e);}}}
  const As=new Set();for(let i=Math.floor((X0+ox)/240);i<=Math.floor((X1+ox)/240);i++)for(let j=Math.floor((Z0+oz)/240);j<=Math.floor((Z1+oz)/240);j++){const l=M3.lg.get(i*100003+j);if(l)for(const A of l)As.add(A);}
  for(const A of As){if(A.c==='residential'||A.c==='retail'||A.c==='commercial'||A.c==='garages'||A.c==='railway'||A.c==='farmyard'||A.c==='busst')continue;if(A.bb[2]-ox<X0||A.bb[0]-ox>X1||A.bb[3]-oz<Z0||A.bb[1]-oz>Z1)continue;try{m3bArea(K,A,B,inC);}catch(e){console.warn('map3b area',e);}}
  for(const p of M3.pt){const x=p.x-ox,z=p.z-oz;if(!inC(x,z))continue;try{m3bPoint(K,p,x,z,B);}catch(e){console.warn('map3b point',e);}}
  for(const f of M3.fn){const p=f.pts;for(let i=0;i+1<p.length;i++){const ax=p[i].x-ox,az=p[i].z-oz,bx=p[i+1].x-ox,bz=p[i+1].z-oz;if(Math.max(ax,bx)<X0||Math.min(ax,bx)>X1||Math.max(az,bz)<Z0||Math.min(az,bz)>Z1)continue;m3FenceSeg(K,ax,az,bx,bz,f.k==='wall'?'wall':'bar',inC,null);}}
  if(ch.dest&&ch.dest.length)try{saltDestMerge(SALT.kit,SALT.t,ch);}catch(e){console.warn('map3b merge',e);}                      // руйнівні предмети (бак, піддони, генератор, майданчик) зливаються в сітку ділянки, як і решта
  m3Flush(K);}finally{M3.self=false;}
}
if(typeof g2Add==='function')g2Add('map3b',m3bBuild);
