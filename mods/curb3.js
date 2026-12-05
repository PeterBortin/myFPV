/* ===== 1143: нічого зайвого на полотні дороги (прапорець SALT_FEAT.curb3) =====
   Паркани, вуличні ліхтарі й світлофори стоять лише на узбіччі — як дорожні знаки. Що було не так і що зроблено:
   · траса (trunk): ліхтарі, протисліпучий екран-«паркан» стояли по осі дороги («на розділювачі», якого на мапі немає) → ліхтарі переїхали на узбіччя
     (по черзі з обох боків, консоллю до дороги), екран — на правий край узбіччя;
   · світлофори на перехрестях ставились за шириною «своєї» дороги й потрапляли на полотно ширшої поперечної → зсув на узбіччя найближчої дороги;
   · ліхтарі на тротуарі перевірялись лише проти ІНШИХ доріг: на внутрішньому боці повороту стовп опинявся на наступному відрізку тієї самої дороги → повна перевірка;
   · подвір'я: прямокутник паркану рахувався від стін хати з запасом і міг перетнути дорогу → сторони двору підтягуються до хати, доки не стануть
     щонайменше за метр від краю проїзної частини; секція, що хоч одним кінцем заходить на дорогу, не ставиться; ворота, грядки й сарай — так само;
   · довгі секції паркану з реквізиту (3–4 м) перевірялись лише центром → тепер і кінці.
   Дорога тут — будь-яка з мапи (проїзд, ґрунтівка, стежка, колія): відстань до краю — g2RoadDist. Вимкнути: ?off=curb3 — усе стає, як було. */
