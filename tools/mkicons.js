// 1147: іконки myFPV — помаранчеве лого (старий фавікон-квадрокоптер, #ffb347) на темному #0b0d0f, легке світіння як у кінці заставки.
// Малює Chromium (canvas, той самий шлях фавікона й та сама тінь, що в заставці). Вихід: assets/app-180|192|512|512m.png, assets/favicon.svg, mods/icons.head.html
// Запуск: cd tools && node mkicons.js (потрібен playwright із Chromium). Працює і в робочій теці (assets у myFPV/), і в розпакованій збірці (assets поруч).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
const W=path.resolve('..');const D=fs.readFileSync(W+'/tools/quad_d.txt','utf8').trim();
const SPEC=[ // [ім'я, розмір, логотип (частка), закруглення (частка; 0 — на весь квадрат), світіння (частка розміру; 0 — без)]
  ['fav16',16,.78,.2,0],['fav32',32,.74,.2,.03],['fav64',64,.7,.22,.06],
  ['app-180',180,.6,0,.07],['app-192',192,.6,.22,.07],['app-512',512,.6,.22,.07],['app-512m',512,.5,0,.06]];
(async()=>{const b=await chromium.launch();const pg=await b.newPage();
  const out=await pg.evaluate(([D,SPEC])=>{const P=new Path2D(D),r={};
    for(const [n,S,L,rr,gl] of SPEC){const c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d');
      g.fillStyle='#0b0d0f';if(rr>0){const q=S*rr;g.beginPath();g.moveTo(q,0);g.arcTo(S,0,S,S,q);g.arcTo(S,S,0,S,q);g.arcTo(0,S,0,0,q);g.arcTo(0,0,S,0,q);g.closePath();g.fill();}else g.fillRect(0,0,S,S);
      const k=S*L/20;g.save();g.translate((S-20*k)/2,(S-20*k)/2);g.scale(k,k);
      if(gl>0){g.shadowColor='rgba(255,150,50,.34)';g.shadowBlur=S*gl;}
      g.fillStyle='#ffb347';g.fill(P);g.restore();r[n]=c.toDataURL('image/png');}
    return r;},[D,SPEC]);
  await b.close();
  const A=fs.existsSync(W+'/myFPV/assets')?W+'/myFPV/assets/':W+'/assets/';for(const n of ['app-180','app-192','app-512','app-512m'])fs.writeFileSync(A+n+'.png',Buffer.from(out[n].split(',')[1],'base64'));
  const k=44.8/20,o=(64-44.8)/2;
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2"/></filter></defs>'+
    '<rect width="64" height="64" rx="14" fill="#0b0d0f"/><g transform="translate('+o+' '+o+') scale('+k+')"><path d="'+D+'" fill="#ff9632" opacity=".34" filter="url(#g)"/><path d="'+D+'" fill="#ffb347"/></g></svg>';
  fs.writeFileSync(A+'favicon.svg',svg);
  const head='<!-- 1147 (icons): фавікон і іконки — помаранчеве лого (#ffb347) на темному (#0b0d0f) з легким світінням, як у кінці заставки. Згенеровано harness/mkicons.js (копія — tools/mkicons.js).\n'+
    '     Вкладка: SVG і PNG 16/32/64 (вбудовані — працює й офлайн); початковий екран iPhone — assets/app-180.png; маніфест — app-192/512/512m. Старі посилання шаблону з 3D-рендером дрона build.sh прибирає. -->\n'+
    '<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'">\n'+
    '<link rel="icon" type="image/png" sizes="64x64" href="'+out.fav64+'">\n<link rel="icon" type="image/png" sizes="32x32" href="'+out.fav32+'">\n<link rel="icon" type="image/png" sizes="16x16" href="'+out.fav16+'">\n'+
    '<link rel="apple-touch-icon" sizes="180x180" href="assets/app-180.png">\n';
  fs.writeFileSync(W+'/mods/icons.head.html',head);console.log('icons ok',Object.keys(out).map(n=>n+':'+out[n].length).join(' '));})().catch(e=>{console.log('ERR',e.stack||e);process.exit(1)});
