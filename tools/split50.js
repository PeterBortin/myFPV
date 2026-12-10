#!/usr/bin/env node
/* tools/split50.js — збірка 1150: великі блоки даних головного скрипта index.html → окремі файли assets/main.dN.js.
   Навіщо: GitHub приймає через браузер файли до 25 MiB, а index.html з усіма запеченими моделями виріс до 22,7 MiB
   («Commit failed: The file is too large»). Код гри лишається в index.html одним скриптом, як був; виносяться лише
   верхньорівневі інструкції-дані від 100 КБ:  const ІМ'Я = <чистий літерал>  і  Object.assign(ІМ'Я, <чистий літерал>),
   де ІМ'Я — винесена константа. Файли даних підключаються звичайними <script src> одразу перед головним скриптом,
   тож виконуються раніше за код — і перевірки нижче доводять, що код цієї різниці не помічає.
   Перевірки (будь-яка не пройшла — збірка падає, index.html не чіпається):
   1) винесене — чисті літерали (жодних імен, викликів, шаблонів із виразами);
   2) жодна інструкція коду ДО оголошення константи не торкається її одразу (сама чи через функції, які викликає);
   3) між оголошенням і останнім Object.assign код торкається константи лише як typeof ІМ'Я або ІМ'Я.ключ,
      де ключа немає в пізніших доповненнях (тобто бачить те саме, що й без перенесення);
   4) імена не трапляються в решті index.html (інші скрипти);
   5) решта коду після вирізання розбирається, і її інструкції — ті самі, слово в слово, у тому самому порядку.
   Запуск: node tools/split50.js main.js myFPV/index.html myFPV/assets   (вимкнути: SPLIT=0 sh build.sh — один файл, як раніше) */
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
let acorn;try{acorn=require('acorn');}catch(e){acorn=require('/opt/npm-tools/node_modules/acorn');}
const [,,MAIN,HTML,OUT]=process.argv;
const MIN=100*1024,CAP=5*1024*1024;
const die=m=>{console.error('split50: '+m);process.exit(1);};
const src=fs.readFileSync(MAIN,'utf8');
const P=s=>acorn.parse(s,{ecmaVersion:'latest',sourceType:'script'});
const B=P(src).body;
const bytes=n=>Buffer.byteLength(src.slice(n.start,n.end));
const isFn=n=>n&&(n.type==='FunctionExpression'||n.type==='ArrowFunctionExpression'||n.type==='FunctionDeclaration');
const kids=n=>{const r=[];for(const k in n){if(k==='type'||k==='start'||k==='end')continue;const v=n[k];if(v&&typeof v.type==='string')r.push([k,v]);else if(Array.isArray(v))for(const x of v)if(x&&typeof x.type==='string')r.push([k,x]);}return r;};
const isRef=(p,k)=>!(p&&((p.type==='MemberExpression'&&k==='property'&&!p.computed)||((p.type==='Property'||p.type==='MethodDefinition'||p.type==='PropertyDefinition')&&k==='key'&&!p.computed)||p.type==='LabeledStatement'||p.type==='BreakStatement'||p.type==='ContinueStatement'));
function pure(x){switch(x&&x.type){
  case 'Literal':return !x.regex;
  case 'TemplateLiteral':return x.expressions.length===0;
  case 'ArrayExpression':return x.elements.every(e=>e&&pure(e));
  case 'ObjectExpression':return x.properties.every(p=>p.type==='Property'&&!p.computed&&p.kind==='init'&&!p.method&&!p.shorthand&&pure(p.value));
  case 'UnaryExpression':return (x.operator==='-'||x.operator==='+')&&x.argument.type==='Literal'&&typeof x.argument.value==='number';
  default:return false;}}
/* відкладені виклики: колбек виконається вже після всього головного скрипта (подія, таймер, мікрозадача) — дані тоді є в обох варіантах */
const DEFER=new Set(['addEventListener','setTimeout','setInterval','requestAnimationFrame','requestIdleCallback','queueMicrotask','then','catch','finally']);
const calleeName=c=>c.type==='Identifier'?c.name:(c.type==='MemberExpression'&&!c.computed?c.property.name:null);
/* обхід «що виконається одразу»: посилання (onRef(ident,parent,key)) і виклики; тіла функцій — лише тих, що можуть виконатись одразу:
   (function(){…})(), f.call/apply, і передані аргументом у виклик (forEach тощо), крім відкладених викликів і реєстраторів.
   skip=false — обійти все (для перевірки реєстратора) */
