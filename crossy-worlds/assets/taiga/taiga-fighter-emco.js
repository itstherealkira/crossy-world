// EMCO en LALA: J-combo (Emco 7 moves, Lala 10), VFX uit de eigen foto's. Gegenereerd; beeld leest alleen de simulatie.
const SS=3,FL=0,I={},W={},M={"emco": {"w": 58, "h": 150, "hip": 121, "s": 0.099601593625498, "bx": 181, "by": 15, "sh": [26, 65]}, "lala": {"w": 68, "h": 150, "hip": 100, "s": 0.11655011655011654, "bx": 228, "by": 2, "sh": [38, 63]}, "emco_slash": {"w": 240, "h": 149, "parts": [["emco_slash_p0", 171, 8], ["emco_slash_p1", 46, 20], ["emco_slash_p2", 33, 23], ["emco_slash_p3", 16, 55], ["emco_slash_p4", 120, 60], ["emco_slash_p5", 53, 72], ["emco_slash_p6", 59, 84], ["emco_slash_p7", 212, 90], ["emco_slash_p8", 193, 102], ["emco_slash_p9", 184, 115], ["emco_slash_p10", 114, 117], ["emco_slash_p11", 172, 135], ["emco_slash_p12", 153, 136]]}, "emco_hit": {"w": 170, "h": 149, "parts": [["emco_hit_p0", 85, 1], ["emco_hit_p1", 108, 18], ["emco_hit_p2", 68, 25], ["emco_hit_p3", 145, 38], ["emco_hit_p4", 144, 50], ["emco_hit_p5", 22, 52], ["emco_hit_p6", 28, 55], ["emco_hit_p7", 24, 71], ["emco_hit_p8", 0, 74], ["emco_hit_p9", 31, 88], ["emco_hit_p10", 138, 91], ["emco_hit_p11", 130, 112], ["emco_hit_p12", 113, 115], ["emco_hit_p13", 39, 131]]}, "lala_slash": {"w": 250, "h": 145, "parts": [["lala_slash_p0", 129, 0], ["lala_slash_p1", 91, 1], ["lala_slash_p2", 183, 4], ["lala_slash_p3", 148, 11], ["lala_slash_p4", 172, 23], ["lala_slash_p5", 201, 41], ["lala_slash_p6", 210, 50], ["lala_slash_p7", 238, 64], ["lala_slash_p8", 162, 67], ["lala_slash_p9", 67, 71], ["lala_slash_p10", 0, 80], ["lala_slash_p11", 201, 98], ["lala_slash_p12", 227, 110], ["lala_slash_p13", 224, 125]]}, "lala_hit": {"w": 170, "h": 133, "parts": [["lala_hit_p0", 126, 0], ["lala_hit_p1", 87, 2], ["lala_hit_p2", 134, 6], ["lala_hit_p3", 37, 8], ["lala_hit_p4", 153, 37], ["lala_hit_p5", 54, 42], ["lala_hit_p6", 134, 50], ["lala_hit_p7", 0, 52], ["lala_hit_p8", 37, 65], ["lala_hit_p9", 158, 68], ["lala_hit_p10", 138, 71], ["lala_hit_p11", 47, 77], ["lala_hit_p12", 8, 86], ["lala_hit_p13", 139, 88], ["lala_hit_p14", 127, 92], ["lala_hit_p15", 50, 97], ["lala_hit_p16", 74, 97], ["lala_hit_p17", 76, 107], ["lala_hit_p18", 98, 111]]}, "lala_hit4": {"w": 200, "h": 149, "parts": [["lala_hit4_p0", 86, 0], ["lala_hit4_p1", 52, 5], ["lala_hit4_p2", 141, 5], ["lala_hit4_p3", 128, 6], ["lala_hit4_p4", 102, 9], ["lala_hit4_p5", 140, 19], ["lala_hit4_p6", 163, 22], ["lala_hit4_p7", 26, 25], ["lala_hit4_p8", 55, 39], ["lala_hit4_p9", 20, 57], ["lala_hit4_p10", 0, 70], ["lala_hit4_p11", 24, 83], ["lala_hit4_p12", 49, 97], ["lala_hit4_p13", 38, 99]]}};
if(typeof Image!=='undefined')for(const k of ["emco_full", "emco_up", "emco_low", "lala_full", "lala_up", "lala_low", "emco_slash", "emco_slash_p0", "emco_slash_p1", "emco_slash_p2", "emco_slash_p3", "emco_slash_p4", "emco_slash_p5", "emco_slash_p6", "emco_slash_p7", "emco_slash_p8", "emco_slash_p9", "emco_slash_p10", "emco_slash_p11", "emco_slash_p12", "emco_hit", "emco_hit_p0", "emco_hit_p1", "emco_hit_p2", "emco_hit_p3", "emco_hit_p4", "emco_hit_p5", "emco_hit_p6", "emco_hit_p7", "emco_hit_p8", "emco_hit_p9", "emco_hit_p10", "emco_hit_p11", "emco_hit_p12", "emco_hit_p13", "lala_slash", "lala_slash_p0", "lala_slash_p1", "lala_slash_p2", "lala_slash_p3", "lala_slash_p4", "lala_slash_p5", "lala_slash_p6", "lala_slash_p7", "lala_slash_p8", "lala_slash_p9", "lala_slash_p10", "lala_slash_p11", "lala_slash_p12", "lala_slash_p13", "lala_hit", "lala_hit_p0", "lala_hit_p1", "lala_hit_p2", "lala_hit_p3", "lala_hit_p4", "lala_hit_p5", "lala_hit_p6", "lala_hit_p7", "lala_hit_p8", "lala_hit_p9", "lala_hit_p10", "lala_hit_p11", "lala_hit_p12", "lala_hit_p13", "lala_hit_p14", "lala_hit_p15", "lala_hit_p16", "lala_hit_p17", "lala_hit_p18", "lala_hit4", "lala_hit4_p0", "lala_hit4_p1", "lala_hit4_p2", "lala_hit4_p3", "lala_hit4_p4", "lala_hit4_p5", "lala_hit4_p6", "lala_hit4_p7", "lala_hit4_p8", "lala_hit4_p9", "lala_hit4_p10", "lala_hit4_p11", "lala_hit4_p12", "lala_hit4_p13"]){const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);W[k]=c};i.src=new URL(`./el-${k}.png`,import.meta.url).href;I[k]=i}
const P=(o)=>Object.assign({a:80,e:0,k:null,l:0,x:0,y:0,q:1,s:0},o);
const mv=(n,t,w,h,fx,dmg)=>({n,t,w:P(w),h:P(h),fx,dmg});
const MOVES={emco:[
 mv('Kattenklauw',[.08,.08,.14],{a:160,e:14,l:-.1,x:-3},{a:-5,e:34,l:.14,x:8},{r:-.15,m:.85,x:30,y:-30},5),
 mv('Sjaalzweep',[.11,.1,.18],{a:200,e:20,l:-.18},{a:10,e:38,l:.2,x:12},{r:.1,f:1,m:.85,x:30,y:-28},6),
 mv('Pootpalm',[.12,.1,.2],{a:100,e:12,l:-.2,x:-8,q:.93},{a:0,e:36,l:.25,x:24,q:1.03},{r:0,m:.65,x:32,y:-24},7),
 mv('Kattentrap',[.12,.1,.2],{a:120,e:20,k:70,l:.15,q:.94},{a:140,e:24,k:-35,l:-.25,x:8},{r:-.7,m:.75,x:24,y:-30},8),
 mv('Maanmaaier',[.13,.12,.24],{a:110,e:20,q:.82,l:.2},{a:-80,e:36,l:-.12,x:10,y:22,q:1.08},{r:-1.2,m:.8,x:18,y:-42},9),
 mv('Tolwind',[.1,.26,.2],{a:180,e:22,q:.92},{a:0,e:34,x:16,s:2},{r:0,m:.8,x:20,y:-26,n:2},10),
 mv('Negen Levens',[.2,.22,.32],{a:170,e:24,l:-.3,x:-12,q:.85},{a:-10,e:40,k:10,l:.3,x:46,y:8},{r:.2,m:1,x:30,y:-30,n:3},14)],
lala:[
 mv('Strikjab',[.07,.08,.13],{a:150,e:14,x:-3},{a:0,e:34,l:.1,x:7},{r:.1,m:.55,x:24,y:-28},4),
 mv('Lintzwaai',[.1,.1,.17],{a:-140,e:28,l:-.15},{a:30,e:36,l:.18,x:10},{r:.35,m:.8,x:26,y:-30},5),
 mv('Pompomklap',[.1,.09,.17],{a:40,e:14,l:.1},{a:-30,e:36,l:-.1,x:8},{r:-.45,f:1,m:.7,x:24,y:-28},5),
 mv('Sneeuwklap',[.2,.12,.26],{a:-110,e:34,l:-.25,q:.93},{a:25,e:40,l:.3,x:18},{r:.4,m:1,x:28,y:-30},11),
 mv('Laarzentrap',[.1,.1,.18],{a:100,e:18,k:75,q:.95},{a:130,e:22,k:-5,l:-.22,x:9},{r:.05,m:.65,x:28,y:-18},6),
 mv('Strikwervel',[.1,.28,.2],{a:180,e:24},{a:0,e:34,x:14,s:2,y:6},{r:0,m:.75,x:18,y:-26,n:2},8),
 mv('Kerstsprong',[.12,.14,.24],{a:100,e:20,q:.82},{a:-75,e:36,k:50,y:30,x:10,q:1.08},{r:-1.15,m:.8,x:18,y:-44},8),
 mv('Pootjesstamp',[.16,.1,.24],{a:-90,e:34,y:26,q:1.06,l:-.15},{a:70,e:36,l:.3,x:14,q:.84},{r:1.1,m:.85,x:22,y:-20},9),
 mv('Sleedash',[.13,.16,.22],{a:180,e:22,l:-.2,x:-12,q:.9},{a:0,e:36,l:.38,x:52,q:.95},{r:0,f:1,m:.9,x:26,y:-22},9),
 mv('Cadeaufinale',[.24,.24,.36],{a:-100,e:36,l:-.3,q:.84},{a:15,e:42,k:0,l:.25,x:30,y:14,s:1},{r:.15,m:1.15,x:28,y:-32,n:3},15)]};
