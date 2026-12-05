/* ===== 1143: голоси — більше реплік обох сторін і «диспетчер ефіру» (прапорець SALT_FEAT.voice3) =====
   Було: чотири незалежні шляхи до синтезу мови (репліки ворога vxBark, рація командира vxCmd, читання рядків рації saltSpeak, старе speak) —
   важливі репліки обривали попередню на півслові, а запасний «бубнявий» голос грав поверх синтезу. Звідси місиво.
   Стало: усі чотири шляхи йдуть через одного диспетчера (обгортки; з вимкненим прапорцем виклик іде, як раніше):
   • один голос в ефірі; наступна репліка — після паузи (0,5–1,4 с залежно від ваги);
   • вага: 5 командир («Гніздо») — його ніхто не обриває; 4 попередження (пуск, шахеди, авіація) — обриває лише балачки; 3 важливе (контакт, поранений,
     втрата, борт, «Привид»); 2 звичайне; 1 балачки на позиції;
   • важлива репліка чекає в черзі до 2,5 с (не більше трьох у черзі, одна на сторону), застаріла — відкидається; звичайна, якщо ефір зайнятий, — пропадає;
   • «бюджет ефіру»: не більше 5 звичайних / 7 важливих реплік за 20 с; той самий текст не повторюється 25 с; далекі перехоплення — не частіше ніж раз на 9 с;
   • паузи між репліками однієї сторони (ворог 4,5 с / важливе 2,2 с; свої 5 с / 2,2 с; рація 3 с).
   Нове в змісті: +110 російських реплік ворога — до наявних подій і 10 нових (перезарядка, наш гелікоптер, удар із повітря, пуск ПЗРК, їхній борт
   і штурмовик, наш винищувач, втрата борта/літака/техніки); українські репліки свого відділення (контакт із напрямком, ураження цілі, перезарядка,
   поранення, втрата, «чисто», турбота про командира, повітряні загрози, наша авіація, техніка ворога, підтвердження команд, балачки) з позивними;
   варіанти фраз екіпажів («Борт», «Привид»). Свої — підпис бурштиновою рискою, ворог — іржавою. Вимкнути: ?off=voice3. */
