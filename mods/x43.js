/* ===== 1143: координатор збірки (прапорці SALT_FEAT.curb3, heat2, helx, hele, jet2, apark, voice3, map3) =====
   Модулі нижче: нічого зайвого на полотні дороги (curb3) · тепловізор лише для теплого (heat2) · гелікоптери: уся зброя гравця, вогонь ворога,
   теплові пастки, ракети повітря-земля (helx) · ворожий ударний гелікоптер (hele) · літаки: наш винищувач, ворожий штурмовий захід, повітряний бій (jet2) ·
   літаки на аеродромах (apark) · голоси: більше реплік і черга без місива (voice3) · читання мапи: типи будинків, споруди за позначками,
   інфраструктура, правила розміщення (map3).
   Усе лише додає: обгортки поверх наявних функцій (з вимкненим прапорцем пропускають виклик далі), будівники ділянок — через g2Add.
   Збій модуля → saltFeatFail(назва). Крок x43Step стоїть у saltLifeStep одразу після x42Step. */
const X43={init:false,t:0,mods:[],stat:{ms:0,pk:0}};
function x43On(k){return typeof SALT_FEAT==='undefined'||SALT_FEAT[k]!==false;}
function x43Run(k,f){if(!x43On(k))return;try{f();}catch(e){saltFeatFail(k,e);}}
/* модуль реєструє себе: x43Mod('назва', init(G), step(G,dt)) */
function x43Mod(k,init,step){X43.mods.push({k:k,init:init,step:step});}
function x43Init(G){if(X43.init)return;X43.init=true;for(const m of X43.mods)if(m.init)x43Run(m.k,()=>m.init(G));}
function x43Step(G,dt){
  if(!X43.init)x43Init(G);if(!(dt>0))return;dt=Math.min(dt,.1);X43.t+=dt;if(G.game&&G.game.state&&G.game.state!=='playing')return;const t0=performance.now();
  for(const m of X43.mods)if(m.step)x43Run(m.k,()=>m.step(G,dt));
  const ms=performance.now()-t0;X43.stat.ms=X43.stat.ms*.95+ms*.05;if(ms>X43.stat.pk)X43.stat.pk=ms;
}