const ST={emco:{sleeve:'#422d2b',edge:'#160b0a',hand:'#f7cdb0',leg:'#3a2c2e',ring:'#d9a98c',bits:['#ffefe2','#a8705a','#5a332a']},
 lala:{sleeve:'#d9a18c',edge:'#2a1014',hand:'#ffd9c6',leg:'#e5b09a',ring:'#ff4d6d',bits:['#fff','#ff4d6d','#b3122e'],net:1}};
const lerp=(a,b,u)=>a+(b-a)*u,out=u=>1-(1-u)**3;
function mix(a,b,u){const o={};for(const k in a)o[k]=k==='k'?(a.k==null&&b.k==null?null:lerp(a.k??90,b.k??90,u)):lerp(a[k],b[k],u);return o}
function pose(f){const m=f.move;if(!m){const t=f.clock;if(f.vy||f.y<FL)return P({q:f.vy<0?1.07:.97,l:.06});
  if(f.walk){return P({y:Math.abs(Math.sin(t*11))*2.5,l:.07,walk:1})}return P({q:1+Math.sin(t*3)*.012})}
 const [s,a,r]=m.t,t=f.t,i=P({});if(t<s)return mix(i,m.w,out(t/s));
 if(t<s+a){const u=(t-s)/a,p=mix(m.w,m.h,out(Math.min(1,u*2.2)));if(m.h.s)p.s=m.h.s*u;return p}
 const u=(t-s-a)/r,p=mix(m.h,i,u<.35?0:((u-.35)/.65)**2);p.s=0;return p}