const V3={on:false,cur:null,q:[],freeT:0,ctx:null,spoke:false,id:0,hist:[],said:[],catT:{},ownT:{},uT:-99,farT:-99,ev:[],sT:0,aT:0,csN:0,o:{n:null,fightT:-99,had:false,idleT:60,veh:null},
  stat:{said:0,queued:0,cut:0,dropBusy:0,dropStale:0,dropRep:0,dropBudget:0,maxQ:0,foe:0,own:0,radio:0,cmd:0,misc:0,ownBark:0,alt:0,ev:0},
  CS:['Калина','Явір','Граб','Клен','Ясен','Осика','Берест','Тополя'],
  DIR:['прямо','попереду праворуч','праворуч','позаду праворуч','позаду','позаду ліворуч','ліворуч','попереду ліворуч'],
  UCD:{contact:12,contact0:12,kill:8,reload:16,clear:40,care:30,idle:80,airSh:40,airHeli:45,airJet:45,airOwn:50,airWin:15,airLoss:20,armor:60,manpadOwn:8,land:30},
  /* додаткові російські репліки ворога: до наявних подій і нові події */
  E:{contact:['Противник на двенадцать!','Вижу одного, работаю!','Движение! Там, у стены!','Цель на прямой, огонь!','Он здесь! Все сюда!'],
   flank:['Иду в обход, держи его!','Левый фланг — пошли!','Отрежь ему отход!','Зайду с тыла, не высовывайся!'],
   suppress:['Держу его, давай!','Лента пошла! Двигай!','Бью по окну, пошёл!','Короткими — и вперёд!'],
   pinned:['Прижал, не дёрнуться!','Голову не высунуть!','По мне пристрелялся!','Лежу, прикройте огнём!'],
   reloc:['Смена позиции!','Перекат вправо!','Ухожу за угол!','Меняюсь, держи сектор!'],
   flee:['Ложись! Ложись!','Разбегайся!','В укрытие, живо!'],
   hurt:['Ранен! Я ранен!','В плечо попал, тварь!','Жгут! Дайте жгут!','Задело, держусь!'],
   down:['Потеряли бойца!','Минус наш!','Его нет, всё! Не лезь туда!','Вот же тварь, наших кладёт!'],
   retreat:['Откат! Откат!','Назад, к домам!','Уходим дворами!','Сворачиваемся, быстро!'],
   lost:['Не вижу его!','Пропал. Смотрим по сторонам!','Куда он ушёл? Доклад!','Тихо стало. Ищем.'],
   search:['Проверяю подвал!','Смотри за забором!','Заходим по одному!','Чисто тут. Дальше!','Следы свежие, он близко!'],
   grenade:['Гранату — и заходим!','Дай ему эфку!','Закинь за стену!'],
   taunt:['Ну где ты, герой?','Патроны кончились, да?','Вылезай, поговорим!','Один остался? Иди сюда!'],
   air:['Воздух! Дрон!','Эфпивишка, сука, прячься!','Слышу жужжалку! По щелям!','Стреляй по нему! Сбивай!'],
   reinf:['Резерв подходит!','Наши на подходе, пять минут!','Встречай группу, идут с тыла!'],
   kill:['Попал! Лежит!','Есть! Готов!','Цель поражена.','Снял его!'],
   order:['Группа, внимание! Работаем!','Двое слева, двое справа!','Не кучковаться!','Перебежками, пошли!','Сектор держим, не спим!'],
   idle:['Сколько до смены?','Сигареты кончились.','Давно тихо. Не нравится мне это.','Мать звонила, а связи нет...','Чай остался у кого?','Спать охота, сил нет.','Вчера соседей накрыло, слышал?'],
   surr:['Сдаюсь! Не стреляй!','Руки поднял! Не стреляй!'],
   reload:['Пустой! Перезаряжаюсь!','Магазин меняю, прикрой!','Заряжаюсь!','Меняю рожок, держи его!'],
   heli:['Вертушка! Вертушка хохлов!','Воздух! Вертолёт!','Вертушка заходит, в укрытие!','По вертушке — огонь из всего!'],
   helihit:['Вертушка работает по нам!','Ракеты! Ложись!','С воздуха кроет, сука!','Под ракеты попали, рассыпаться!'],
   manpad:['Пуск! Ракета пошла!','Игла ушла! Смотри!','ПЗРК — пуск!'],
   ownheli:['Наша вертушка заходит! Обозначь передний край!','Крокодил работает! Головы не поднимать!','Вертушка наша, не стрелять!'],
   ownjet:['Сушка заходит! Пригнись!','Авиация работает! Всем лежать!','Грач на боевом!'],
   jet:['Самолёт противника! Воздух!','Истребитель хохлов над нами!','Авиация! В укрытие!'],
   lostheli:['Вертушку сбили, суки!','Борт упал! Борт упал!','Минус вертушка, блядь...'],
   lostjet:['Самолёт на стоянке горит!','Борт сожгли прямо на земле!','Стоянку накрыли, суки!'],
   armorlost:['Коробочку сожгли!','Броня горит! Экипаж, на выход!','Минус техника, блядь!']},
  /* українські репліки свого відділення */
  U:{contact:['Контакт {d}!','Бачу ворога {d}!','Противник {d}, працюю!','Рух {d}! Ворог!','Ціль {d}, вогонь!'],
   contact0:['Контакт! Бачу ворога!','Є противник, працюю!','Ворог у секторі!','Бачу ціль, вогонь!'],
   kill:['Мінус один!','Ціль уражено!','Готовий!','Лежить!','Є! Один мінус!','Зняв його!'],
   reload:['Перезаряджаюсь!','Порожній! Міняю магазин!','Магазин! Прикрий!','Заряджаю, секунду!'],
   hurt:['Я трьохсотий!','Зачепило! Тримаюсь!','Поранений! Потрібен турнікет!','В мене влучили!'],
   down:['У нас двохсотий!','Втратили побратима!','Мінус наш… Тримаємось!','Побратим упав!'],
   clear:['Чисто.','Сектор чистий.','Тут усе. Чисто.','Відпрацювали. Рухаємось далі?'],
   care:['Командире, ти як?','«Сокіл» поранений — прикриваю!','Відходь за укриття, тримаю!','Тримайся, командире!'],
   idle:['Тихо поки що.','Тримаємось, командире.','Щось надто тихо…','Вода є в когось?','Дивлюсь сектор, усе спокійно.','Кави б зараз.','Як закінчимо — з мене борщ.'],
   airSh:['Шахед! В укриття!','Повітря! Мопед іде!','Чую мопед — лягай!'],
   airHeli:['Ворожа вертушка! В укриття!','Гелікоптер ворога — під дерева!','Вертушка заходить, лягай!'],
   airJet:['Літак ворога! Лягай!','Авіація! Всі в укриття!','Штурмовик заходить — на землю!'],
   airOwn:['Наші з повітря працюють — красиво!','Гарно лягло! Так їм!','Авіація відпрацювала, дякуємо!'],
   airWin:['Збили! Красунчики!','Мінус повітряна ціль!','Впав, гад! Гарна робота!'],
   airLoss:['Наших збили… Тримаємось.','Втратили борт. Працюємо далі.'],
   armor:['Броня! Техніка ворога!','Бачу коробочку — потрібен РПГ!','Ворожа техніка, обережно!'],
   manpadOwn:['Пуск! Ракета пішла!','ПЗРК — пуск!','Пішла, рідна!'],
   land:['Десант на землі! Працюємо!','Висадились, займаємо периметр!'],
   ackHold:['Прийняв, тримаю позицію.','Плюс. Займаю оборону.','Тримаємо!'],
   ackFollow:['Прийняв, іду за тобою.','Плюс, рухаюсь!','За тобою, командире.'],
   ackSupp:['Прийняв — тиснемо вогнем!','Плюс! Працюю по точці!','Крию, давай!'],
   ackCover:['Прийняв, в укриття!','Плюс, займаю укриття.','Сідаю поруч.'],
   ackFocus:['Ціль бачу — працюю!','Прийняв ціль!','Плюс, вогонь по позначеній!']},
  /* варіанти фраз екіпажів: рядок рації → інші формулювання того самого */
  ALT:{'Борт: ціль у захваті прийняв — працюю.':['Борт: ціль бачу, заходжу.','Борт: захват прийняв — пуск за готовністю.'],
   'У наш борт влучили!':['Борт: по мені влучання!','Борт: маю пошкодження, тримаюсь.'],
   'Пуск ПЗРК по нашому борту!':['Борт: пуск по мені — відстрілюю пастки!','Увага, пуск ПЗРК по нашому борту!'],
   'Борт підбитий — виходжу з бою.':['Борт: машина побита, виходжу.','Борт: тягну додому, далі без мене.'],
   'Майданчик під вогнем — борт відходить!':['Борт: майданчик гарячий — іду на друге коло!'],
   'Є влучання у ворожий гелікоптер!':['Влучив! Ворожий борт димить!','Є попадання у ворожу вертушку!'],
   'Ворожий гелікоптер збито!':['Мінус ворожий борт!','Гелікоптер ворога впав!'],
   'Ворожий гелікоптер відходить.':['Ворожий борт пішов геть.','Вертушка ворога відвалила.'],
   'У небі ворожий винищувач!':['Увага, ворожий літак у районі!','Небо не чисте: ворожий винищувач!'],
   '«Привид» у повітрі — прикриває район.':['«Привид» на звʼязку — небо за мною.','«Привид» зайшов у район, прикриваю.'],
   '«Привид» піднявся назустріч.':['«Привид» іде назустріч — тримайтесь.','«Привид»: бачу його, заходжу в хвіст.'],
   '«Привид»: ціль прийняв, заходжу. Тримай захват!':['«Привид»: бачу підсвітку, заходжу. Не відпускай!','«Привид»: ціль прийняв — тримай захват до пуску!'],
   '«Привид»: пуск по цілі!':['«Привид»: пуск!','«Привид»: ракета пішла!'],
   '«Привид»: відпрацював по цілі.':['«Привид»: ціль уражено.','«Привид»: відпрацював — дивіться результат.'],
   '«Привид»: відстрілявся, йду на базу.':['«Привид»: порожній, повертаюсь.','«Привид»: боєкомплект нуль — додому.'],
   '«Привид»: ціль втрачено, відбій.':['«Привид»: захват зірвано, відбій.'],
   'Нашого «Привида» збито…':['«Привида» втрачено…','Наш винищувач збито…'],
   'Ворожий літак на стоянці знищено!':['Мінус літак на стоянці!','Ворожий борт згорів на землі!']},
  /* рядок рації → хто й чим відгукнеться: [вираз, [[сторона, подія, затримка с]…]] */
  TR:[[/^Увага! Ворожий гелікоптер/,[['foe','ownheli',2.5],['own','airHeli',5.5]]],[/^Ворожий гелікоптер заходить/,[['own','airHeli',1]]],
   [/^Ворожий гелікоптер збито/,[['foe','lostheli',1.5],['own','airWin',4]]],[/^Штурмовик заходить/,[['foe','ownjet',1.2],['own','airJet',3.5]]],
   [/^У небі ворожий винищувач/,[['own','airJet',2.5]]],[/^«Привид» (у повітрі|іде|піднявся)/,[['foe','jet',3]]],
   [/^Пуск ПЗРК по нашому борту/,[['foe','manpad',.3]]],[/^Наші пустили ПЗРК/,[['own','manpadOwn',.3]]],
   [/^Борт: ціль у захваті прийняв/,[['foe','helihit',4.5]]],[/^«Привид»: (пуск по цілі|відпрацював)/,[['own','airOwn',3.5]]],
   [/^Ворожий літак на стоянці знищено/,[['foe','lostjet',1.5]]],[/^(Нашого «Привида» збито|Наш гелікоптер підбито)/,[['own','airLoss',2.5]]]],
  ACK:[[/^Відділення: тримати позицію/,'ackHold'],[/^Відділення: за мною/,'ackFollow'],[/^Відділення: придушуємо/,'ackSupp'],[/^Відділення: в укриття/,'ackCover'],[/^Відділення: вогонь по позначеній/,'ackFocus']]};