let registrar=()=>false;
function scan(node,skip,onRef,onCall){const now=new WeakSet();const rec=(n,p,k)=>{
    if(n.type==='Identifier'){if(isRef(p,k))onRef(n,p,k);return;}
    if(isFn(n)&&skip&&!now.has(n)){const call=p&&(p.type==='CallExpression'||p.type==='NewExpression');
      if(!(call&&(k==='callee'||(k==='arguments'&&!DEFER.has(calleeName(p.callee))&&!registrar(calleeName(p.callee))))))return;}
    if(n.type==='CallExpression'||n.type==='NewExpression'){const c=n.callee;if(c.type==='MemberExpression'&&isFn(c.object)&&!c.computed&&(c.property.name==='call'||c.property.name==='apply'))now.add(c.object);if(onCall)onCall(n);}
    for(const [kk,c] of kids(n))rec(c,n,kk);};rec(node,null,null);}
/* верхньорівневі функції */
const fnNode={};let objShadow=false;
B.forEach(n=>{if(n.type==='FunctionDeclaration'){fnNode[n.id.name]=n;if(n.id.name==='Object')objShadow=true;}
  else if(n.type==='VariableDeclaration')for(const d of n.declarations){if(d.id.type==='Identifier'){if(d.id.name==='Object')objShadow=true;if(isFn(d.init))fnNode[d.id.name]=d.init;}}
  else if(n.type==='ClassDeclaration'&&n.id.name==='Object')objShadow=true;});
if(objShadow)die('у коді є власне «Object» — Object.assign не можна вважати чистим');
/* «реєстратор» — функція з одного X.push(...) без викликів усередині: колбеки, передані йому, одразу не викликаються */
const regMemo={};registrar=f=>{if(!f||!fnNode[f])return false;if(f in regMemo)return regMemo[f];const n=fnNode[f];let ok=false;
  if(n.type==='FunctionDeclaration'){const b=n.body.body;if(b.length===1&&b[0].type==='ExpressionStatement'){const e=b[0].expression;
    if(e.type==='CallExpression'&&e.callee.type==='MemberExpression'&&!e.callee.computed&&e.callee.property.name==='push'){let inner=false;for(const a of e.arguments)scan(a,false,()=>{},()=>{inner=true;});ok=!inner;}}}
  return regMemo[f]=ok;};
/* що виконується одразу: посилання + функції, що викликаються (чи віддаються колбеком у невідкладений виклик не-реєстратора) */
function imm(node){const refs=[],called=new Set();
  scan(node,true,(i,p,k)=>refs.push([i,p,k]),c=>{const cal=c.callee;let fname=null;
    if(cal.type==='Identifier')fname=cal.name;else if(cal.type==='MemberExpression'&&!cal.computed&&cal.object.type==='Identifier'&&(cal.property.name==='call'||cal.property.name==='apply'))fname=cal.object.name;
    if(fname&&fnNode[fname])called.add(fname);
    const cn=calleeName(cal);if(!DEFER.has(cn)&&!registrar(cn))for(const a of c.arguments)if(a.type==='Identifier'&&fnNode[a.name])called.add(a.name);});
  return {refs,called};}
const fnI={};const fi=f=>fnI[f]||(fnI[f]=(()=>{const r=imm(fnNode[f].body);return {names:new Set(r.refs.map(x=>x[0].name)),called:r.called};})());
function reach(called){const seen=new Set(),names=new Set(),st=[...called];while(st.length){const f=st.pop();if(seen.has(f))continue;seen.add(f);const I=fi(f);for(const x of I.names)names.add(x);for(const g of I.called)if(!seen.has(g))st.push(g);}return names;}
function now(n){const {refs,called}=imm(n);return {refs,deep:reach(called)};}
/* 1) що виносимо */
const moved=[],names={},keysOf={};
const keys=o=>o.properties.map(p=>p.key.type==='Identifier'?p.key.name:String(p.key.value));
B.forEach((n,i)=>{
  if(n.type==='VariableDeclaration'&&n.kind==='const'&&n.declarations.length===1){const d=n.declarations[0];
    if(d.id.type==='Identifier'&&d.init&&pure(d.init)&&bytes(n)>=MIN){moved.push(i);names[d.id.name]={decl:i,as:[]};}}
  else if(n.type==='ExpressionStatement'&&n.expression.type==='CallExpression'){const c=n.expression,cal=c.callee;
    if(cal.type==='MemberExpression'&&!cal.computed&&cal.object.type==='Identifier'&&cal.object.name==='Object'&&cal.property.name==='assign'&&c.arguments.length===2&&c.arguments[0].type==='Identifier'&&names[c.arguments[0].name]&&c.arguments[1].type==='ObjectExpression'&&pure(c.arguments[1])&&bytes(n)>=MIN){
      moved.push(i);names[c.arguments[0].name].as.push(i);keysOf[i]=keys(c.arguments[1]);}}});
