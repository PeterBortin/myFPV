/* ===== 1143: читання мапи — типи будинків, позначки, ділянки, правила розміщення (прапорець SALT_FEAT.map3; точні мітки OSM — SALT_FEAT.map3osm) =====
   Було: з векторної плитки бралися лише контури будинків із висотою, дороги, вода, шість «збірних» класів землі та три види позначок (храм, лікарня, АЗС);
   тип будинку вгадувався з площі, висоти й промзони довкола (тому школа чи магазин, якщо низькі й великі, ставали «цехом» із профнастилу).
   Стало (усе лише додає: з вимкненим прапорцем — як раніше):
   1) З плитки читається більше: УСІ позначки шару poi (клас і підклас), ділянки з власним класом (школа, садок, лікарня, цвинтар, спортмайданчик,
      стадіон, дитмайданчик, торгівля, офіси, промзона, гаражі, колія, військова, житлова), населені пункти (місто/село/хутір), адресні точки.
   2) Точні мітки OSM (Overpass, один запит на ~1,2 км довкола гравця, з кешем; не частіше ніж раз на 1 км руху, до 8 за гру): building=*, amenity, shop,
      leisure, man_made (водонапірна вежа, щогла, димар, силос, резервуар), power (підстанція, трансформатор), зупинки, огорожі й мури (лініями).
      Немає мережі чи сервер мовчить — працюємо з тим, що дала плитка.
   3) Тип будинку m3Class(b) — 21 вид (хата, сарай, багатоквартирний, школа, садок, лікарня, амбулаторія, крамниця, супермаркет, громадська будівля,
      офіс, готель, їдальня/кафе, станція, спортзал, храм, цех, склад, гаражі, ферма, службова будка). Черга джерел: мітка OSM → позначка всередині
      контуру чи впритул → ділянка, на якій стоїть → форма й оточення (довгий вузький у селі — ферма, довгий низький у місті — гаражі тощо).
      Від типу залежать: «каркас» (хата / багатоповерхівка / цех), стіни й дах, фасадна текстура, а далі — що ставиться поруч (map3b).
   4) Правила розміщення m3Ok(x,z,r,правило): не на полотні дороги й не ближче заданого до краю, не в будинку й не впритул, не у воді, не на смугах
      і перонах, не на колії, на рівному, не в чужій «зайнятій» плямі; промислове — лише в промзоні чи біля цеху і не ближче 25 м до хат.
   Перевірка: m3Report() у консолі — скільки будинків якого типу і з якого джерела. Вимкнути все: ?off=map3; лише запит OSM: ?off=map3osm. */
const M3={p:[],pg:new Map(),pk:new Set(),pt:[],l:[],lk:new Set(),lg:new Map(),pl:[],plk:new Set(),hn:new Map(),hk:new Set(),fn:[],fk:new Set(),dl:new Map(),ver:1,rur:new Map(),
  q:{t:0,n:0,busy:false,cx:null,cz:null,st:0},
  stat:{poi:0,point:0,area:0,place:0,hn:0,osm:0,osmB:0,fence:0,q:0,qErr:'',cache:0,typed:0,refit:0,tex:0,skin:0,keep:0}};
/* позначка (клас/підклас плитки або значення мітки OSM) → вид; null — не цікавить */
const M3_POI={school:'school',college:'school',university:'school',kindergarten:'kinder',hospital:'hospital',clinic:'clinic',doctors:'clinic',dentist:'clinic',veterinary:'clinic',pharmacy:'shop',
  shop:'shop',grocery:'shop',convenience:'shop',alcohol_shop:'shop',clothing_store:'shop',bakery:'shop',butcher:'shop',hardware:'shop',supermarket:'market',mall:'market',department_store:'market',marketplace:'bazaar',
  fast_food:'food',restaurant:'food',cafe:'food',bar:'food',beer:'food',pub:'food',ice_cream:'food',
  town_hall:'public',townhall:'public',post:'public',post_office:'public',police:'public',fire_station:'public',library:'public',bank:'public',museum:'public',theatre:'public',cinema:'public',community_centre:'public',courthouse:'public',art_gallery:'public',music:'public',
  lodging:'hotel',hotel:'hotel',hostel:'hotel',motel:'hotel',guest_house:'hotel',railway:'station',station:'station',halt:'station',bus_station:'station',tram_stop:'stop',subway_entrance:null,
  bus:'stop',bus_stop:'stop',playground:'play',pitch:'pitch',stadium:'sport',sports_centre:'sport',swimming:'sport',swimming_pool:'sport',cemetery:'cem',grave_yard:'cem',
  water_tower:'wtower',tower:'mast',mast:'mast',communications_tower:'mast',chimney:'chimney',silo:'silo',storage_tank:'tank',substation:'subst',transformer:'subst',water_well:'well',parking:'parking',
  place_of_worship:null,fuel:null,atm:null,entrance:null,toilets:null,bicycle_parking:null,recycling:null,park:null};
