/* ===== 1149: базування на аеродромах за типом судна (прапорець SALT_FEAT.abase) =====
   На перонах аеродромів із мапи (poi2) поруч із наявними винищувачами (apark — їх не чіпаємо, їхні місця обходимо) стоять судна з моделей користувача.
   Хто де базується — залежить від типу й від аеродрому:
   · чий аеродром (квадрат кампанії / зона боїв, та сама aparkSide): наш — F-16, A-10, цивільні Cessna 172 і Boeing 747; ворожий — МіГ-29, Су-25, Мі-24;
   · довжина найближчої смуги: Boeing 747 — лише де смуга від 1700 м і на пероні є вільний круг радіусом 37 м; винищувачі й штурмовики — від 600 м; Cessna — від 300 м;
     Мі-24 смуга не потрібна — стає й на вертолітних майданчиках ворожого боку;
   · місце: кожен тип має свій радіус стоянки (розмах + запас), судна стоять рядами вздовж країв перону носом до його середини, не на руліжках і не ближче
     свого радіуса до сусіда. На телефоні й у легкому режимі — до двох суден на перон, інакше до чотирьох (і ще лайнер, де він поміщається).
   На стоянці судно холодне (у тепловізорі не світиться), злите в одну сітку на матеріал, має колайдери вздовж фюзеляжу й запис руйнування: ворожі беруться
   в захват («літак на стоянці» / «гелікоптер на стоянці»), горять і лишаються обгорілими; за влучання по наших і цивільних радіо попереджає.
   Знищене не з'являється знову до кінця гри. Модуль польотів (aflt) забирає судно зі стоянки на виліт (abaseTake) і повертає після посадки (abaseBack);
   якщо він увімкнений, близько чверті місць спочатку порожні — ці борти «в польоті» й за кілька хвилин повернуться.
   Лише додає: свій крок побудови ділянки (g2Add) і обгортка warTargets. Вимкнути: ?off=abase. */
