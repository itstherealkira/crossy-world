/* Emco, Lala en Pando voor Taiga's map. Canvas 480x270 (x3). x,y = voeten, dir = 1/-1. VFX leest alleen, verandert nooit de simulatie. */
(()=>{const SS=3,FL=238,{A,M}=window.TAIGA_ASSETS,I={},W={};
const load=Promise.all(Object.entries(A).map(([k,u])=>new Promise(r=>{const i=new Image();i.onload=()=>{I[k]=i;const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);W[k]=c;r()};i.src=u})));
/* pose: a=armhoek (0 vooruit, 90 omlaag), e=armlengte, k=traphoek, l=leunen, x=uitval, y=hoogte, q=squash, s=draai */
const P=(o)=>Object.assign({a:80,e:0,k:null,l:0,x:0,y:0,q:1,s:0},o);
/* move: naam, [startup,active,recovery] s, opzet, slag, slash {r:draai,f:spiegel,m:maat,x,y,n:aantal}, schade */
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
/* ---- wereld ---- */
function world(a='emco',b='lala'){const mk=(id,x,dir)=>({id,x,y:FL,vx:0,vy:0,dir,clock:0,walk:false,move:null,t:0,flash:0,idx:-1,idle:9,queue:false,dmg:0,hits:0});
 const w={p:mk(a,180,1),e:mk(b,300,-1),fx:[],stop:0,shake:0,hist:[],pet:{x:150,y:FL,dir:1,air:false,land:9,walk:0,dust:0},clock:0,shakeOn:true};
 const add=o=>w.fx.push(Object.assign({t:0,dir:1,m:1,r:0},o));
 const burst=(x,y,id,n,sp)=>{for(let i=0;i<n;i++){const an=rnd()*6.28,v=sp*(.4+rnd());add({kind:'bit',x,y,vx:Math.cos(an)*v,vy:Math.sin(an)*v-20,life:.25+rnd()*.35,m:9,c:ST[id].bits[i%3]})}};
 w.attack=(i)=>{const f=w.p;if(f.move){f.queue=true;return}const L=MOVES[f.id];f.idx=i??(f.idle>1.2?0:(f.idx+1)%L.length);f.move=L[f.idx];f.t=0;f.done=0;f.hitDone=false};
 w.jump=()=>{if(w.p.y>=FL&&!w.p.move){w.p.vy=-190}};
 w.step=(dt,inp={})=>{w.clock+=dt;w.shake=Math.max(0,w.shake-dt*14);const p=w.p,e=w.e;
  if(w.stop>0){w.stop-=dt;e.flash=Math.max(0,e.flash-dt);for(const x of w.fx)if(x.kind!=='slash')x.t+=dt;w.fx=w.fx.filter(x=>x.t<x.life);return}
  for(const f of[p,e]){f.clock+=dt;f.flash=Math.max(0,f.flash-dt);f.idle=f.move?0:f.idle+dt;
   if(f===p){const d=p.move?0:(inp.r?1:0)-(inp.l?1:0);p.walk=!!d&&p.y>=FL;if(d){p.dir=d;p.x+=d*75*dt}}
   else{f.x+=f.vx*dt;f.vx*=Math.pow(.002,dt);if(f.x>440){f.x=440;f.vx=0}if(f.x<30){f.x=30;f.vx=0}f.dir=p.x<f.x?-1:1}
   f.vy+=520*dt;f.y+=f.vy*dt;if(f.y>=FL){f.y=FL;f.vy=0}f.x=Math.max(20,Math.min(460,f.x))}
  if(p.move){const m=p.move,[s,a,r]=m.t,fx=m.fx,n=fx.n||1;p.t+=dt;
   while(p.done<n&&p.t>=s+p.done*a/n){const k=p.done++;add({kind:'slash',k:p.id+'_slash',x:p.x+p.dir*(fx.x+m.h.x*.6+k*5),y:p.y+fx.y-m.h.y*.5,dir:p.dir,r:fx.r+(k?(k%2?.55:-.45):0),f:(fx.f?1:0)^(k%2),m:Math.max(.85,fx.m*1.15)*(1+k*.06),life:.3+m.dmg*.006});w.fx[w.fx.length-1].t=w.fx[w.fx.length-1].life*.22;if(m.h.y>10)burst(p.x,p.y,p.id,6,50)}
   if(!p.hitDone&&p.t>=s+a*.35){const reach=30+fx.m*28+m.h.x,d=(e.x-p.x)*p.dir;
    if(d>-10&&d<reach){p.hitDone=true;const hx=e.x-p.dir*6,hy=e.y+Math.max(-40,Math.min(-14,fx.y));const big=p.id==='lala'&&p.idx===3,last=p.idx===MOVES[p.id].length-1;
     add({kind:'hit',k:p.id==='emco'?'emco_hit':big?'lala_hit4':'lala_hit',x:hx,y:hy,dir:p.dir,m:big?1.05:.36+m.dmg*.034,life:big?.62:.4,r:rnd()*.5-.25});
     burst(hx,hy,p.id,6+m.dmg,80);if(big||last){add({kind:'ring',x:e.x,y:FL,m:60,life:.45,c:ST[p.id].ring});add({kind:'ring',x:hx,y:hy,m:38,life:.3,c:'#fff'})}
     w.stop=m.dmg>9||big?.13:.06;w.shake=m.dmg>9||big?4:1.5;e.flash=.045;e.vx=p.dir*(25+m.dmg*9);if(m.dmg>7)e.vy=-10*m.dmg;e.dmg+=m.dmg;p.hits++}}
   if(p.t>=s+a+r){p.move=null;p.idle=0;if(p.queue){p.queue=false;w.attack()}}}
  /* Pando: volgt met vertraging (positiegeheugen), links van de speler, immuun */
  const pet=w.pet;w.hist.push({x:p.x,y:p.y,t:w.clock});while(w.hist.length>1&&w.hist[0].t<w.clock-.22)w.hist.shift();
  const past=w.hist[0],tx=Math.max(12,past.x-27),gap=tx-pet.x;
  if(Math.abs(gap)>170){pet.x=tx;pet.y=past.y;burst(tx,past.y-8,'lala',10,40)}
  const sp=Math.abs(gap)>2?Math.sign(gap)*Math.min(110,Math.abs(gap)*6):0;pet.x+=sp*dt;pet.walk=Math.abs(sp)>8?pet.walk+dt:0;pet.dir=Math.abs(sp)>8?Math.sign(sp):p.dir;
  const was=pet.air;pet.y=past.y;pet.vy=(pet.y-(pet.py??pet.y))/dt;pet.py=pet.y;pet.air=pet.y<FL-.5;pet.land+=dt;if(was&&!pet.air){pet.land=0;burst(pet.x,FL,'lala',6,35)}
  for(const x of w.fx)x.t+=dt;w.fx=w.fx.filter(x=>x.t<x.life)};
 return w}
function drawPet(g,w){const q=w.pet,im=I.pando,H=im.height,W2=im.width,leg=15,t=q.walk*14,walking=q.walk>0&&!q.air;
 let sy=1+Math.sin(w.clock*3.2)*.018,sx=1;if(q.air){sy=q.vy<0?1.14:1.06;sx=.9}else if(q.land<.14){const u=1-q.land/.14;sy=1-.22*u;sx=1+.18*u}
 g.save();g.imageSmoothingEnabled=false;g.translate(Math.round(q.x*SS),Math.round(q.y*SS));g.scale(q.dir*sx,sy);
 const bob=walking?-Math.round(Math.abs(Math.sin(t))*4):0;
 if(walking||q.air){const h=W2/2;[[0,-1],[1,1]].forEach(([i,s])=>{const lift=q.air?5:Math.max(0,Math.sin(t)*s)*6,sw=q.air?(i?4:-4):Math.cos(t)*s*4;g.drawImage(im,i*h,H-leg,h,leg,Math.round(-W2/2+i*h+sw),-leg-Math.round(lift),h,leg)});
  g.drawImage(im,0,0,W2,H-leg+2,-W2/2,-H+bob,W2,H-leg+2)}
 else g.drawImage(im,-W2/2,-H);g.restore()}
function draw(g,w){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,1440,810);const s=w.shakeOn?w.shake:0;g.translate(Math.round(Math.sin(w.clock*97)*s)*SS,Math.round(Math.cos(w.clock*71)*s)*SS);
 const sky=g.createLinearGradient(0,0,0,810);sky.addColorStop(0,'#1b2140');sky.addColorStop(1,'#4b5a80');g.fillStyle=sky;g.fillRect(-20,-20,1480,850);
 g.fillStyle='#e8eef8';for(let i=0;i<70;i++)g.fillRect((i*211+Math.sin(w.clock+i)*14)%1440,(i*97+w.clock*(20+i%5*8))%714,4,4);
 g.fillStyle='#c9d4e8';g.fillRect(-20,FL*SS,1480,200);g.fillStyle='#fff';g.fillRect(-20,FL*SS,1480,9);
 const p=w.p,m=p.move;drawFighter(g,w.e);if(w.e.flash>0)drawFighter(g,w.e,.6,1);
 drawPet(g,w);
 if(m&&m.h.x>=24&&p.t>m.t[0]&&p.t<m.t[0]+m.t[1])for(const k of[2,1])drawFighter(g,{...p,x:p.x-p.dir*k*11},.18*(3-k));
 drawFighter(g,p);for(const x of w.fx)drawFx(g,x);
 g.setTransform(1,0,0,1,0,0);g.font='bold 34px system-ui';g.fillStyle='#fff';g.textAlign='left';g.fillText(p.move?`${p.idx+1}/${MOVES[p.id].length}  ${p.move.n}`:'Druk op J',30,54);g.textAlign='right';g.fillText(`Schade ${w.e.dmg}%`,1410,54)}
