/* ===== 1149: наземна техніка з моделей користувача (прапорець SALT_FEAT.tveh) =====
   П'ять машин з архіву tater-models — ще один варіант ворожої техніки в колонах (до наявних, нічого не заміняє): танк → Т-72Б або ЗСУ-23-4 «Шилка»,
   БТР → БМП-2 або БТР-80, вантажівка → Урал-4320. Частка — близько 40 % машин цих класів (TVEH.mix), решта — як було.
   Поводяться за правилами наявної техніки (ML.V): броня й слабкі місця, башта наводиться, Т-72 б'є з гармати, БМП-2 і БТР-80 — чергами, з БМП, БТР і
   Урала спішується десант, колеса й котки крутяться, у тепловізор гріються, підбиті горять (Т-72 і «Шилка» можуть втратити башту).
   «Шилка» — зенітка: б'є по дрону гравця (як наявна зенітна самохідка) і по наших бортах на 1,4 км — зелені траси (обгортка helxShooters).
   Моделі прості в джерелі, тож tools/bake49.py їх доробляє: округлює котки й стволи, ставить котки, зірочки й шини окремими вузлами, збирає гусениці
   з траків, додає фари, люки, антени, димові гранатомети, бруд знизу; фактура фарби — у tmod.js.
   Дані — assets/tat_veh.js, вантажаться у фоні; поки не прийшли — колони йдуть без цих машин. Вимкнути: ?off=tveh. */
const TVEH={mix:.4,SUB:{tank:['t72','t72','shilka'],apc:['bmp2','btr80'],truck:['ural']},wrapped:false,loadT:8,stat:{sub:0,aa:0,by:{}}};
const TVEH_V={t_t72:{n:'ТАНК Т-72',cls:'tank',hp:880,arm:3,gun:'can',rng:240},t_bmp2:{n:'БМП-2',cls:'apc',hp:520,arm:2,gun:'auto',rng:170,dis:3},
  t_btr80:{n:'БТР-80',cls:'apc',hp:440,arm:2,gun:'auto',rng:150,dis:3},t_ural:{n:'УРАЛ',cls:'truck',hp:260,arm:0,dis:4},t_shilka:{n:'ШИЛКА',cls:'tank',hp:420,arm:2,gun:'aa',rng:150}};
function tvehOn(){return x43On('tveh')&&x43On('tmod')&&x43On('mil1');}
function tvehWrap(){
  if(TVEH.wrapped)return;TVEH.wrapped=true;try{Object.assign(ML.V,TVEH_V);}catch(e){}                       // правила техніки (ML оголошено нижче за цей модуль, тому — під час ініціалізації, а не розбору)
  if(typeof protoVeh==='function'){const o=protoVeh;protoVeh=function(kind){
      if(typeof ML!=='undefined'&&ML.sub&&TVEH.SUB[kind]&&tvehOn()&&Math.random()<TVEH.mix)try{const L=tmodReadyV()?TVEH.SUB[kind].filter(q=>TMOD.v[q]):[];
          if(L.length){const id=L[(Math.random()*L.length)|0],r=tmodVeh(mlT(),id);if(r){TVEH.stat.sub++;TVEH.stat.by[id]=(TVEH.stat.by[id]||0)+1;return r;}}else tmodLoad('veh');}catch(e){saltFeatFail('tveh',e);}
      return o.apply(this,arguments);};}
  if(typeof warColumn==='function'){const o=warColumn;warColumn=function(G,ref,n){const n0=WAR.veh.length,r=o.apply(this,arguments);
      try{for(let i=n0;i<WAR.veh.length;i++){const v=WAR.veh[i],id=v.g.userData.tat;if(id&&TMOD.v[id]){v.M=TMOD.v[id].eng;v.tat=id;}}}catch(e){saltFeatFail('tveh',e);}return r;};}
  /* «Шилка» по наших бортах — зенітка на 1,4 км, а не кулемет на 650 м */
  if(typeof helxShooters==='function'){const o=helxShooters;helxShooters=function(G,h){let S=o.apply(this,arguments);
      try{if(tvehOn()&&h.side==='own'){let add=false;const hp=h.pos;for(const v of WAR.veh){if(v.mk!=='t_shilka'||v.e.dead||v.crash)continue;const gp=v.g.position,d=Math.hypot(gp.x-hp.x,gp.y+2.2-hp.y,gp.z-hp.z);if(d>1400)continue;
            const q=S.find(s=>s.ref===v);if(q)q.k='aa';else{S.push({k:'aa',ref:v,x:gp.x,y:gp.y+2.2,z:gp.z,d:d});add=true;}TVEH.stat.aa++;}if(add){S.sort((a,b)=>a.d-b.d);S=S.slice(0,5);}}}catch(e){}return S;};}
}
function tvehInit(G){tvehWrap();}
function tvehStep(G,dt){if(TVEH.loadT>0&&(TVEH.loadT-=dt)<=0&&tvehOn()&&!(typeof SALT_RULES!=='undefined'&&SALT_RULES.enemies===0))tmodLoad('veh');}
x43Mod('tveh',tvehInit,tvehStep);