if(!moved.length)die('немає що виносити');
const isMoved=new Set(moved);
/* 2–3) перевірки коду */
const bad=[];
for(const [N,{decl,as}] of Object.entries(names)){const last=as.length?as[as.length-1]:decl;
  for(let i=0;i<last;i++){if(isMoved.has(i)||i===decl)continue;const n=B[i];if(n.type==='FunctionDeclaration')continue;const {refs,deep}=now(n);
    const hit=refs.filter(([id])=>id.name===N);
    if(deep.has(N)){bad.push(N+': інструкція '+i+' викликає функцію, що торкається '+N+' | '+src.slice(n.start,n.start+120));continue;}
    if(!hit.length)continue;
    if(i<decl){bad.push(N+': інструкція '+i+' торкається '+N+' ще до оголошення | '+src.slice(n.start,n.start+120));continue;}
    const later=new Set();for(const a of as)if(a>i)for(const k of keysOf[a])later.add(k);
    for(const [id,p,k] of hit){let ok=false;
      if(p&&p.type==='UnaryExpression'&&p.operator==='typeof')ok=true;
      else if(p&&p.type==='MemberExpression'&&k==='object'){const pr=p.computed?(p.property.type==='Literal'?String(p.property.value):null):p.property.name;ok=pr!==null&&!later.has(pr);}
      if(!ok)bad.push(N+': інструкція '+i+' бачить '+N+' до останнього доповнення | '+src.slice(Math.max(n.start,id.start-60),id.start+60).replace(/\s+/g,' '));}}}
if(bad.length)die('небезпечно виносити:\n  '+bad.join('\n  '));
/* 4) решта index.html: інші вбудовані скрипти не звертаються до цих імен (у коментарях — можна) */
const html=fs.readFileSync(HTML,'utf8');const tag='<script>'+src+'</script>';const at=html.indexOf(tag);
if(at<0||html.indexOf(tag,at+1)>=0)die('головний скрипт у index.html не знайдено рівно один раз');
const rest=html.slice(0,at)+html.slice(at+tag.length);
for(const m of rest.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)){if(m[1]&&/\bsrc\s*=/.test(m[1]))continue;let ids=null;
  try{ids=new Set();scan(P(m[2]),false,i=>ids.add(i.name));}catch(e){ids=null;}            // не розбирається — перевіряємо текст цілком (з запасом)
  for(const N of Object.keys(names))if(ids?ids.has(N):new RegExp('\\b'+N+'\\b').test(m[2]))die(N+' згадується в іншому скрипті index.html');}
/* групи файлів даних (порядок — як у коді, до 5 MiB на файл) */
const groups=[];let cur=null;for(const i of moved){const b=bytes(B[i]);if(!cur||cur.b+b>CAP){cur={is:[],b:0};groups.push(cur);}cur.is.push(i);cur.b+=b;}
const fileOf={};groups.forEach((g,k)=>{for(const i of g.is)fileOf[i]='main.d'+(k+1)+'.js';});
/* 5) решта коду */
let code='',pos=0;for(const i of moved){const n=B[i];const nm=n.type==='VariableDeclaration'?n.declarations[0].id.name:'Object.assign('+n.expression.arguments[0].name+')';
  code+=src.slice(pos,n.start)+';/* '+nm+' — у assets/'+fileOf[i]+' (tools/split50.js) */';pos=n.end;}code+=src.slice(pos);
const B2=P(code).body.filter(n=>n.type!=='EmptyStatement');const B1=B.filter((n,i)=>!isMoved.has(i));
if(B1.length!==B2.length)die('після вирізання змінилась кількість інструкцій: '+B1.length+' → '+B2.length);
for(let k=0;k<B1.length;k++)if(src.slice(B1[k].start,B1[k].end)!==code.slice(B2[k].start,B2[k].end))die('після вирізання інструкція '+k+' не та сама');
if(/<\/script/i.test(code))die('у коді трапився </script');
/* запис */
for(const f of fs.readdirSync(OUT))if(/^main\.d\d+\.js$/.test(f))fs.unlinkSync(path.join(OUT,f));
let tags='';const info=[];
groups.forEach((g,k)=>{const f='main.d'+(k+1)+'.js';
  const txt="'use strict';\n/* myFPV — дані головного скрипта index.html, частина "+(k+1)+' з '+groups.length+'. Винесено збіркою (tools/split50.js), руками не правити. */\n'+g.is.map(i=>src.slice(B[i].start,B[i].end)).join('\n')+'\n';
  P(txt);fs.writeFileSync(path.join(OUT,f),txt);const h=crypto.createHash('md5').update(txt).digest('hex').slice(0,10);
  tags+='<script src="assets/'+f+'?v='+h+'"></script>\n';info.push(f+' '+(Buffer.byteLength(txt)/1048576).toFixed(2)+' MiB ['+g.is.map(i=>B[i].type==='VariableDeclaration'?B[i].declarations[0].id.name:'+'+B[i].expression.arguments[0].name).join(' ')+']');});
const out=html.slice(0,at)+tags+'<script>'+code+'</script>'+html.slice(at+tag.length);
fs.writeFileSync(HTML,out);
console.log('split50: '+info.join('; ')+'; index.html '+(Buffer.byteLength(out)/1048576).toFixed(2)+' MiB');