function v3On(){return V3.on&&typeof SALT_FEAT!=='undefined'&&SALT_FEAT.voice3!==false;}
function v3Now(){return performance.now()/1000;}
function v3Est(txt,rate){return .4+String(txt).length*.07/(rate||1.08);}
function v3Speaking(){try{return !!(window.speechSynthesis&&(speechSynthesis.speaking||speechSynthesis.pending));}catch(e){return false;}}
function v3Gap(pri){return pri>=4?.5:pri>=3?.7:pri>=2?1:1.4;}
/* ефір вільний: час останньої репліки минув і синтез мовчить (якщо синтез «завис» довше ніж на 6 с — не чекаємо) */
function v3Free(now){if(now<V3.freeT)return false;return !v3Speaking()||now>V3.freeT+6;}
function v3Rep(txt,now){const L=V3.said;for(let i=L.length-1;i>=0;i--){if(now-L[i][1]>25){L.splice(0,i+1);break;}if(L[i][0]===txt)return true;}return false;}
function v3Ready(s,now){return v3Free(now)&&(s.pri>=5||now-(V3.catT[s.cat]==null?-99:V3.catT[s.cat])>=(s.min||0));}
/* запит на репліку: s={pri,cat,min,ttl,txt,mum}; fn — те, що справді каже (стара функція). true — сказано або стало в чергу */
function v3Do(s,fn){
  const now=v3Now(),S=V3.stat;if(V3.ctx){S.dropBusy++;return false;}s.fn=fn;s.dl=now+(s.ttl||0);   // поки одна репліка стартує, вкладених не беремо
  if(s.pri<5){if(s.txt&&v3Rep(s.txt,now)){S.dropRep++;return false;}
    if(s.pri<4){let n=0;for(const h of V3.hist)if(now-h<20)n++;if(n>=(s.pri>=3?7:5)){S.dropBudget++;return false;}}}
  if(v3Ready(s,now))return v3Run(s,now);
  const c=V3.cur;if(c&&!v3Free(now)&&(s.pri>=5&&c.pri<5||s.pri>=4&&c.pri<=2)){S.cut++;return v3Run(s,now);}
  if(!(s.ttl>0)){S.dropBusy++;return false;}
  const Q=V3.q,i=Q.findIndex(o=>o.cat===s.cat&&o.pri<5&&s.pri<5);if(i>=0){if(Q[i].pri>s.pri){S.dropBusy++;return false;}Q.splice(i,1);S.dropStale++;}
  if(Q.length>=3){let w=0;for(let k=1;k<Q.length;k++)if(Q[k].pri<Q[w].pri)w=k;if(Q[w].pri>=s.pri){S.dropBusy++;return false;}Q.splice(w,1);S.dropStale++;}
  Q.push(s);S.queued++;if(Q.length>S.maxQ)S.maxQ=Q.length;return true;
}
function v3Run(s,now){
  const prev=V3.cur,pf=V3.freeT,S=V3.stat;V3.ctx=s;V3.spoke=false;V3.cur={pri:s.pri,cat:s.cat,t0:now,endT:now,tts:false,id:++V3.id};let r=false;
  try{r=s.fn();}catch(e){try{console.warn('voice3',e);}catch(_){}}finally{V3.ctx=null;}
  if(!V3.spoke){V3.cur=prev;V3.freeT=pf;return false;}                                                   // нічого не прозвучало — ефір не займали
  V3.hist.push(now);if(V3.hist.length>24)V3.hist.shift();V3.catT[s.cat]=now;if(s.txt){V3.said.push([s.txt,now]);if(V3.said.length>16)V3.said.shift();}
  S.said++;S[s.cat]=(S[s.cat]||0)+1;return true;
}
/* репліка пішла: ok — синтез узяв, mum — тривалість запасного «бубніння» (0 — нічого не чути) */
function v3Mark(txt,ok,rate,mum){
  const c=V3.cur;if(!V3.ctx||!c)return;if(!ok&&!(mum>0))return;V3.spoke=true;const now=v3Now();
  c.tts=!!ok;c.endT=now+(ok?v3Est(txt,rate):mum);c.max=(c.endT-now)*2+6;V3.freeT=c.endT+v3Gap(c.pri);if(V3.ctx.txt==null)V3.ctx.txt=String(txt);
}
/* позивний бійця відділення */
function v3Call(b){return b.v3cs||(b.v3cs=V3.CS[V3.csN++%V3.CS.length]+(V3.csN>V3.CS.length?'-'+(1+((V3.csN-1)/V3.CS.length|0)):''));}
/* репліка свого бійця (українською): поруч — підпис і голос із місця, далі — рядок рації */
function v3Own(b,key,o){
  if(!v3On()||typeof vxOn!=='function'||!vxOn()||!b||!b.pos)return false;o=o||{};const L=V3.U[key];if(!L)return false;
  const G=SALT.G,P=G.player.pos,d=Math.hypot(b.pos.x-P.x,b.pos.y-P.y,b.pos.z-P.z);if(d>(o.far||220))return false;
  const t=X43.t,K=V3.ownT,kk=key.replace(/0$/,'');if(!o.force){if(t-V3.uT<5)return false;if(t-(K[kk]==null?-99:K[kk])<(V3.UCD[key]||14))return false;}else if(t-(K[kk]==null?-99:K[kk])<4)return false;
  const near=d<40,imp=!!o.force;
  return v3Do({pri:o.pri||(imp?3:2),cat:'own',min:imp?2.2:5,ttl:o.ttl||(imp?2.5:0),mum:1,key:key},()=>{
    if(b.alive===false)return false;let i=(Math.random()*L.length)|0;if(L._l===i)i=(i+1)%L.length;L._l=i;let txt=L[i];if(o.fill!=null)txt=txt.replace('{d}',o.fill);
    V3.uT=X43.t;K[kk]=X43.t;const cs=v3Call(b);vxDom();
    if(near){VX.sub.textContent=cs+': '+txt;VX.sub.className='on own';VX.subT=2.4+txt.length*.045;}
    else{try{(W2.rd0||G.hud.radio.bind(G.hud))('«'+cs+'»: '+txt,2.8);}catch(e){}try{psPlay('squelch',null,.4,1.1);}catch(e){}}
    const vp=b.vp||(b.vp=.85+Math.random()*.4),loud=/contact|hurt|down|air|care|armor|manpad/.test(key);
    const ok=vxSay(txt,{lang:'uk',fem:false,vol:near?Math.max(.6,1-d/110):.8,rate:(loud?1.2:1.08)*(.96+Math.random()*.1),pitch:vp*(loud?1.1:1)});
    if(!ok)try{const bf=psMumble(Math.min(2.2,.5+txt.length*.05),false,(Math.random()*4)|0);psPlay(null,near?{x:b.pos.x,y:b.pos.y+1.5,z:b.pos.z,ref:14}:null,(near?1.8:.8)*vxVol(),(loud?1.12:1)*vp,bf);}catch(e){}
    V3.stat.ownBark++;return true;});
}
/* найближчий свій боєць до гравця / найближчий ворог до камери */
function v3Ally(G,far){const P=G.player.pos;let best=null,bd=far||220;for(const b of LIFE.bots)if(b.alive&&b.side==='zsu'&&!b.inCar&&!b.wounded){const d=Math.hypot(b.pos.x-P.x,b.pos.z-P.z);if(d<bd){bd=d;best=b;}}return best;}
function v3Foe(G,far){const P=G.camera.position;let best=null,bd=far||260;for(const b of LIFE.bots)if(b.alive&&b.side==='enemy'&&!b.surr){const d=Math.hypot(b.pos.x-P.x,b.pos.z-P.z);if(d<bd){bd=d;best=b;}}return best;}
function v3Ev(side,key,delay,o){V3.ev.push({t:X43.t+(delay||0),side:side,key:key,o:o});if(V3.ev.length>8)V3.ev.shift();}
/* напрямок на ціль відносно погляду гравця (вісім секторів) */
function v3Dir(G,tx,tz){
  const c=G.camera,v=V3._v||(V3._v=new G.THREE.Vector3());c.getWorldDirection(v);const P=c.position,dx=tx-P.x,dz=tz-P.z,a=Math.atan2(v.x*dz-v.z*dx,v.x*dx+v.z*dz);
  return V3.DIR[((Math.round(a/(Math.PI/4))%8)+8)%8];
}
/* стан свого відділення → репліки */
function v3Squad(G,t){
  const P=G.player,pp=P.pos,O=V3.o,fly=!!(SALT.fly&&SALT.fly.on);let alive=0,anyT=false;const Z=[];
  for(const b of LIFE.bots)if(b.side==='zsu'&&b.alive){alive++;if(!b.inCar)Z.push(b);}
  if(O.n!=null){if(alive<O.n){const b=v3Ally(G);if(b)v3Own(b,'down',{force:true});}else if(alive>=O.n+2&&typeof HELM!=='undefined'&&HELM.list.some(h=>h.land&&h.land.st==='ground')){const b=v3Ally(G);if(b)v3Own(b,'land');}}O.n=alive;
  for(const b of Z){const q=b.v3||(b.v3={tg:null,wd:!!b.wounded,rl:false}),tg=(b.tgt&&b.tgt.alive)?b.tgt:(b.tq&&b.tq.alive?b.tq:null),rl=b.reload>1.5;if(tg)anyT=true;
    if(b.wounded&&!q.wd)v3Own(b,'hurt',{force:true});
    else if(q.tg&&q.tg.alive===false&&!tg)v3Own(b,'kill');
    else if(tg&&!q.tg){if(fly)v3Own(b,'contact0');else v3Own(b,'contact',{fill:v3Dir(G,tg.pos.x,tg.pos.z)});}
    else if(rl&&!q.rl&&tg)v3Own(b,'reload');
    q.wd=!!b.wounded;q.tg=tg;q.rl=rl;}
  if(!Z.length)return;
  if(anyT){O.fightT=t;O.had=true;}else if(O.had&&t-O.fightT>8){O.had=false;const b=v3Ally(G,60);if(b)v3Own(b,'clear');O.idleT=t+50+Math.random()*40;}
  /* командира зачепило */
  try{if(P.alive!==false&&VX.hitT!=null&&LIFE.t-VX.hitT<1.2&&P.health<(P.maxHealth||100)*.45){const b=v3Ally(G,45);if(b)v3Own(b,'care',{pri:3});}}catch(e){}
  /* балачки на позиції: тихо, бій давно скінчився, боєць поруч */
  if(!anyT&&!fly&&t>O.idleT&&t-O.fightT>45){O.idleT=t+70+Math.random()*60;const b=v3Ally(G,22);if(b)v3Own(b,'idle',{pri:1});}
}
/* загрози з повітря, техніка, перезарядка ворога */
function v3World(G,t){
  const P=G.player.pos,O=V3.o;
  try{if(typeof SH!=='undefined')for(const s of SH.list)if(!s.dead&&s.mode==='dive'&&Math.hypot(s.pos.x-P.x,s.pos.z-P.z)<450){const b=v3Ally(G);if(b)v3Own(b,'airSh');break;}}catch(e){}
  try{if(typeof WAR!=='undefined'){let dead=0,near=false;for(const v of WAR.veh){if(v.e.dead)dead++;else if(!v.gone&&v.g&&Math.hypot(v.g.position.x-P.x,v.g.position.z-P.z)<170)near=true;}
      if(O.veh!=null&&dead>O.veh){const f=v3Foe(G);if(f)vxBark(f,'armorlost',true);}O.veh=dead;if(near){const b=v3Ally(G,80);if(b)v3Own(b,'armor');}}}catch(e){}
  try{if(typeof HELM!=='undefined')for(const h of HELM.list)if(!h.dead&&!h.gone&&h.st!=='down'&&h.st!=='ground'){const f=v3Foe(G,200);if(f&&Math.hypot(h.pos.x-f.pos.x,h.pos.z-f.pos.z)<450&&t-(O.heliT||-99)>50){O.heliT=t;vxBark(f,'heli');}break;}}catch(e){}
  const C=G.camera.position;for(const b of LIFE.bots){if(!b.alive||b.side!=='enemy')continue;const q=b.v3e||(b.v3e={rl:false}),rl=b.reload>1.5;if(rl&&!q.rl&&Math.hypot(b.pos.x-C.x,b.pos.z-C.z)<45)vxBark(b,'reload');q.rl=rl;}
}
function v3Step(G,dt){
  if(!V3.on||typeof LIFE==='undefined'||typeof VX==='undefined')return;const now=v3Now(),S=V3.stat,c=V3.cur;
  /* синтез замовк раніше, ніж чекали, — звільняємо ефір раніше; говорить довше — чекаємо */
  if(c&&c.tts){const sp=v3Speaking();if(sp){if(now>=c.endT-.05&&now<c.t0+c.max){c.endT=now+.1;V3.freeT=Math.max(V3.freeT,c.endT+v3Gap(c.pri));}}   // говорить довше, ніж чекали, — пауза рахується від справжнього кінця
    else if(now>c.t0+.5&&now<c.endT){c.endT=now;V3.freeT=Math.min(V3.freeT,now+v3Gap(c.pri));}}
  /* черга: спершу вагоміше; за рівної ваги — не та сторона, що говорила щойно */
  const Q=V3.q;if(Q.length){for(let i=Q.length-1;i>=0;i--)if(now>Q[i].dl){Q.splice(i,1);S.dropStale++;}
    if(Q.length&&v3Free(now)){let k=-1;for(let i=0;i<Q.length;i++){if(!v3Ready(Q[i],now))continue;if(k<0||Q[i].pri>Q[k].pri||(Q[i].pri===Q[k].pri&&c&&Q[k].cat===c.cat&&Q[i].cat!==c.cat))k=i;}
      if(k>=0){const s=Q.splice(k,1)[0];v3Run(s,now);}}}
  if(typeof vxOn!=='function'||!vxOn())return;const t=X43.t;
  /* відкладені відгуки на події */
  for(let i=V3.ev.length-1;i>=0;i--){const e=V3.ev[i];if(t<e.t)continue;V3.ev.splice(i,1);if(t-e.t>4)continue;S.ev++;
    if(e.side==='own'){const b=v3Ally(G);if(b)v3Own(b,e.key,{force:true,ttl:6});}else{const f=v3Foe(G);if(f)v3Bark(f,e.key,true,6);}}   // відгук на подію не прив'язаний до пів секунди — чекає в черзі до 6 с
  if(SALT.droneOnly)return;
  if((V3.sT-=dt)<=0){V3.sT=.4;v3Squad(G,t);}
  if((V3.aT-=dt)<=0){V3.aT=1.5;v3World(G,t);}
}
/* репліка ворога через диспетчера; ttl — скільки важлива репліка може чекати в черзі */
function v3Bark(b,key,force,ttl){
  if(!vxOn()||!b||!b.pos||!VX.E[key])return false;const P=SALT.G.camera.position,d=Math.hypot(b.pos.x-P.x,b.pos.y-P.y,b.pos.z-P.z);if(d>260||(key==='idle'&&d>45))return false;
  const near=d<45,imp=!!force,t=LIFE.t,lk=VX.last.get(key);
  if(!imp){if(t-VX.eT<4.2)return false;if(t-(lk==null?-99:lk)<(key==='idle'?35:11))return false;if(!near&&v3Now()-V3.farT<9)return false;}else if(t-(lk==null?-99:lk)<4)return false;
  return v3Do({pri:key==='idle'?1:imp&&near?3:2,cat:'foe',min:imp?2.2:4.5,ttl:ttl||(imp?(near?2.5:1.5):0),mum:1,key:key},()=>{if(b.alive===false&&key!=='surr')return false;const r=V3.b0(b,key,true);if(r&&!near)V3.farT=v3Now();return r;});
}
function v3Init(G){
  if(typeof VX==='undefined'||typeof vxBark!=='function'||typeof vxSay!=='function')return;
  for(const k in V3.E){const L=VX.E[k]||(VX.E[k]=[]);for(const s of V3.E[k])if(L.indexOf(s)<0)L.push(s);}
  /* 1) сам синтез: усередині диспетчера — каже; прямий виклик — спершу питає диспетчера */
  {const o0=vxSay;vxSay=function(txt,o){if(!v3On())return o0.apply(this,arguments);const c=V3.ctx,n=String(txt).length;
      if(c){const oo=Object.assign({},o,{force:true}),ok=o0.call(this,txt,oo);v3Mark(txt,ok,oo.rate||1.08,c.cat==='cmd'?Math.min(9,Math.max(3.5,n*.075)):c.mum?Math.min(2.2,.5+n*.05):0);return ok;}
      let ok=false;v3Do({pri:o&&o.force?4:2,cat:'misc',ttl:0},()=>{ok=vxSay(txt,o);return ok;});return ok;};}
  /* 2) рядки рації вголос (українською) і перехоплення (російською) */
  if(typeof saltSpeak==='function'){const s0=saltSpeak;saltSpeak=function(txt,lang,force){if(!v3On())return s0.apply(this,arguments);const t=String(txt||'');
      if(V3.ctx&&V3.ctx.ss){const ok=s0.call(this,t,lang,true);v3Mark(t,ok,lang==='ru'?1.08:1.1,0);return ok;}
      if(lang==='ru')return v3Do({pri:force?3:2,cat:'foe',min:force?2.2:4.5,ttl:force?2:0,txt:t,ss:1},()=>saltSpeak(t,lang,true));
      for(const a of V3.ACK)if(a[0].test(t)){v3Ev('own',a[1],1.1);break;}
      const crit=/пуск|шахед|баліст|заходить|в укриття|тривога|увага/i.test(t),crew=/^(«[^»]+»|Борт|Відділення)[:\s]/.test(t);
      return v3Do({pri:crit?4:crew?3:2,cat:'radio',min:crit?1.2:crew?2:3,ttl:crit?3:crew?2.5:1.2,txt:t,ss:1},()=>saltSpeak(t,lang,true));};}
  /* 3) старе радіо симулятора */
  if(typeof speak==='function'){const p0=speak;speak=function(txt){if(!v3On())return p0.apply(this,arguments);const t=String(txt||'');
      v3Do({pri:2,cat:'radio',min:3,ttl:0,txt:t},()=>{p0.call(this,t);const ok=v3Speaking();v3Mark(t,ok,.95,0);return ok;});};}
  /* 4) репліка ворога: ті самі паузи, що були, але без обривання інших; важлива — чекає в черзі */
  {const b0=vxBark;V3.b0=b0;vxBark=function(b,key,force){if(!v3On())return b0.apply(this,arguments);return v3Bark(b,key,force);};}
  /* 5) командир: найвища вага, наступне звернення чекає, поки договорить попереднє */
  if(typeof vxCmd==='function'){const c0=vxCmd;vxCmd=function(txt,o){if(!v3On())return c0.apply(this,arguments);const self=this;
      for(let i=V3.q.length-1;i>=0;i--)if(V3.q[i].pri<3){V3.q.splice(i,1);V3.stat.dropStale++;}
      v3Do({pri:5,cat:'cmd',ttl:25,txt:String(txt)},()=>{c0.call(self,txt,o);return true;});};}
  /* 6) рядки рації: варіанти фраз екіпажів і відгуки бійців на події */
  if(typeof warRadio==='function'){const r0=warRadio;warRadio=function(s,sec){
      try{if(v3On()&&typeof s==='string'){for(const q of V3.TR)if(q[0].test(s)){for(const e of q[1])v3Ev(e[0],e[1],e[2]);break;}
          const A=V3.ALT[s];if(A&&Math.random()<.66){V3.stat.alt++;return r0.call(this,A[(Math.random()*A.length)|0],sec);}}}catch(e){}
      return r0.apply(this,arguments);};}
  V3.on=true;
}
x43Mod('voice3',v3Init,v3Step);