const M3_PT={stop:1,play:1,pitch:1,cem:1,wtower:1,mast:1,chimney:1,silo:1,tank:1,subst:1,well:1,parking:1,bazaar:1};                 // окремі споруди, а не тип будинку
const M3_STRONG={school:1,kinder:1,hospital:1,station:1,market:1,sport:1};                                                             // такі позначки визначають увесь будинок
const M3_AREA={school:'school',university:'school',college:'school',kindergarten:'kinder',hospital:'hospital',cemetery:'cem',pitch:'pitch',stadium:'stadium',playground:'play',track:'track',retail:'retail',
  commercial:'commercial',industrial:'industrial',garages:'garages',railway:'railway',military:'military',residential:'residential',quarry:'quarry',farmyard:'farmyard',bus_station:'busst'};
/* building=* з OSM → вид */
const M3_BT={apartments:'apt',residential:'res',dormitory:'apt',house:'house',detached:'house',semidetached_house:'house',bungalow:'house',cabin:'house',terrace:'house',farm:'house',static_caravan:'house',
  school:'school',university:'school',college:'school',kindergarten:'kinder',hospital:'hospital',retail:'shop',supermarket:'market',kiosk:'shop',commercial:'office',office:'office',government:'public',public:'public',civic:'public',
  fire_station:'public',industrial:'ind',manufacture:'ind',warehouse:'ware',hangar:'ware',garage:'garage',garages:'garage',carport:'garage',parking:'garage',barn:'farm',cowshed:'farm',farm_auxiliary:'farm',stable:'farm',sty:'farm',
  greenhouse:'farm',shed:'shed',hut:'shed',outbuilding:'shed',toilets:'shed',service:'service',transformer_tower:'service',church:'church',chapel:'church',cathedral:'church',mosque:'church',synagogue:'church',temple:'church',
  train_station:'station',transportation:'station',hotel:'hotel',sports_hall:'sport',grandstand:'sport',stadium:'sport',construction:'ind'};
const M3_BASE={house:'house',shed:'house',apt:'block',school:'block',kinder:'block',hospital:'block',clinic:'block',shop:'block',market:'block',public:'block',office:'block',hotel:'block',food:'block',station:'block',sport:'block',
  ind:'ind',ware:'ind',garage:'ind',farm:'ind',service:'ind'};
const M3_NAME={house:'хата',shed:'сарай',apt:'багатоквартирний',school:'школа',kinder:'дитсадок',hospital:'лікарня',clinic:'амбулаторія',shop:'крамниця',market:'супермаркет',public:'громадська будівля',office:'офіс',hotel:'готель',
  food:'кафе',station:'станція',sport:'спортзал',church:'храм',ind:'цех',ware:'склад',garage:'гаражі',farm:'ферма',service:'службова будка'};
/* правила розміщення: road — мінімум від краю полотна, bld — від стін, slope — перепад висот на плямі, ind — лише промислове оточення */
const M3_RULE={def:{road:1.2,bld:.6,slope:1.2},play:{road:6,bld:2,slope:.8},pitch:{road:4,bld:2,slope:1.6},stop:{road:.9,bld:.5,slope:1},park:{road:1.5,bld:1,slope:.7},grave:{road:2,bld:1,slope:3},
  tower:{road:5,bld:3,slope:1.2},ind:{road:3,bld:1.5,slope:1.2,ind:1},yard:{road:2,bld:.4,slope:1.5},well:{road:3,bld:1.2,slope:.8},fence:{road:.8,bld:0,slope:9}};