const C3={stat:{lit:0,med:0,sig:0,sig2:0,lamp:0,yard:0,seg:0,gate:0,put:0,drop:0}};
function c3OnF(){return typeof SALT_FEAT==='undefined'||SALT_FEAT.curb3!==false;}
function c3D(x,z){try{return g2RoadDist(x,z);}catch(e){return {d:1e9};}}
/* точка ближче ніж need до краю проїзної частини (або на ній) */
function c3On(x,z,need){if(!c3OnF())return false;return c3D(x,z).d<(need==null?.5:need);}
/* зсув на узбіччя: [x,z,side] або null, якщо поруч місця немає. side: +1/−1 — з якого боку осі лишитись (0 — з того, де точка) */
function c3Shift(x,z,need,side){
  if(!c3OnF())return [x,z,0];let rd=c3D(x,z);if(!(rd.d<need))return [x,z,0];
  for(let it=0;it<3;it++){const s=rd.s;if(!s)return null;const wx=x+SALT.ox,wz=z+SALT.oz,ux=rd.ux,uz=rd.uz,L=Math.hypot(s.bx-s.ax,s.bz-s.az)||1;
    const t=Math.max(0,Math.min(L,(wx-s.ax)*ux+(wz-s.az)*uz)),px=s.ax+ux*t,pz=s.az+uz*t,nx=-uz,nz=ux;let sd=(it===0&&side)||Math.sign((wx-px)*nx+(wz-pz)*nz)||1;
    x=px+nx*sd*(s.hw+need+.05)-SALT.ox;z=pz+nz*sd*(s.hw+need+.05)-SALT.oz;rd=c3D(x,z);if(rd.d>=need*.85)return [x,z,sd];}
  return null;
}
/* відрізок (секція паркану): жоден кінець і середина не на дорозі */
function c3SegOk(ax,az,bx,bz,need){if(!c3OnF())return true;need=need==null?.3:need;return !(c3D(ax,az).d<need||c3D(bx,bz).d<need||c3D((ax+bx)/2,(az+bz)/2).d<need);}
/* двір хати в осях будинку: u0..u1 × v0..v1 (із запасом mU, mV від стін). Сторони, що лягають на дорогу чи за неї, підтягуються до стін. */
function c3Yard(cx,cz,ca,sa,u0,u1,v0,v1,mU,mV){
  if(!c3OnF())return [u0,u1,v0,v1];const W=(u,v)=>[cx+u*ca-v*sa,cz+u*sa+v*ca],lim=.8,st=.5;let moved=false;
  const bad=(a0,b0,a1,b1)=>{for(let k=0;k<=4;k++){const t=k/4,p=W(a0+(a1-a0)*t,b0+(b1-b0)*t);if(c3D(p[0],p[1]).d<1)return true;}return false;};
  for(let g=0;g<4;g++){let m=g<2?mU:mV;                                                        // 0: u0, 1: u1, 2: v0, 3: v1
    while(m>lim){const ok=g===0?!bad(u0,v0,u0,v1):g===1?!bad(u1,v0,u1,v1):g===2?!bad(u0,v0,u1,v0):!bad(u0,v1,u1,v1);if(ok)break;
      m-=st;moved=true;if(g===0)u0+=st;else if(g===1)u1-=st;else if(g===2)v0+=st;else v1-=st;}}
  if(moved)C3.stat.yard++;return [u0,u1,v0,v1];
}
/* той самий двір, але вздовж осей світу (паркани з декору ділянки) */
function c3Rect(x0,x1,z0,z1,bx0,bx1,bz0,bz1){
  if(!c3OnF())return [x0,x1,z0,z1];const bad=(a0,b0,a1,b1)=>{for(let k=0;k<=4;k++){const t=k/4;if(c3D(a0+(a1-a0)*t,b0+(b1-b0)*t).d<1)return true;}return false;},st=.5;let moved=false;
  while(x0<bx0-.8&&bad(x0,z0,x0,z1)){x0+=st;moved=true;}while(x1>bx1+.8&&bad(x1,z0,x1,z1)){x1-=st;moved=true;}
  while(z0<bz0-.8&&bad(x0,z0,x1,z0)){z0+=st;moved=true;}while(z1>bz1+.8&&bad(x0,z1,x1,z1)){z1-=st;moved=true;}
  if(moved)C3.stat.yard++;return [x0,x1,z0,z1];
}
/* довгий реквізит (секції парканів): кінці теж не на дорозі */
const C3_LONG={fence_panel:1.5,x_panel_fence:2.05,x_fence:1.5,x_fence_wood:1.5,x_fence_mesh:1.5};
function c3PutOk(name,x,z,yaw){
  if(!c3OnF())return true;const hl=C3_LONG[name];if(!hl)return true;const c=Math.cos(yaw||0),s=Math.sin(yaw||0);
  if(c3D(x+c*hl,z-s*hl).d<.3||c3D(x-c*hl,z+s*hl).d<.3){C3.stat.put++;return false;}return true;
}
/* моделі ml2 на дорогах: ліхтар траси, протисліпучий екран, світлофор — з осі на узбіччя */
if(typeof ml2Put==='function'){const o=ml2Put;ml2Put=function(C,key,x,z,yaw,opt,reg){
  if(c3OnF()&&(key==='r_lit'||key==='r_med'||key==='r_sig'))try{
    const need=key==='r_lit'?1:key==='r_med'?.75:.6,rd=c3D(x,z);
    if(rd.d<need){let side=0;if(key==='r_lit'&&rd.s){const s=rd.s,w=((x+SALT.ox-s.ax)*rd.ux+(z+SALT.oz-s.az)*rd.uz)+(s.rd&&typeof ml2Cum==='function'?ml2Cum(s.rd)[s.i]:0);side=(Math.round(w/48)%2)?1:-1;}
      else if(key==='r_med')side=1;
      const y0=opt&&opt.y!=null?opt.y-saltY(x,z):null,q=c3Shift(x,z,need,side);if(!q){C3.stat.drop++;return null;}
      if(key==='r_lit'&&rd.s){yaw=Math.atan2(-(-rd.uz)*q[2],-(rd.ux)*q[2]);}                      // консоль — у бік дороги
      x=q[0];z=q[1];if(y0!=null)opt=Object.assign({},opt,{y:saltY(x,z)+y0});C3.stat[key==='r_lit'?'lit':key==='r_med'?'med':'sig']++;}
  }catch(e){}
  return o.call(this,C,key,x,z,yaw,opt,reg);};}
