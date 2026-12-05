/* ===== 1143: тепловізор — світиться лише те, що випромінює тепло (прапорець SALT_FEAT.heat2) =====
   Було: у «гаряче» потрапляло все, що можна знищити як окремий предмет (хатини, кулеметні гнізда, вагони, міни), машини й тіла світились і після знищення.
   Тепер гаряче — тільки:
   · люди: бійці обох сторін, цивільні, плавці, екіпажі катерів — поки живі;
   · тварини: собаки, кури — поки живі;
   · техніка з двигуном: машини в русі, військова техніка, наша техніка, пускові, катери, локомотив поїзда, наземні роботи, робопси й дрони,
     літаки, гелікоптери, шахеди, ракети — поки цілі; припаркована цивільна автівка й вагони — холодні;
   · пристрої: генератори, трансформаторні будки, сенсори-спостерігачі, вузли-ретранслятори — поки працюють.
   Знищене гасне одразу: тіло, підбита машина, збитий борт, зрізаний вузол, розбитий генератор.
   Як зроблено: наявна маска тепла (окремий прохід, шар 5) лишилась; змінився лише список, хто на шарі 5 (обгортка warHeatMark).
   Генератори й будки злиті в сітку ділянки — для них на шар 5 ставиться «тінь»: сітка на тих самих вершинах (спільний буфер, діапазон предмета),
   яку видно тільки в тепловому проході. Інші модулі додають свої гарячі об'єкти через heat2Src(fn). Вимкнути: ?off=heat2 — список стає, як був. */
const HEAT2={on:new Set(),prox:new Map(),src:[],mat:null,stat:{hot:0,off:0,prox:0,proxDrop:0,marks:0}};
const HEAT2_HOT=/^(tank|apc|arty|moto|pickup|humvee|mrap|ebr|truck|fuel|pu|ew|nrk|armor|sensor|ml2_cv|ml2_jet|ml2_rec|ml2_civ|ml2_mav)$/;
const HEAT2_DEV={generator:1,x_transformer:1};
function heat2Src(fn){HEAT2.src.push(fn);}
function heat2Obj3(e){let o=e._o3;if(o===undefined){o=null;for(const k in e){const v=e[k];if(v&&v.isObject3D){o=v;break;}}e._o3=o;}return o;}
function heat2Mark(G){
  const hot=new Set(),add=o=>{if(o&&o.traverse&&o.visible!==false)hot.add(o);};
  for(const b of LIFE.bots)if(b.alive&&b.m)add(b.m.g);
  for(const e of G.enemies.list)if(e.alive)add(heat2Obj3(e));
  for(const c of LIFE.cars)if(!c.wreck)add(c.g);
  for(const m of WAR.msl)if(!m.dead)add(m.g);
  for(const b of WATER.boats)if(!b.dead){add(b.g);if(b.crew)for(const md of b.crew)add(md.g);}
  for(const s of WATER.swim)if(s.alive)add(s.m&&s.m.g);
  for(const d of WATER.dogs)if(d.alive)add(d.D&&d.D.g);
  for(const e of DEST.list)if(e.obj&&!e.dead&&HEAT2_HOT.test(e.name||''))add(e.obj);
  try{if(typeof ML2!=='undefined')for(const tr of ML2.trains)if(!tr.dead&&tr.cars&&tr.cars[0]&&!tr.cars[0].e.dead)add(tr.cars[0].g);}catch(e){}
  try{if(typeof SH!=='undefined')for(const s of SH.list)if(!s.dead&&s.mode!=='fall')add(s.g);}catch(e){}
  try{if(typeof CHK!=='undefined')for(const c of CHK.all)if(c&&c.alive!==false&&!c.dead)add(c.g);}catch(e){}
  try{const gm=window.__SALT_GAME;if(gm&&gm.relays)for(const Y of gm.relays)if(!Y.cut&&Y.o)add(heat2Obj3(Y.o));}catch(e){}
  try{if(typeof x42Helis==='function')for(const h of x42Helis())if(h.st!=='down')add(h.M.g);}catch(e){}
  for(const f of HEAT2.src)try{f(add,G);}catch(e){}
  for(const o of HEAT2.on)if(!hot.has(o)){o.traverse(q=>q.layers.disable(5));HEAT2.stat.off++;}
  for(const o of hot)o.traverse(q=>q.layers.enable(5));
  HEAT2.on=hot;HEAT2.stat.hot=hot.size;HEAT2.stat.marks++;
  heat2Prox(G);
}
/* пристрої, злиті в сітку ділянки: «тінь» на шарі 5 за діапазоном вершин предмета */
function heat2Prox(G){
  const T=G.THREE,M=HEAT2.mat||(HEAT2.mat=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
  for(const [e,L] of HEAT2.prox){const m0=e.ranges&&e.ranges[0]&&e.ranges[0].mesh;if(e.dead||!m0||!m0.parent||DEST.list.indexOf(e)<0){for(const p of L){if(p.parent)p.parent.remove(p);try{p.geometry.deleteAttribute('position');p.geometry.dispose();}catch(_){}}HEAT2.prox.delete(e);HEAT2.stat.proxDrop++;}}
  if(HEAT2.prox.size>60)return;
  for(const e of DEST.list){if(e.obj||e.dead||!HEAT2_DEV[e.name]||HEAT2.prox.has(e)||!e.ranges||!e.ranges.length)continue;const L=[];
    for(const r of e.ranges){if(!r.mesh||!r.mesh.parent||!r.c)continue;const g=new T.BufferGeometry();g.setAttribute('position',r.mesh.geometry.attributes.position);g.setDrawRange(r.s,r.c);
      const p=new T.Mesh(g,M);p.frustumCulled=false;p.layers.set(5);p.castShadow=false;p.userData.noMerge=true;p.matrixAutoUpdate=false;p.matrix.copy(r.mesh.matrix);r.mesh.parent.add(p);L.push(p);}
    if(L.length){HEAT2.prox.set(e,L);HEAT2.stat.prox++;}}
}
if(typeof warHeatMark==='function'){const o=warHeatMark;warHeatMark=function(G){
  if(typeof SALT_FEAT!=='undefined'&&SALT_FEAT.heat2===false){if(HEAT2.on.size){for(const q of HEAT2.on)q.traverse(c=>c.layers.disable(5));HEAT2.on=new Set();}return o.apply(this,arguments);}
  try{heat2Mark(G);}catch(e){saltFeatFail('heat2',e);return o.apply(this,arguments);}};}