const ABASE={list:[],dead:new Set(),pend:[],sayT:-99,cfg:{max:4,maxLite:2,rwyK:1,awayK:.28,hpK:.62},stat:{apron:0,pad:0,put:0,own:0,foe:0,civ:0,killed:0,pend:0,take:0,back:0,by:{}}};
function abaseOn(){return x43On('abase')&&x43On('tmod');}
/* найближча до точки смуга: {L, len, d}; обрізана краєм плитки смуга рахується довшою (далі вона ще не довантажилась) */
function abaseRwy(wx,wz,R){
  let best=null,bd=R||1500;try{for(const L of POI2.ln){if(L.k!=='runway'||L.len<200)continue;for(let i=0;i+1<L.pts.length;i++){const d=poi2SegD(wx,wz,L.pts[i].x,L.pts[i].z,L.pts[i+1].x,L.pts[i+1].z);if(d<bd){bd=d;best=L;}}}}catch(e){}
  return best?{L:best,len:best.len*((best.ca||best.cb)?1.6:1),d:bd}:null;
}
function abasePlan(q){
  if(q.ab)return q.ab;const P=q.ab={spots:[],side:aparkSide(q.cx,q.cz)},ring=q.ring,C=ABASE.cfg;if(!ring||ring.length<4)return P;
  const H=k=>aparkH(q.cx,q.cz,k+40),rw=abaseRwy(q.cx,q.cz),len=(rw?rw.len:0)/C.rwyK,lite=!!(SALT.lite||SALT.mob);P.len=Math.round(len);
  if(q.k==='helipad'){if(P.side==='enemy'&&H(1)<.7){const a=H(2)*6.283;P.spots.push({x:q.cx,z:q.cz,yaw:a,id:'mi24',r:ATYPE.mi24.r,k:'h'+Math.round(q.cx)+'|'+Math.round(q.cz)});}ABASE.stat.pad++;return P;}
  let bl=0,ux=1,uz=0;for(let i=0;i+1<ring.length;i++){const dx=ring[i+1].x-ring[i].x,dz=ring[i+1].z-ring[i].z,l=Math.hypot(dx,dz);if(l>bl){bl=l;ux=dx/l;uz=dz/l;}}
  const nx=-uz,nz=ux;let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of ring){const dx=p.x-q.cx,dz=p.z-q.cz,u=dx*ux+dz*uz,v=dx*nx+dz*nz;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v);}
  const W=(u,v)=>[q.cx+ux*u+nx*v,q.cz+uz*u+nz*v],occ=[];
  try{if(typeof aparkPlan==='function'){const A=aparkPlan(q);for(const s of A.spots)occ.push({x:s.x,z:s.z,r:9});}}catch(e){}
  const ok=(u,v,r)=>{const c=W(u,v);if(!pip2D(c[0],c[1],ring))return false;for(let a=0;a<8;a++){const p=W(u+Math.cos(a*.7854)*r*.85,v+Math.sin(a*.7854)*r*.85);if(!pip2D(p[0],p[1],ring))return false;}
    if(typeof poi2PavedW==='function'&&poi2PavedW(c[0],c[1],r*.5,null,['runway','taxiway']))return false;for(const o of occ)if(Math.hypot(o.x-c[0],o.z-c[1])<r+o.r+1.5)return false;return true;};
  /* черга типів: за стороною, далі відсіюємо тих, кому смуга закоротка */
  let want=P.side==='enemy'?['su25','mig29','mi24','su25','mig29','mi24']:['a10','f16','c172','f16','a10','c172'];const sh=Math.floor(H(3)*3);want=want.slice(sh).concat(want.slice(0,sh));
  if(P.side!=='enemy')want.unshift('b747');
  want=want.filter(id=>ATYPE[id].rwy<=len||id==='mi24');let n=0;const max=lite?C.maxLite:C.max;
  for(const id of want){const T=ATYPE[id],r=T.r,big=id==='b747';if(!big&&n>=max)break;if(big&&lite&&H(5)<.5)continue;
    const rows=[v0+r+1.5,v1-r-1.5];if(H(6)<.5)rows.reverse();let put=false;
    for(const v of rows){if(put||v1-v0<2*r+3)break;const sg=v<(v0+v1)/2?1:-1;for(let u=u0+r+2;u<=u1-r-2;u+=3){if(!ok(u,v,r))continue;const p=W(u,v),hx=nx*sg,hz=nz*sg;
        const sp={x:p[0],z:p[1],yaw:Math.atan2(hx,hz)+(H(n+9)-.5)*.06,id:id,r:r,k:'a'+Math.round(p[0])+'|'+Math.round(p[1])};sp.yaw0=sp.yaw;P.spots.push(sp);occ.push({x:p[0],z:p[1],r:r});put=true;if(!big)n++;
        /* частина бортів на початку «в польоті»: місце за ними, за кілька хвилин повернуться й сядуть (модуль aflt) */
        try{if(!big&&typeof AFLT!=='undefined'&&x43On('aflt')&&H(n+20)<C.awayK){sp.out=true;AFLT.away.push({s:sp,side:ATYPE[id].side==='civ'?'civ':P.side,id:id,hp:ATYPE[id].hp,t:X43.t+45+H(n+30)*150});ABASE.stat.away0=(ABASE.stat.away0||0)+1;}}catch(e){}break;}}}
  ABASE.stat.apron++;return P;
}
/* судно на стоянці: одна сітка на матеріал + запис руйнування + колайдери вздовж фюзеляжу. hp — якщо повертається з польоту пошкодженим */
function abasePut(ch,s,side,hp){
  if(ABASE.dead.has(s.k)||s.out||s.o)return null;if(!tmodNeed(s.id)){if(!ABASE.pend.some(q=>q.s===s)){ABASE.pend.push({ch:ch,s:s,side:side});ABASE.stat.pend++;}return null;}
  const G=SALT.G,T=G.THREE,TY=ATYPE[s.id],x=s.x-SALT.ox,z=s.z-SALT.oz,A=tmodStatic(T,s.id),g=A.g,M=A.M,y=saltY(x,z)+.05;g.position.set(x,y,z);g.rotation.y=s.yaw;G.scene.add(g);
  const sd=TY.side==='civ'?'civ':side,e=warDest(g,hp>0?Math.round(hp):Math.round(TY.hp*ABASE.cfg.hpK),'tatpark');e.r=Math.min(TY.r,14);const o={g:g,e:e,ch:ch,s:s,side:sd,id:s.id,bx:[],M:M};   // міцність на землі — hpK від льотної: паливо, боєкомплект, ніхто не маневрує
  e.ml2cb=()=>{ABASE.dead.add(s.k);ABASE.stat.killed++;s.o=null;try{if(sd==='enemy'){warRadio(TY.cls==='heli'?'Ворожий гелікоптер на стоянці знищено!':'Ворожий '+TY.nm+' '+TY.n+' на стоянці знищено!',3);sfx('taskOk',null,.6,1.1);}
      else warRadio(sd==='civ'?'Це був цивільний борт…':'Це був наш '+TY.n+'…',3);}catch(_){}};
  const fx=Math.sin(s.yaw),fz=Math.cos(s.yaw),fr=TY.fr,z0=M.bb[2]+fr,z1=M.bb[5]-fr,st=Math.max(2,fr*2.2),big=TY.cls==='liner',yb=big?1.8:.7,yt=big?8.2:Math.min(3.4,M.H*.62);
  for(let d=z0;d<=z1+.01;d+=st){const px=x+fx*d,pz=z+fz*d,b=g2Col(ch,px-fr,y+yb,pz-fr,px+fr,y+yt,pz+fr,'metal');if(b)o.bx.push(b);}e.boxes=o.bx;
  s.o=o;ABASE.list.push(o);ABASE.stat.put++;ABASE.stat[sd==='own'?'own':sd==='civ'?'civ':'foe']++;ABASE.stat.by[s.id]=(ABASE.stat.by[s.id]||0)+1;return o;
}
function abaseDrop(o){
  const G=SALT.G;try{G.scene.remove(o.g);}catch(e){}const q=DEST.list.indexOf(o.e);if(q>=0)DEST.list.splice(q,1);for(const b of o.bx){try{G.physics.removeBox(b);}catch(e){}const i=o.ch&&o.ch.boxes?o.ch.boxes.indexOf(b):-1;if(i>=0)o.ch.boxes.splice(i,1);}
  const i=ABASE.list.indexOf(o);if(i>=0)ABASE.list.splice(i,1);if(o.s.o===o)o.s.o=null;
}
/* забрати судно зі стоянки на виліт: місце лишається за ним (s.out), доки не повернеться або не загине */
function abaseTake(o){if(!o||o.e.dead)return null;const s=o.s,hp=Math.min(ATYPE[o.id].hp,o.e.hp/ABASE.cfg.hpK);abaseDrop(o);s.out=true;ABASE.stat.take++;return {s:s,hp:hp,ch:o.ch,side:o.side};}   // міцність — у мірі польоту
/* повернути на місце після посадки (або звільнити місце, якщо борт не повернувся: lost) */
function abaseBack(s,side,hp,lost){s.out=false;if(lost)return null;ABASE.stat.back++;const ch=abaseChunk(s);return ch?abasePut(ch,s,side==='civ'?'own':side,hp>0?hp*ABASE.cfg.hpK:0):null;}
function abaseChunk(s){try{const x=s.x-SALT.ox,z=s.z-SALT.oz;return SALT.chunks.get(saltChunkKey(Math.floor(x/SALT.CH),Math.floor(z/SALT.CH)))||null;}catch(e){return null;}}
function abaseBuild(ch,B){
  if(!abaseOn()||!B.near||typeof POI2==='undefined'||!POI2.ar||!POI2.ar.length||!SALT.G)return;
  const ox=SALT.ox,oz=SALT.oz,X0=B.X0,Z0=B.Z0,X1=X0+B.CH,Z1=Z0+B.CH;
  for(const q of POI2.ar){if((q.k!=='apron'&&q.k!=='helipad')||!q.bb)continue;if(q.bb[2]-ox<X0-60||q.bb[0]-ox>X1+60||q.bb[3]-oz<Z0-60||q.bb[1]-oz>Z1+60)continue;const P=abasePlan(q);
    for(const s of P.spots){const x=s.x-ox,z=s.z-oz;if(x<X0||x>=X1||z<Z0||z>=Z1)continue;try{abasePut(ch,s,P.side);}catch(e){console.error('abase put',e);}}}
}
if(typeof g2Add==='function')g2Add('abase',abaseBuild);
function abaseInit(G){
  try{if(typeof WAR_LBL!=='undefined'){WAR_LBL.tatp='літак на стоянці';WAR_LBL.tath='гелікоптер на стоянці';}}catch(e){}
  if(typeof warTargets==='function'){const o=warTargets;warTargets=function(G2){const out=o.apply(this,arguments);try{if(abaseOn())for(const a of ABASE.list)if(a.side==='enemy'&&!a.e.dead)out.push({ref:a,kind:a.id==='mi24'?'tath':'tatp',h:4.5,w:14,c:()=>WAR._c.copy(a.e.c)});}catch(e){}return out;};}
}
function abaseStep(G,dt){
  if((ABASE.cT=(ABASE.cT||0)-dt)>0)return;ABASE.cT=1;
  for(let i=ABASE.list.length-1;i>=0;i--){const a=ABASE.list[i];if(SALT.chunks.get(saltChunkKey(a.ch.ix,a.ch.iz))===a.ch)continue;abaseDrop(a);}
  /* моделі довантажились — ставимо тих, хто чекав (якщо ділянка ще жива) */
  if(ABASE.pend.length){const L=ABASE.pend;ABASE.pend=[];for(const q of L){if(SALT.chunks.get(saltChunkKey(q.ch.ix,q.ch.iz))!==q.ch)continue;if(!TMOD.m[q.s.id]){if(!TMOD.err[TMOD.grp[q.s.id]])ABASE.pend.push(q);continue;}try{abasePut(q.ch,q.s,q.side);}catch(e){console.error('abase late',e);}}}
  /* по наших і цивільних на стоянці не стріляємо */
  for(const a of ABASE.list){if(a.side==='enemy'||a.e.dead)continue;if(a.hp0==null)a.hp0=a.e.hp;if(a.e.hp<a.hp0-1){a.hp0=a.e.hp;if(X43.t-ABASE.sayT>8){ABASE.sayT=X43.t;try{warRadio(a.side==='civ'?'Це цивільний борт — не стріляй!':'Обережно — це наш '+ATYPE[a.id].n+'!',2.6);}catch(e){}}}}
}
x43Mod('abase',abaseInit,abaseStep);