function limb(g,x0,y0,x1,y1,w,c){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/2)+1;g.fillStyle=c;for(let i=0;i<=n;i++)g.fillRect(Math.round(lerp(x0,x1,i/n)-w/2),Math.round(lerp(y0,y1,i/n)-w/2),w,w)}
function drawFighter(g,f,alpha=1,white=0){const id=f.id,m=M[id],S=ST[id],p=pose(f),src=white?W:I;
 g.save();g.globalAlpha=alpha;g.imageSmoothingEnabled=false;g.translate(Math.round((f.x+p.x*f.dir)*SS),Math.round((f.y-p.y)*SS));
 let sx=f.dir;if(p.s){const c=Math.cos(p.s*Math.PI*2);sx*=Math.abs(c)<.2?.2*Math.sign(c||1):c}g.scale(sx*(2-p.q),p.q);
 const hx=-m.w/2,hy=m.hip-m.h,posing=p.e>1||p.k!=null;
 if(!posing&&!p.walk){g.translate(0,hy);g.rotate(p.l);g.translate(0,-hy);g.drawImage(src[id+'_full'],hx,-m.h);g.restore();return}
 /* benen */
 const lh=m.h-m.hip;
 if(p.walk){const sw=Math.sin(f.clock*11)*.28;for(const [ang,dim] of [[-sw,.72],[sw,1]]){g.save();g.translate(0,hy);g.rotate(ang);g.globalAlpha=alpha*(dim<1?.9:1);g.drawImage(src[id+'_low'],hx-(dim<1?3:0),0);g.restore()}}
 else if(p.k!=null){g.save();g.translate(-5,0);g.scale(.8,1);g.drawImage(src[id+'_low'],hx,hy);g.restore();
  const r=p.k*Math.PI/180,x1=Math.cos(r)*(lh-6),y1=hy+Math.sin(r)*(lh-6);limb(g,3,hy,x1,y1,17,S.edge);limb(g,3,hy,x1,y1,11,white?'#fff':S.leg);
  if(S.net&&!white)for(let i=1;i<9;i++){g.fillStyle=S.edge;g.fillRect(Math.round(lerp(3,x1,i/10))+(i%2?-2:2),Math.round(lerp(hy,y1,i/10)),2,2)}
  g.save();g.translate(x1,y1);g.rotate(r-Math.PI/2);const im=src[id+'_full'],bh=id==='lala'?32:18;g.drawImage(im,0,m.h-bh,m.w,bh,-m.w/2-4,-6,m.w,bh);g.restore()}
 else g.drawImage(src[id+'_low'],hx,hy);
 g.translate(0,hy);g.rotate(p.l);g.translate(0,-hy);g.drawImage(src[id+(p.e>1?'_up':'_full')],0,0,m.w,p.e>1?m.hip+4:m.hip,hx,-m.h,m.w,p.e>1?m.hip+4:m.hip);
 if(p.e>1){const [ox,oy]=m.sh,x0=hx+ox,y0=-m.h+oy,r=p.a*Math.PI/180,L=p.e+8,x1=x0+Math.cos(r)*L,y1=y0+Math.sin(r)*L,bend=4*(1-Math.min(1,p.e/36)),ex=(x0+x1)/2-Math.sin(r)*bend,ey=(y0+y1)/2+Math.cos(r)*bend+2,w=id==='emco'?11:7;
  for(const [dw,c] of [[5,S.edge],[0,white?'#fff':S.sleeve]]){limb(g,x0,y0,ex,ey,w+dw,c);limb(g,ex,ey,x1,y1,w+dw-1,c)}
  if(S.net&&!white){g.fillStyle=S.edge;for(let i=2;i<10;i++)g.fillRect(Math.round(lerp(x0,x1,i/11))+(i%2?-2:1),Math.round(lerp(y0,y1,i/11))+(i%2?1:-1),2,2);limb(g,x0,y0,x0+Math.cos(r)*4,y0+Math.sin(r)*4,13,'#fff4f2');limb(g,lerp(x0,x1,.84),lerp(y0,y1,.84),lerp(x0,x1,.9),lerp(y0,y1,.9),12,'#fff4f2')}
  limb(g,x1,y1,x1+Math.cos(r)*2,y1+Math.sin(r)*2,11,S.edge);limb(g,x1,y1,x1+Math.cos(r)*2,y1+Math.sin(r)*2,7,white?'#fff':S.hand)}
 g.restore()}