function m3On(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.map3!==false;}
/* цвинтар, спортмайданчик, стадіон і дитмайданчик з мапи — не місце для випадкового декору ділянки (авто, руїни, намети): saltFree там каже «зайнято» всім, крім map3b */
const M3_KEEP={cem:1,pitch:1,stadium:1,play:1};
if(typeof saltFree==='function'){const f0=saltFree;saltFree=function(x,z,pad){if(!M3.self&&M3.l.length&&(SALT.curCh||SALT.p2g)&&m3On()){try{if(m3AreaAt(x+SALT.ox,z+SALT.oz,M3_KEEP)){M3.stat.keep++;return false;}}catch(e){}}return f0.apply(this,arguments);};}
/* громадським будівлям балкони не личать (saltChunkBuildings) */
function m3NoBalc(b){return m3On()&&!!b.m3&&b.m3.src!=='geo'&&/^(school|kinder|hospital|clinic|market|shop|public|office|station|sport|food)$/.test(b.m3.k);}
function m3PoiKind(c,sc){if(sc&&Object.prototype.hasOwnProperty.call(M3_POI,sc))return M3_POI[sc];if(c&&Object.prototype.hasOwnProperty.call(M3_POI,c))return M3_POI[c];return null;}
/* ── 1) плитка: додаткові записи у список ознак (mvtFeatures) ── */
function m3Feat(F,n,f,tg,rings){
  if(!m3On())return;
  if(n==='poi'&&f.type===1){const c=tg.class||'',sc=tg.subclass||'';if(m3PoiKind(c,sc))F.push({L:'m3p',rings:rings,c:c,sc:sc});}
  else if((n==='landuse'||n==='landcover')&&f.type===3){const k=M3_AREA[tg.class]||M3_AREA[tg.subclass];if(k)F.push({L:'m3l',rings:rings,c:k});}
  else if(n==='place'&&f.type===1){if(tg.class)F.push({L:'m3c',rings:rings,c:tg.class});}
  else if(n==='housenumber'&&f.type===1){let h=F.m3h;if(!h){h=F.m3h={L:'m3h',rings:[[]]};F.push(h);}if(rings[0]&&rings[0][0])h.rings[0].push(rings[0][0]);}
}
/* запасний шлях (Overpass по рамці плитки): ті самі записи з міток OSM */
function m3OsmFeat(F,w,t,r){
  if(!m3On()||!t)return;const v=t.amenity||t.shop&&(/supermarket|mall|department_store/.test(t.shop)?t.shop:'shop')||t.leisure||t.man_made||t.power||(t.highway==='bus_stop'?'bus_stop':'');
  if(v&&m3PoiKind('',v)){let sx=0,sy=0;for(const q of r[0]){sx+=q[0];sy+=q[1];}F.push({L:'m3p',rings:[[[sx/r[0].length,sy/r[0].length]]],c:'',sc:v});}
  const a=M3_AREA[t.landuse]||M3_AREA[t.leisure]||M3_AREA[t.amenity];if(a&&r[0].length>3)F.push({L:'m3l',rings:r,c:a});
  if(t.building&&t.building!=='yes'&&M3_BT[t.building]){let sx=0,sy=0;for(const q of r[0]){sx+=q[0];sy+=q[1];}F.push({L:'m3b',rings:[[[sx/r[0].length,sy/r[0].length]]],c:t.building});}
}
function m3Key(x,z,s){return Math.floor(x/s)*100003+Math.floor(z/s);}
function m3AddPoi(x,z,k,src,raw){
  const id=Math.round(x)+'|'+Math.round(z)+'|'+k;if(M3.pk.has(id))return null;M3.pk.add(id);const p={x:x,z:z,k:k,src:src,raw:raw||''};
  if(M3_PT[k]){M3.pt.push(p);M3.stat.point++;}else{M3.p.push(p);const g=m3Key(x,z,120);let l=M3.pg.get(g);if(!l)M3.pg.set(g,l=[]);l.push(p);M3.stat.poi++;}
  M3.ver++;return p;
}
function m3AddArea(c,pts,cut){
  let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9,a=0;for(let i=0;i+1<pts.length;i++){const p=pts[i],q=pts[i+1];if(p.x<x0)x0=p.x;if(p.x>x1)x1=p.x;if(p.z<z0)z0=p.z;if(p.z>z1)z1=p.z;a+=p.x*q.z-q.x*p.z;}a=Math.abs(a)/2;if(a<12)return null;
  const id=c+'|'+Math.round((x0+x1)/2)+'|'+Math.round((z0+z1)/2)+'|'+Math.round(a/4);if(M3.lk.has(id))return null;M3.lk.add(id);
  const A={c:c,pts:pts,cut:cut||null,bb:[x0,z0,x1,z1],cx:(x0+x1)/2,cz:(z0+z1)/2,a:a};M3.l.push(A);
  for(let i=Math.floor(x0/240);i<=Math.floor(x1/240);i++)for(let j=Math.floor(z0/240);j<=Math.floor(z1/240);j++){const g=i*100003+j;let l=M3.lg.get(g);if(!l)M3.lg.set(g,l=[]);l.push(A);}
  M3.stat.area++;M3.ver++;return A;
}
/* ознака плитки → світ (tileElements) */
function m3Tile(t,f){
  if(!m3On())return;const E=WE,inT=q=>q[0]>=0&&q[0]<E&&q[1]>=0&&q[1]<E;
  if(f.L==='m3p'){for(const r of f.rings)for(const q of r){if(!inT(q))continue;const k=m3PoiKind(f.c,f.sc);if(!k)continue;const w=tileXZ(t,q[0],q[1]);m3AddPoi(w.x,w.z,k,'poi',f.sc||f.c);}}
  else if(f.L==='m3b'){for(const r of f.rings)for(const q of r){if(!inT(q))continue;const w=tileXZ(t,q[0],q[1]);m3AddPoi(w.x,w.z,'b:'+f.c,'osm',f.c);}}
  else if(f.L==='m3c'){for(const r of f.rings)for(const q of r){if(!inT(q))continue;const w=tileXZ(t,q[0],q[1]),id=Math.round(w.x/20)+'|'+Math.round(w.z/20);if(M3.plk.has(id))continue;M3.plk.add(id);M3.pl.push({x:w.x,z:w.z,c:f.c});M3.stat.place++;M3.rur.clear();}}
  else if(f.L==='m3h'){for(const q of f.rings[0]){if(!inT(q))continue;const w=tileXZ(t,q[0],q[1]),id=Math.round(w.x/3)+'|'+Math.round(w.z/3);if(M3.hk.has(id))continue;M3.hk.add(id);const g=m3Key(w.x,w.z,120);M3.hn.set(g,(M3.hn.get(g)||0)+1);M3.stat.hn++;}}
  else if(f.L==='m3l'){const ofm=t.vec&&t.vec.src==='ofm',on=p=>p[0]<=.5||p[0]>=E-.5||p[1]<=.5||p[1]>=E-.5;
    for(const r0 of f.rings){if(r0.length<4||(ofm&&ringArea(r0)<=0))continue;const r=clipPoly(r0.slice(0,-1));if(r.length<3)continue;const pts=r.map(p=>tileXZ(t,p[0],p[1])),cut=r.map((p,i)=>on(p)&&on(r[(i+1)%r.length]));pts.push(pts[0]);m3AddArea(f.c,pts,cut);}}
}
/* найменша ділянка з власним класом, що накриває точку (світові координати) */
function m3AreaAt(wx,wz,only){
  const l=M3.lg.get(m3Key(wx,wz,240));if(!l)return null;let best=null;
  for(const A of l){if(only&&!only[A.c])continue;if(wx<A.bb[0]||wx>A.bb[2]||wz<A.bb[1]||wz>A.bb[3])continue;if(best&&A.a>=best.a)continue;if(pip2D(wx,wz,A.pts))best=A;}
  return best;
}
/* село чи місто: найближчий населений пункт із мапи, а якщо їх немає — щільність забудови й адрес */
function m3Rural(wx,wz){
  const g=m3Key(wx,wz,240);let v=M3.rur.get(g);if(v!==undefined)return v;let best=null,bd=2600;
  for(const p of M3.pl){const d=Math.hypot(p.x-wx,p.z-wz);if(d<bd&&/^(city|town|village|hamlet|suburb|quarter|neighbourhood|isolated_dwelling)$/.test(p.c)){bd=d;best=p;}}
  if(best&&/^(village|hamlet|isolated_dwelling)$/.test(best.c))v=true;else if(best&&bd<1500)v=false;
  else{let n=0;try{const I=saltBIdx(),seen=new Set();for(let i=Math.floor((wx-160)/40);i<=Math.floor((wx+160)/40);i++)for(let j=Math.floor((wz-160)/40);j<=Math.floor((wz+160)/40);j++){const l=I.m.get((i+50000)*131072+(j+50000));if(l)for(const b of l)if(!seen.has(b)){seen.add(b);if(b.height-terrainH(b.cx,b.cz)>11)n+=4;else n++;}}}catch(e){}
    v=n<40;}
  M3.rur.set(g,v);return v;
}
/* форма будинку: площа, висота, довга й коротка сторони, напрям довгої */
function m3Geo(b){
  if(b.m3g)return b.m3g;const p=b.pts,n=p.length-1;let A=0,bl=0,ux=1,uz=0;
  for(let i=0;i<n;i++){A+=p[i].x*p[i+1].z-p[i+1].x*p[i].z;const dx=p[i+1].x-p[i].x,dz=p[i+1].z-p[i].z,l=Math.hypot(dx,dz);if(l>bl){bl=l;ux=dx/l;uz=dz/l;}}
  let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(let i=0;i<n;i++){const dx=p[i].x-b.cx,dz=p[i].z-b.cz,u=dx*ux+dz*uz,v=-dx*uz+dz*ux;if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v;}
  let L=u1-u0,W=v1-v0,cu=(u0+u1)/2,cv=(v0+v1)/2;const cx=b.cx+ux*cu-uz*cv,cz=b.cz+uz*cu+ux*cv;if(W>L){const q=L;L=W;W=q;const tx=ux;ux=-uz;uz=tx;}
  let g0=0;try{g0=terrainH(b.cx,b.cz);}catch(e){}
  return b.m3g={A:Math.abs(A)/2,h:Math.max(3,(b.height||g0+3)-g0),L:L,W:W,ux:ux,uz:uz,cx:cx,cz:cz,fill:Math.abs(A)/2/Math.max(1,L*W)};
}
function m3FromArea(c,g){
  return c==='school'?(g.A>110?'school':'shed'):c==='kinder'?(g.A>90?'kinder':'shed'):c==='hospital'?(g.A>140?'hospital':'service'):c==='retail'?(g.A>700?'market':'shop'):c==='commercial'?(g.h>=11||g.A>500?'office':'shop')
    :c==='industrial'||c==='quarry'?(g.A<55?'service':g.A>1600?'ware':'ind'):c==='garages'?'garage':c==='railway'?(g.A<60?'service':'ind'):c==='military'?(g.A<60?'service':'ware'):c==='farmyard'?(g.A<70?'shed':'farm'):c==='busst'?'station':c==='cem'?'shed':null;
}
function m3FromGeo(b,g){
  let zi=0,fi=0;for(const d of [[b.hw+5,0],[-b.hw-5,0],[0,b.hd+5],[0,-b.hd-5]]){const c=landAt(b.cx+d[0],b.cz+d[1]);if(c===4)zi++;else if(c===1)fi++;}
  const rural=m3Rural(b.cx,b.cz),lw=g.L/Math.max(1,g.W);
  if(g.A<38)return 'shed';
  if(g.h>=11.5)return zi>=2&&g.A>1500?'ind':'apt';
  if(lw>3.3&&g.W<10&&g.h<6.2&&g.L>17){if(g.A>240&&(rural||fi>=2)&&zi<2)return 'farm';if(zi<2)return 'garage';}
  if(g.A<190&&g.h<9.5)return zi>=3?'service':'house';
  if(g.A>900&&g.h<12){if(zi>=2)return g.A>2600?'ware':'ind';return rural?'farm':'public';}
  if(zi>=2)return 'ind';
  if(rural)return g.A<330&&g.h<9.5?'house':'public';
  return 'apt';
}
/* тип будинку: {k — вид, src — звідки (osm|poi|land|geo), sub — що на першому поверсі, g — форма} */
function m3Class(b){
  if(b.m3&&b.m3v===M3.ver)return b.m3;b.m3v=M3.ver;const g=m3Geo(b);let k=null,src='geo',sub=null,tag=null,pin=null,pd=1e9;
  const x0=Math.floor((b.cx-b.hw-10)/120),x1=Math.floor((b.cx+b.hw+10)/120),z0=Math.floor((b.cz-b.hd-10)/120),z1=Math.floor((b.cz+b.hd+10)/120);
  for(let i=x0;i<=x1;i++)for(let j=z0;j<=z1;j++){const l=M3.pg.get(i*100003+j);if(!l)continue;
    for(const p of l){if(Math.abs(p.x-b.cx)>b.hw+9||Math.abs(p.z-b.cz)>b.hd+9)continue;const ins=pip2D(p.x,p.z,b.pts);
      if(p.k[0]==='b'&&p.k[1]===':'){if(ins)tag=p.raw;continue;}
      let d=ins?0:1e9;if(!ins){if(!M3_STRONG[p.k]&&p.k!=='shop'&&p.k!=='food')continue;const o=saltInBld(p.x-SALT.ox,p.z-SALT.oz);if(o)continue;d=Math.hypot(p.x-b.cx,p.z-b.cz);if(d>Math.max(b.hw,b.hd)+8)continue;}   // позначка поруч, а не всередині: лише якщо вона не в іншому будинку
      const w=d-(M3_STRONG[p.k]?50:0)-(p.src==='osm'?5:0);if(w<pd){pd=w;pin=p;}}}
  if(tag&&M3_BT[tag]){k=M3_BT[tag];if(k==='res')k=g.A<220&&g.h<9.5?'house':'apt';src='osm';}
  if(pin){const pk=pin.k,small=g.A<1300&&g.h<10.5;
    if(M3_STRONG[pk]||(small&&(!k||k==='apt'||k==='house'||k==='office'))){if(!(k&&k!=='apt'&&k!=='house'&&k!=='office'&&!M3_STRONG[pk])){k=pk==='market'&&g.A<420?'shop':pk;if(src!=='osm')src=pin.src==='osm'?'osm':'poi';}}
    else sub=pk;}
  if(!k){const a=m3AreaAt(b.cx,b.cz);if(a){k=m3FromArea(a.c,g);if(k)src='land';}}
  if(!k)k=m3FromGeo(b,g);
  if(k==='church')k='public';
  M3.stat.typed++;return b.m3={k:k,src:src,sub:sub,g:g};
}
/* каркас для будівника стін (saltChunkBuildings): повертає 'house' | 'block' | 'ind' або null — лишити, як вирішив будівник */
function m3BldType(b,A,h,type0){
  if(!m3On())return null;let m;try{m=m3Class(b);}catch(e){saltFeatFail('map3',e);return null;}const base=M3_BASE[m.k];if(!base)return null;
  if(m.src==='geo'&&m.k!=='farm'&&m.k!=='garage'&&m.k!=='public'&&m.k!=='service')return null;                                          // без даних мапи форма уточнює лише ферми, гаражі, громадські й будки
  let r=null;if(base==='ind')r='ind';else if(base==='block'){if(type0==='ind')r='block';}else if(base==='house'){if(type0==='block'&&A<260&&h<10)r='house';else if(type0==='ind'&&A<260)r='house';}
  if(r&&r!==type0){M3.stat.refit++;return r;}return null;
}
/* стіни й дах за типом (коли немає фасадної текстури) */
function m3Skin(b,type,h,A,hsh,full){
  if(!m3On()||!full||!b.m3)return null;const m=b.m3,k=m.k;if(m.src==='geo'&&k!=='farm'&&k!=='garage'&&k!=='service')return null;M3.stat.skin++;
  if(k==='farm')return {w:['brick','concrete_dirty','concrete_painted'][hsh%3],r:'corrugated_roof'};
  if(k==='garage')return {w:hsh&1?'brick':'concrete_dirty',r:hsh&2?'steel_rust':'steel_worn'};
  if(k==='service')return {w:'brick',r:'concrete_dirty'};
  if(k==='ind')return {w:hsh&1?'concrete_dirty':'corrugated_roof'};
  if(type==='block'&&(k==='school'||k==='kinder'||k==='hospital'||k==='clinic'||k==='public'))return {w:hsh&1?'brick':'concrete_painted',r:'concrete_dirty'};
  if(type==='block'&&(k==='market'||k==='shop'||k==='food'))return {w:'concrete_painted',r:'corrugated_roof'};
  M3.stat.skin--;return null;
}
/* фасадна текстура за типом (btexPick): код текстури, null — без текстури, undefined — хай вирішує наявний добір */
function m3Tex(b,h,A,full,type){
  if(!m3On()||type!=='block'||!b.m3||b.m3.src==='geo')return undefined;const k=b.m3.k,q=((Math.round(b.cx*3)*31+Math.round(b.cz*3)*17)>>>0)%4;let t;
  if(k==='school')t=['ks','ky','ks','kb'][q];else if(k==='kinder')t=['ky','ks'][q&1];else if(k==='hospital')t=h>10?['pw','ks'][q&1]:'ks';else if(k==='clinic')t='ks';
  else if(k==='market'||k==='sport')t='gz';else if(k==='office')t=h>12?['gz','nb'][q&1]:'kb';else if(k==='public'||k==='station')t=['og','oo','ks','og'][q];else if(k==='hotel')t=h>12?'nc':'oo';else if(k==='shop'||k==='food')t=h>7?'kb':undefined;
  if(t===undefined)return undefined;M3.stat.tex++;try{BTEX.stat[full?'near':'far']++;}catch(e){}return t;
}
/* ── 4) правила розміщення (локальні координати сцени) ── */
function m3Ok(x,z,r,rule){
  const R=typeof rule==='string'?(M3_RULE[rule]||M3_RULE.def):(rule||M3_RULE.def),c=g2Land(x,z);if(c===6||c===7||c<0||Math.hypot(x,z)<6+r)return false;   // і не на точці старту гравця
  if(g2RoadDist(x,z).d<R.road+r*.5)return false;
  if(!saltFree(x,z,r+R.bld))return false;
  if(typeof poi2PavedW==='function'&&poi2PavedW(x+SALT.ox,z+SALT.oz,r+1,null,null))return false;
  if(R.slope<8&&r>=1.5){const h0=saltH(x,z);for(let a=0;a<6.28;a+=1.5708)if(Math.abs(saltH(x+Math.cos(a)*r,z+Math.sin(a)*r)-h0)>R.slope)return false;}
  if(R.ind){if(c!==4&&c!==0)return false;try{const I=saltBIdx(),wx=x+SALT.ox,wz=z+SALT.oz;for(let i=Math.floor((wx-25)/40);i<=Math.floor((wx+25)/40);i++)for(let j=Math.floor((wz-25)/40);j<=Math.floor((wz+25)/40);j++){const l=I.m.get((i+50000)*131072+(j+50000));
        if(l)for(const b of l)if(b.m3&&(b.m3.k==='house'||b.m3.k==='apt'||b.m3.k==='school'||b.m3.k==='kinder')&&Math.hypot(b.cx-wx,b.cz-wz)<25+Math.max(b.hw,b.hd))return false;}}catch(e){}}
  return true;
}
/* скільки даних мапи припадає на ділянку: зміна числа перебудовує ділянку (saltChunkData) — для того, що доїхало пізніше */
function m3Data(ix,iz){
  if(!m3On()||!M3.dl.size)return 0;const CH=SALT.CH,x0=SALT.ox+ix*CH,z0=SALT.oz+iz*CH;let v=0;
  for(let i=Math.floor(x0/40);i<=Math.floor((x0+CH)/40);i++)for(let j=Math.floor(z0/40);j<=Math.floor((z0+CH)/40);j++)v+=M3.dl.get(i*100003+j)||0;return v*37;
}
function m3Late(x,z){const g=m3Key(x,z,40);M3.dl.set(g,(M3.dl.get(g)||0)+1);}
/* ── 2) точні мітки OSM: елементи Overpass → позначки, типи будинків, огорожі ── */
function m3Ingest(els){
  let n=0;const W=e=>{const la=e.lat!=null?e.lat:e.center&&e.center.lat,lo=e.lon!=null?e.lon:e.center&&e.center.lon;return la==null?null:{x:(lo-oLon)*mPerLon,z:(oLat-la)*M_PER_LAT};};
  for(const e of els||[]){const t=e.tags;if(!t)continue;
    if(t.barrier&&e.geometry&&e.geometry.length>1){const id='f'+e.id;if(M3.fk.has(id))continue;M3.fk.add(id);const pts=e.geometry.map(g=>({x:(g.lon-oLon)*mPerLon,z:(oLat-g.lat)*M_PER_LAT}));M3.fn.push({pts:pts,k:t.barrier==='wall'?'wall':'fence'});M3.stat.fence++;for(const p of pts)m3Late(p.x,p.z);n++;continue;}
    const w=W(e);if(!w)continue;
    if(t.building&&t.building!=='yes'&&M3_BT[t.building]){const b=saltInBld(w.x-SALT.ox,w.z-SALT.oz),old=b&&b.m3?b.m3.k:null;if(m3AddPoi(w.x,w.z,'b:'+t.building,'osm',t.building)){M3.stat.osmB++;n++;if(b){b.m3v=0;let nk=null;try{nk=m3Class(b).k;}catch(_){}if(nk!==old)m3Late(b.cx,b.cz);}}}
    const v=t.amenity||(t.shop?(/supermarket|mall|department_store/.test(t.shop)?t.shop:'shop'):'')||t.leisure||t.man_made||t.power||(t.highway==='bus_stop'?'bus_stop':'')||(t.landuse==='cemetery'?'cemetery':''),k=v?m3PoiKind('',v):null;
    if(k){const b=M3_PT[k]?null:saltInBld(w.x-SALT.ox,w.z-SALT.oz),old=b&&b.m3?b.m3.k:null;if(m3AddPoi(w.x,w.z,k,'osm',v)){M3.stat.osm++;n++;if(M3_PT[k])m3Late(w.x,w.z);else if(b){b.m3v=0;let nk=null;try{nk=m3Class(b).k;}catch(_){}if(nk!==old)m3Late(b.cx,b.cz);}}}}
  return n;
}
async function m3Query(wx,wz){
  const q=M3.q;if(q.busy)return;q.busy=true;q.n++;M3.stat.q++;q.cx=wx;q.cz=wz;const lat=oLat-wz/M_PER_LAT,lon=oLon+wx/mPerLon,ck='m3o_'+lat.toFixed(2)+'_'+lon.toFixed(2);
  try{let c=null;try{c=typeof cacheGet==='function'?await cacheGet(ck):null;}catch(e){}if(c&&c.elements){M3.stat.cache++;m3Ingest(c.elements);q.st=2;return;}
    const A='(around:1200,'+lat.toFixed(5)+','+lon.toFixed(5)+')',body='data='+encodeURIComponent('[out:json][timeout:25];(way["building"]["building"!="yes"]'+A+';nwr["amenity"~"^(school|kindergarten|college|university|hospital|clinic|doctors|pharmacy|police|fire_station|townhall|post_office|bank|marketplace|community_centre|library|theatre|cinema|restaurant|cafe|fast_food|bus_station)$"]'+A+
      ';nwr["shop"]'+A+';nwr["man_made"~"^(tower|water_tower|chimney|silo|storage_tank|mast|communications_tower|water_well)$"]'+A+';nwr["power"~"^(substation|transformer)$"]'+A+';nwr["leisure"~"^(pitch|playground|stadium|sports_centre)$"]'+A+';node["highway"="bus_stop"]'+A+';);out tags center;way["barrier"~"^(wall|fence)$"]'+A+';out tags geom;');
    const ctrls=[];let tid=null;
    try{const tasks=MIRRORS.map(u=>{const c2=new AbortController();ctrls.push(c2);return fetch(u,{method:'POST',body:body,signal:c2.signal}).then(r=>{if(!r.ok)throw new Error('http '+r.status);return r.json();});});
      const j=await Promise.race([anyOf(tasks),new Promise((_,rej)=>{tid=setTimeout(()=>rej(new Error('timeout')),20000);})]);
      if(!j||!j.elements)throw new Error('empty');m3Ingest(j.elements);try{if(typeof cacheSet==='function')cacheSet(ck,{elements:j.elements});}catch(_){}q.st=2;}
    finally{clearTimeout(tid);ctrls.forEach(c2=>{try{c2.abort();}catch(_){}});}
  }catch(e){M3.stat.qErr=String(e&&e.message||e).slice(0,60);q.st=3;}
  finally{q.busy=false;}
}
function m3Step(G,dt){
  const q=M3.q;q.t+=dt;if(SALT_FEAT.map3osm===false||q.busy||q.n>=8||typeof MIRRORS==='undefined')return;const P=G.player.pos,wx=P.x+SALT.ox,wz=P.z+SALT.oz;
  if(q.cx==null?q.t>6:(q.t>20&&Math.hypot(wx-q.cx,wz-q.cz)>1000)){q.t=0;m3Query(wx,wz).catch(()=>{});}
}
/* звіт для перевірки: типи будинків у радіусі R від гравця */
function m3Report(R){
  const P=SALT.G.player.pos,wx=P.x+SALT.ox,wz=P.z+SALT.oz,o={n:0,kind:{},src:{osm:0,poi:0,land:0,geo:0},sub:0,rural:m3Rural(wx,wz)};R=R||400;
  for(const b of buildings){if(Math.hypot(b.cx-wx,b.cz-wz)>R)continue;const m=m3Class(b);o.n++;o.kind[m.k]=(o.kind[m.k]||0)+1;o.src[m.src]++;if(m.sub)o.sub++;}
  o.data={poi:M3.stat.poi,point:M3.stat.point,area:M3.stat.area,place:M3.stat.place,hn:M3.stat.hn,osm:M3.stat.osm,osmB:M3.stat.osmB,fence:M3.stat.fence,q:M3.stat.q,qErr:M3.stat.qErr};o.fit={refit:M3.stat.refit,tex:M3.stat.tex,skin:M3.stat.skin};return o;
}
window.m3Report=m3Report;
x43Mod('map3',null,m3Step);