function mount(el){el.innerHTML='<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0"></div><canvas width="1440" height="810" style="width:100%;max-width:960px;display:block;touch-action:none" tabindex="0"></canvas><p>J = aanval (volgende move), A/D = lopen, W of spatie = springen</p>';
 const bar=el.firstChild,cv=el.querySelector('canvas'),g=cv.getContext('2d'),inp={};let w=world(),last=0;
 const btn=(t,fn,hold)=>{const b=document.createElement('button');b.textContent=t;if(hold){b.onpointerdown=()=>inp[hold]=true;b.onpointerup=b.onpointerleave=b.onpointercancel=()=>inp[hold]=false}else b.onclick=fn;bar.append(b)};
 btn('Speel Emco',()=>w=world('emco','lala'));btn('Speel Lala',()=>w=world('lala','emco'));btn('◀',0,'l');btn('▶',0,'r');btn('Spring',()=>w.jump());btn('J aanval',()=>w.attack());btn('Schudden aan/uit',()=>w.shakeOn=!w.shakeOn);
 const key=(e,d)=>{if(!cv.offsetParent||/INPUT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase();if(k==='a'||k==='arrowleft')inp.l=d;else if(k==='d'||k==='arrowright')inp.r=d;else if(d&&!e.repeat&&k==='j')w.attack();else if(d&&(k==='w'||k===' ')){w.jump();e.preventDefault()}};
 addEventListener('keydown',e=>key(e,true));addEventListener('keyup',e=>key(e,false));
 load.then(()=>{const loop=t=>{const dt=Math.min(.033,(t-last)/1000||0);last=t;if(!api.paused&&cv.offsetParent){w.step(dt,inp);draw(g,w)}requestAnimationFrame(loop)};requestAnimationFrame(loop)});
 api.debug={get w(){return w},set(a,b){w=world(a,b)},draw:()=>draw(g,w),cv}}
const api=window.TaigaNew={mount,world,draw,drawFighter,drawPet,MOVES,load,paused:false}})();