/* ---- VFX ---- */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function parts(g,k,u,spread){const m=M[k];m.parts.forEach(([n,px,py],i)=>{const im=I[n],cx=px+im.width/2-m.w/2,cy=py+im.height/2-m.h/2,d=1+out(u)*spread*(1+(i%3)*.25),s=u<.6?1:1-(u-.6)/.4;
 if(s<=0)return;g.save();g.translate(cx*d,cy*d+u*u*(8+i%4*4));g.rotate(Math.sin(u*7+i)*.25+(im.width<30?u*(i%2?2:-2):0));g.scale(s,s);g.drawImage(im,-im.width/2,-im.height/2);g.restore()})}
function drawFx(g,e){const u=e.t/e.life;if(u<0||u>=1)return;g.save();g.imageSmoothingEnabled=false;g.translate(e.x*SS,e.y*SS);
 if(e.kind==='slash'){const m=M[e.k];g.scale(e.dir*e.m,(e.f?-1:1)*e.m);g.rotate(e.r);
  const lala=e.k[0]==='l',cx=lala?0:-m.w*.05,cy=lala?m.h*.3:-m.h*.15,a0=lala?2.6:3.0,span=lala?4.3:-4.9;
  const head=out(Math.min(1,u/.4)),tail=u<.45?0:((u-.45)/.55)**1.5;
  g.save();g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,400,a0+span*tail,a0+span*head,span<0);g.clip();
  g.drawImage(I[e.k],-m.w/2,-m.h/2);if(u<.12){g.globalAlpha=.8;g.drawImage(W[e.k],-m.w/2,-m.h/2)}g.restore();
  if(u>.18){g.globalAlpha=u>.75?(1-u)*4:1;parts(g,e.k,(u-.18)/.82,.35)}}
 else if(e.kind==='hit'){const m=M[e.k],sc=e.m*(u<.12?.45+u/.12*.75:u<.25?1.2-(u-.12)/.13*.2:1+u*.08);g.scale(sc*e.dir,sc);
  const s=u<.55?1:1-(u-.55)/.45;g.save();g.scale(s,.4+.6*s);g.rotate(e.r+u*.15);g.drawImage(u<.1?W[e.k]:I[e.k],-m.w/2,-m.h/2);g.restore();g.globalAlpha=u>.8?(1-u)*5:1;parts(g,e.k,u,.6)}
 else if(e.kind==='ring'){g.strokeStyle=e.c;g.lineWidth=(1-u)*10+1;g.beginPath();g.ellipse(0,0,(10+out(u)*e.m)*SS,(3+out(u)*e.m*.28)*SS,0,0,7);g.stroke()}
 else{g.globalAlpha=1-u*u;g.fillStyle=e.c;const s=Math.max(2,Math.round((1-u)*e.m));g.fillRect((e.vx*e.t)*SS,(e.vy*e.t+90*e.t*e.t)*SS,s,s)}
 g.restore()}

const PRE={emco:'em',lala:'la'},D={"em": [3, 4, 5, 5, 6, 6, 9], "la": [2, 3, 3, 7, 4, 5, 5, 6, 6, 10]};
export const EL_MOVES={};
for(const id of ['emco','lala'])MOVES[id].forEach((m,i)=>{const k=PRE[id]+(i+1),N=MOVES[id].length,last=i===N-1,reach=Math.round(24+m.fx.m*22+Math.min(16,m.h.x*.4));
  EL_MOVES[k]={anim:k,el:id,n:i,dmg:D[PRE[id]][i],kb:last?95:10,ang:last?48:8,lift:0,hit:{x:-2,y:Math.min(-44,m.fx.y-12),w:reach,h:40},t:m.t,chainWindow:.55,lunge:Math.round(Math.max(0,m.h.x)*3),sfx:i%2||last?'punchHeavy':'punch',slide:true,fxp:last?2:1,vis:m};});
let seed2=11;const R=()=>(seed2=(seed2*16807)%2147483647)/2147483647;
export const elMethods={
  elActions(f){const I2=f.in,a=f.act;if(!I2.buf.atk||(a&&!(a.type==='move'&&a.phase===2)))return;delete I2.buf.atk;
    const N=MOVES[f.id].length;f.elStep=this.time-(f.elLast??-9)<2.2?((f.elStep||0)+1)%N:0;f.elLast=this.time;
    const k=PRE[f.id]+(f.elStep+1);this.startMove(f,k);
    if(f.vfxOn||(f.shop&&f.shop.replaceFx))return;const m=EL_MOVES[k],fx=m.vis.fx,n=fx.n||1,[s,ac]=m.t;
    for(let j=0;j<n;j++)this.fx.el.push({kind:'slash',k:f.id+'_slash',x:f.x+f.dir*(fx.x+m.vis.h.x*.45+j*4),y:f.y+fx.y-m.vis.h.y*.5,dir:f.dir,r:fx.r+(j?(j%2?.55:-.45):0),f:(fx.f?1:0)^(j%2),m:fx.m*(1+j*.08)*.8,t:-(s+j*ac/n)+.05,life:.34+i0(m.dmg),f0:f,anim:k});},
  elHitFx(f,m,v,x,y){const id=f.id,big=id==='lala'&&m.n===3,last=m.n===MOVES[id].length-1,add=(o)=>this.fx.el.push(Object.assign({t:0,dir:1,m:1,r:0},o));
    add({kind:'hit',k:id==='emco'?'emco_hit':big?'lala_hit4':'lala_hit',x,y,dir:f.dir,m:big?.8:last?.75:.34+m.dmg*.045,life:big||last?.6:.38,r:R()*.5-.25});
    for(let i=0;i<6+m.dmg;i++){const an=R()*6.28,sp=70*(.4+R());add({kind:'bit',x,y,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp-20,life:.25+R()*.35,m:8,c:ST[id].bits[i%3]})}
    if(big||last){add({kind:'ring',x:v.x,y:v.y,m:46,life:.45,c:ST[id].ring});add({kind:'ring',x,y,m:28,life:.3,c:'#fff'});this.fx.shake=Math.max(this.fx.shake,7);this.freeze=Math.max(this.freeze,.11)}},
};
const i0=(d)=>d*.008;
export const elFxStep=(list,dt)=>list.filter((e)=>{const old=e.t;e.t+=dt;if(old<0&&e.f0&&(!e.f0.act||!e.f0.act.m||e.f0.act.m.anim!==e.anim))return false;return e.t<e.life});
export function drawElFx(g,list){if(!list)return;for(const e of list){if(e.t<0||!I.lala_hit4||!I.lala_hit4.naturalWidth)continue;g.save();g.scale(1/3,1/3);drawFx(g,e);g.restore()}}
export function drawEl(g,id,anim,animT,x,y,dir,o={}){if(!I[id+'_full']||!I[id+'_full'].naturalWidth)return;
  const m=EL_MOVES[anim],air=anim==='jump'||anim==='fall';
  const f={id,x:0,y:air?-1:0,vy:anim==='jump'?-1:air?1:0,dir,clock:animT,t:animT,walk:anim==='walk'||anim==='run'||anim==='dash',move:m&&m.el===id?m.vis:null};
  g.save();g.translate(x+(o.dx||0),y);
  if(anim==='ko'){g.translate(22*dir,-7);g.rotate(-Math.PI/2*dir)}else if(anim==='hurt'||anim==='knockback'){g.rotate(-.16*dir)}else if(anim==='crouch'||anim==='land'||anim==='block'||anim==='shield'){g.scale(1.06,.9)}else if(anim==='stunned'){g.rotate(Math.sin(animT*6)*.07)}
  g.scale(1/3,1/3);if(id==='emco'&&!o.ghost)for(const q of[[-2,0],[2,0],[0,-2]]){g.save();g.translate(q[0],q[1]);drawFighter(g,f,(o.alpha??1)*.3,1);g.restore()}drawFighter(g,f,o.alpha??1);g.restore()}
