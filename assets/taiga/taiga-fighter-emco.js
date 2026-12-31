// EMCO en LALA: handmatige 5-hit J-combo (jab, uppercut, karatetrap, beensveeg, eindstoot), VFX uit de eigen foto's. Gegenereerd; beeld leest alleen de simulatie.
// Emco: slash gekoppeld aan de actie (tijd, positie, hitstop). Toets T = 25% slow-motion + hitbox/anker (niet online).
const SS=3,FL=0,I={},W={},M={"emco": {"w": 58, "h": 150, "hip": 121, "s": 0.099601593625498, "bx": 181, "by": 15, "sh": [26, 65]}, "lala": {"w": 68, "h": 150, "hip": 100, "s": 0.11655011655011654, "bx": 228, "by": 2, "sh": [38, 63]}, "emco_slash": {"w": 240, "h": 149, "parts": [["emco_slash_p0", 171, 8], ["emco_slash_p1", 46, 20], ["emco_slash_p2", 33, 23], ["emco_slash_p3", 16, 55], ["emco_slash_p4", 120, 60], ["emco_slash_p5", 53, 72], ["emco_slash_p6", 59, 84], ["emco_slash_p7", 212, 90], ["emco_slash_p8", 193, 102], ["emco_slash_p9", 184, 115], ["emco_slash_p10", 114, 117], ["emco_slash_p11", 172, 135], ["emco_slash_p12", 153, 136]]}, "emco_hit": {"w": 170, "h": 149, "parts": [["emco_hit_p0", 85, 1], ["emco_hit_p1", 108, 18], ["emco_hit_p2", 68, 25], ["emco_hit_p3", 145, 38], ["emco_hit_p4", 144, 50], ["emco_hit_p5", 22, 52], ["emco_hit_p6", 28, 55], ["emco_hit_p7", 24, 71], ["emco_hit_p8", 0, 74], ["emco_hit_p9", 31, 88], ["emco_hit_p10", 138, 91], ["emco_hit_p11", 130, 112], ["emco_hit_p12", 113, 115], ["emco_hit_p13", 39, 131]]}, "lala_slash": {"w": 250, "h": 145, "parts": [["lala_slash_p0", 129, 0], ["lala_slash_p1", 91, 1], ["lala_slash_p2", 183, 4], ["lala_slash_p3", 148, 11], ["lala_slash_p4", 172, 23], ["lala_slash_p5", 201, 41], ["lala_slash_p6", 210, 50], ["lala_slash_p7", 238, 64], ["lala_slash_p8", 162, 67], ["lala_slash_p9", 67, 71], ["lala_slash_p10", 0, 80], ["lala_slash_p11", 201, 98], ["lala_slash_p12", 227, 110], ["lala_slash_p13", 224, 125]]}, "lala_hit": {"w": 170, "h": 133, "parts": [["lala_hit_p0", 126, 0], ["lala_hit_p1", 87, 2], ["lala_hit_p2", 134, 6], ["lala_hit_p3", 37, 8], ["lala_hit_p4", 153, 37], ["lala_hit_p5", 54, 42], ["lala_hit_p6", 134, 50], ["lala_hit_p7", 0, 52], ["lala_hit_p8", 37, 65], ["lala_hit_p9", 158, 68], ["lala_hit_p10", 138, 71], ["lala_hit_p11", 47, 77], ["lala_hit_p12", 8, 86], ["lala_hit_p13", 139, 88], ["lala_hit_p14", 127, 92], ["lala_hit_p15", 50, 97], ["lala_hit_p16", 74, 97], ["lala_hit_p17", 76, 107], ["lala_hit_p18", 98, 111]]}, "lala_hit4": {"w": 200, "h": 149, "parts": [["lala_hit4_p0", 86, 0], ["lala_hit4_p1", 52, 5], ["lala_hit4_p2", 141, 5], ["lala_hit4_p3", 128, 6], ["lala_hit4_p4", 102, 9], ["lala_hit4_p5", 140, 19], ["lala_hit4_p6", 163, 22], ["lala_hit4_p7", 26, 25], ["lala_hit4_p8", 55, 39], ["lala_hit4_p9", 20, 57], ["lala_hit4_p10", 0, 70], ["lala_hit4_p11", 24, 83], ["lala_hit4_p12", 49, 97], ["lala_hit4_p13", 38, 99]]}};
if(typeof Image!=='undefined')for(const k of ["emco_full", "emco_up", "emco_low", "lala_full", "lala_up", "lala_low", "emco_anim", "lala_anim", "emco_slash", "emco_slash_p0", "emco_slash_p1", "emco_slash_p2", "emco_slash_p3", "emco_slash_p4", "emco_slash_p5", "emco_slash_p6", "emco_slash_p7", "emco_slash_p8", "emco_slash_p9", "emco_slash_p10", "emco_slash_p11", "emco_slash_p12", "emco_hit", "emco_hit_p0", "emco_hit_p1", "emco_hit_p2", "emco_hit_p3", "emco_hit_p4", "emco_hit_p5", "emco_hit_p6", "emco_hit_p7", "emco_hit_p8", "emco_hit_p9", "emco_hit_p10", "emco_hit_p11", "emco_hit_p12", "emco_hit_p13", "lala_slash", "lala_slash_p0", "lala_slash_p1", "lala_slash_p2", "lala_slash_p3", "lala_slash_p4", "lala_slash_p5", "lala_slash_p6", "lala_slash_p7", "lala_slash_p8", "lala_slash_p9", "lala_slash_p10", "lala_slash_p11", "lala_slash_p12", "lala_slash_p13", "lala_hit", "lala_hit_p0", "lala_hit_p1", "lala_hit_p2", "lala_hit_p3", "lala_hit_p4", "lala_hit_p5", "lala_hit_p6", "lala_hit_p7", "lala_hit_p8", "lala_hit_p9", "lala_hit_p10", "lala_hit_p11", "lala_hit_p12", "lala_hit_p13", "lala_hit_p14", "lala_hit_p15", "lala_hit_p16", "lala_hit_p17", "lala_hit_p18", "lala_hit4", "lala_hit4_p0", "lala_hit4_p1", "lala_hit4_p2", "lala_hit4_p3", "lala_hit4_p4", "lala_hit4_p5", "lala_hit4_p6", "lala_hit4_p7", "lala_hit4_p8", "lala_hit4_p9", "lala_hit4_p10", "lala_hit4_p11", "lala_hit4_p12", "lala_hit4_p13"]){const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const g=c.getContext('2d');g.drawImage(i,0,0);g.globalCompositeOperation='source-in';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);W[k]=c};i.src=new URL(`./el-${k}.png`,import.meta.url).href;I[k]=i}
/* frames uit el-*_anim.png: cel 170x180, 15 per rij; rij 0-4 = combo, 5 = lopen, 6 = sprong. a = hand/voet per frame (wereld-px) */
const AN={"emco":{"ox":84.0,"oy":165,"a":[[[0.0,-19.7],[-2.8,-23.7],[-3.7,-25.0],[-3.9,-25.2],[-3.9,-25.3],[4.9,-26.4],[16.4,-27.7],[15.5,-27.5],[15.5,-27.5],[15.5,-27.5],[15.5,-27.5],[10.5,-26.0],[6.0,-24.6],[4.3,-24.0],[4.3,-24.0]],[[4.3,-24.0],[6.7,-15.6],[7.5,-12.7],[7.6,-12.1],[7.6,-12.1],[7.0,-25.9],[6.2,-43.0],[6.3,-41.2],[6.3,-41.2],[1.6,-43.6],[1.6,-43.6],[2.8,-34.9],[3.9,-27.0],[4.3,-24.0],[4.3,-24.0]],[[4.3,-1.7],[5.5,-9.9],[5.9,-12.5],[6.0,-13.0],[6.0,-13.0],[9.6,-14.9],[14.6,-17.6],[14.0,-17.3],[14.0,-17.3],[14.0,-17.3],[14.0,-17.3],[9.7,-10.3],[5.8,-4.0],[4.3,-1.7],[4.3,-1.7]],[[4.3,-1.7],[0.2,-2.6],[-1.1,-2.9],[-1.3,-3.0],[-1.3,-3.0],[6.8,-2.6],[17.9,-1.9],[16.7,-2.0],[16.7,-2.0],[16.0,-5.7],[16.0,-5.7],[10.8,-3.9],[6.1,-2.3],[4.3,-1.7],[4.3,-1.7]],[[4.3,-24.0],[-8.8,-24.3],[-13.0,-24.3],[-13.7,-24.3],[-13.7,-24.3],[1.8,-25.3],[22.6,-24.8],[20.8,-24.9],[20.8,-24.9],[20.8,-24.9],[20.8,-24.9],[13.4,-24.7],[6.8,-24.2],[4.3,-24.0],[1.7,-21.4]]]},"lala":{"ox":89.0,"oy":165,"a":[[[1.3,-21.0],[-1.6,-25.2],[-2.6,-26.6],[-2.7,-26.8],[-2.7,-26.8],[5.8,-28.1],[16.4,-29.6],[15.9,-29.4],[15.9,-29.4],[15.9,-29.4],[15.9,-29.4],[11.4,-27.8],[7.0,-26.2],[5.3,-25.7],[5.3,-25.7]],[[5.3,-25.7],[7.3,-17.6],[7.9,-14.8],[8.0,-14.3],[8.1,-14.3],[7.9,-27.6],[7.7,-44.5],[7.7,-42.6],[7.7,-42.6],[3.1,-45.1],[3.1,-45.1],[4.1,-36.5],[5.0,-28.6],[5.3,-25.7],[5.3,-25.7]],[[6.3,-1.7],[7.5,-9.9],[7.9,-12.5],[8.0,-13.0],[8.0,-13.0],[11.6,-16.6],[16.6,-21.6],[16.0,-21.0],[16.0,-21.0],[16.0,-21.0],[16.0,-21.0],[11.7,-12.3],[7.8,-4.6],[6.3,-1.7],[6.3,-1.7]],[[6.3,-1.7],[2.2,-2.6],[0.9,-2.9],[0.7,-3.0],[0.7,-3.0],[8.2,-2.6],[18.5,-1.9],[17.3,-2.0],[17.3,-2.0],[16.7,-5.7],[16.7,-5.7],[12.0,-3.9],[7.9,-2.3],[6.3,-1.7],[6.3,-1.7]],[[5.3,-25.7],[-7.4,-25.8],[-11.5,-25.8],[-12.2,-25.7],[-12.2,-25.7],[2.8,-27.0],[22.2,-27.0],[21.1,-27.1],[21.1,-27.1],[21.1,-27.1],[21.1,-27.1],[14.1,-26.6],[7.7,-26.0],[5.3,-25.7],[5.3,-25.7]]]}};
const fidx=(v,t)=>{const[s,a,r]=v.t;return t<s?Math.min(5,Math.floor(Math.max(0,t)/s*6)):t<s+a?6+Math.min(2,Math.floor((t-s)/a*3)):9+Math.min(5,Math.floor((t-s-a)/r*6))};
function sheetFrame(g,f,alpha,white){const id=f.id,im=(white?W:I)[id+'_anim'];if(f.hurt||!im||!I[id+'_anim'].naturalWidth)return false;
  let row,col;if(f.move){row=f.move.row;col=row==null?0:fidx(f.move,f.t)}else if(f.walk){row=5;col=Math.floor(f.clock*(f.run?15:10.5)/(2*Math.PI)*8)%8}else if(f.vy){row=6;col=f.vy<0?0:1}
  if(row==null)return false;const m=AN[id];
  g.save();g.globalAlpha=alpha;g.imageSmoothingEnabled=false;g.translate(Math.round(f.x*SS),Math.round(f.y*SS));g.scale(f.dir,1);
  g.drawImage(im,col*170,row*180,170,180,-m.ox,-m.oy,170,180);g.restore();return true}
const anker=(id,v,t)=>{const a=AN[id].a[v.row][fidx(v,t)];return{x:a[0],y:a[1]}};
const P=(o)=>Object.assign({a:80,e:0,g:1,k:null,l:0,x:0,y:0,q:1,s:0},o);
const mv=(n,t,w,h,fx,dmg)=>({n,t,w:P(w),h:P(h),fx,dmg});
const MOVES={emco:[
 mv('Jab',[.09,.09,.13],{a:165,e:12,l:-.08,x:-3},{a:0,e:40,l:.14,x:6},{r:0,m:.5},4),
 mv('Uppercut',[.12,.11,.16],{a:110,e:16,q:.72,l:.22,x:-2},{a:-68,e:40,l:-.14,x:7,y:8,q:1.12},{r:-1.2,m:.65},6),
 mv('Karatetrap',[.12,.12,.16],{a:130,e:14,k:100,g:1.1,l:-.05,x:-3,q:.94},{a:150,e:20,k:-42,g:2,l:-.3,x:6,q:1.02},{r:-.35,m:.65},7),
 mv('Beensveeg',[.13,.12,.17],{a:60,e:18,k:135,g:1.4,q:.7,l:.2,x:-4},{a:160,e:22,k:33,g:2.1,q:.66,l:-.05,x:7},{r:.1,m:.65,sy:.4},6),
 mv('Eindstoot',[.17,.14,.22],{a:178,e:28,l:-.32,x:-12,q:.86},{a:0,e:44,l:.32,x:16,q:1.02},{r:.1,m:.95},11)],
lala:[
 mv('Jab',[.09,.09,.13],{a:160,e:12,l:-.08,x:-3},{a:0,e:38,l:.12,x:6},{r:.1,m:.5},4),
 mv('Uppercut',[.12,.11,.16],{a:100,e:16,q:.74,l:.2},{a:-68,e:40,l:-.14,x:7,y:8,q:1.12},{r:-1.15,m:.65},6),
 mv('Karatetrap',[.12,.12,.16],{a:120,e:16,k:100,l:-.04,q:.94,x:-3},{a:145,e:22,k:-30,g:1.25,l:-.28,x:7},{r:-.3,m:.65},7),
 mv('Beensveeg',[.13,.12,.17],{a:60,e:18,k:130,g:1.2,q:.74,l:.18,x:-4},{a:155,e:24,k:42,g:1.6,q:.68,l:-.04,x:7},{r:.15,m:.65,sy:.4},6),
 mv('Cadeaufinale',[.17,.14,.22],{a:175,e:30,l:-.3,x:-10,q:.84},{a:0,e:44,l:.3,x:15,q:1.02},{r:.12,m:.95},11)]};
const ST={emco:{sleeve:'#422d2b',edge:'#160b0a',hand:'#f7cdb0',leg:'#3a2c2e',ring:'#d9a98c',bits:['#ffefe2','#a8705a','#5a332a']},
 lala:{sleeve:'#d9a18c',edge:'#2a1014',hand:'#ffd9c6',leg:'#e5b09a',ring:'#ff4d6d',bits:['#fff','#ff4d6d','#b3122e'],net:1}};
const lerp=(a,b,u)=>a+(b-a)*u,out=u=>1-(1-u)**3;
function mix(a,b,u){const o={};for(const k in a)o[k]=k==='k'?(a.k==null&&b.k==null?null:lerp(a.k??90,b.k??90,u)):lerp(a[k],b[k],u);return o}
/* Emco zonder aanval: ademen, lopen/rennen, springen, landen (alleen beeld) */
const back=u=>1+2.2*(u-1)**3+1.2*(u-1)**2; // explosief weg, klein beetje doorschieten, terugveren
function calm(f){const t=f.clock;
  if(f.hurt)return P();
  if(f.land)return P({q:1-.2*Math.exp(-t*14)*Math.cos(t*24),l:.05*Math.exp(-t*14)});
  if(f.vy<0)return P({q:t<.06?.88+t/.06*.25:1.04+.09*Math.exp(-(t-.06)*7),l:.07});   // inzakken bij afzet, dan rekken
  if(f.vy)return P({q:1+.06*Math.min(1,t/.2),l:.04});
  if(f.walk){const w=f.run?15:10.5;return P({walk:1,y:Math.abs(Math.sin(t*w))*(f.run?3.2:2.2),q:1-.03*Math.cos(t*w*2),l:(f.run?.17:.1)*Math.min(1,.4+t*5)})}
  return P({q:1+.022*Math.sin(t*2.6),l:.015*Math.sin(t*1.3)})}
/* ---- aanvalsarm van Emco: [elleboog x,y, hand x,y] in sprite-pixels t.o.v. de schouder ---- */
const POCKET=[-9,19,0,26],   // zoals in el-emco_full: hand in de jaszak
 GUARD=[-3,13,13,1],         // vuist klaar voor de borst, tussen twee combo-klappen
 DRAWN=[-17,6,-8,16];        // elleboog omhoog en naar achteren: hand komt uit de zak
const blend=(a,b,u,v=u)=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],v),lerp(a[3],b[3],v)],smooth=u=>u*u*(3-2*u);
function reach(p){const r=p.a*Math.PI/180,L=p.e+8,c=Math.cos(r),sn=Math.sin(r),bend=4*(1-Math.min(1,p.e/36));return[c*L/2-sn*bend,sn*L/2+c*bend+2,c*L,sn*L]}
function armAt(f,p){const m=f.move,[s,a,r]=m.t,t=f.t,d=Math.min(.22*(s+a+r),.75*s);let arm,grip=1;
  if(t<d){const u=Math.max(0,t/d),from=f.from||POCKET;if(t<.008&&!f.from){p.e=0;return p}
    arm=blend(from,DRAWN,out(u),smooth(u));if(!f.from)grip=u}                      // 0-22%: trekken, elleboog gaat voor
  else if(t<s)arm=blend(DRAWN,reach(p),((t-d)/(s-d))**1.5);                       // vanuit de trek naar de uithaal
  else if(t<s+a+.35*r)arm=reach(p);                                               // zwaai + naveren (slash-anker ongewijzigd)
  else{const q=Math.min(1,(t-s-a-.35*r)/(.65*r));if(q>.94){p.e=0;return p}        // terug in de zak
    if(m.last){arm=q<.55?blend(reach(m.h),DRAWN,smooth(q/.55)):blend(DRAWN,POCKET,smooth((q-.55)/.39));grip=q<.55?1:1-(q-.55)/.39}
    else{arm=q<.4?blend(reach(m.h),GUARD,smooth(q/.4)):q<.75?GUARD:blend(GUARD,POCKET,smooth((q-.75)/.19));grip=q<.75?1:1-(q-.75)/.19}}
  p.arm=arm;p.grip=grip;p.e=Math.max(p.e,2);return p}
/* ================= Lala: eigen animatie (alleen beeld; MOVES, schade, hitboxen en timing blijven gelijk) ================= */
/* per move: anti = terugslag, hop = sprongetje, pop = squash bij de klap, tril = trillen bij opladen, slip = doorglijden, slagen = armzwaaien */
const LA=[
 {anti:.14,pop:.05},                              // Jab
 {anti:.3,hop:8,pop:.14},                         // Uppercut
 {anti:.22,pop:.07},                              // Karatetrap
 {anti:.18,pop:.05},                              // Beensveeg
 {anti:.32,pop:.16,tril:1.6}];                    // Cadeaufinale
const clamp01=u=>Math.max(0,Math.min(1,u));
function lalaCalm(f){const t=f.clock;
  if(f.land)return P({q:1-.24*Math.exp(-t*13)*Math.cos(t*22),l:.07*Math.exp(-t*12)});       // diep inveren, dan terugveren
  if(f.vy<0)return P({walk:1,sw:.18,q:t<.07?.84+t/.07*.3:1.04+.1*Math.exp(-(t-.07)*7),l:.08}); // inzakken, uitrekken
  if(f.vy)return P({walk:1,sw:.1,q:1.02+.07*Math.min(1,t/.25),l:.03});
  if(f.walk){const w=f.run?15.5:11,c=Math.cos(t*w);
    return P({walk:1,sw:Math.sin(t*w)*(f.run?.5:.34),lift:c*(f.run?8:4.5),y:Math.abs(c)*(f.run?3.6:2.4),
      q:1-.035*Math.cos(t*w*2),l:(f.run?.2:.1)*Math.min(1,.4+t*5)+.012*Math.sin(t*w*2-.6)})}
  return P({q:1+.024*Math.sin(t*2.5),l:.02*Math.sin(t*1.25)})}                              // ademen en licht wiegen
function lalaPose(f){if(f.hurt){const T=f.T??f.clock,d=Math.exp(-T*9);return P({q:1-.16*d*Math.cos(T*26),l:-.14*d})}const v=f.move;if(!v)return lalaCalm(f);
  const c=LA[MOVES.lala.indexOf(v)],[s,a,r]=v.t,t=f.t,i=P({}),w=v.w,h=v.h;
  /* diepste punt van de terugslag: een stukje weg van de uithaal */
  const deep=Object.assign({},w,{a:w.a+(w.a-h.a)*c.anti*.25,l:w.l-(h.l-w.l)*c.anti,x:w.x-(h.x-w.x)*c.anti*.4,q:w.q-c.anti*.18});
  if(t<s){const u=clamp01(t/s),p=u<.65?mix(f.from||i,w,smooth(u/.65)):mix(w,deep,out((u-.65)/.35));
    if(c.tril)p.x+=Math.sin(t*70)*c.tril*Math.max(0,u-.5)*2;
    p.s=0;return p}
  if(t<s+a){const u=(t-s)/a,p=mix(deep,h,back(Math.min(1,u*3)));
    p.s=h.s*(u*.7+smooth(u)*.3);
    if(c.slagen){const k=[deep.a,h.a,w.a,h.a],b=Math.min(c.slagen-1,Math.floor(u*c.slagen));
      p.a=lerp(k[b],k[b+1],back(Math.min(1,(u*c.slagen-b)*1.8)));p.e=h.e}
    p.y+=(c.hop||0)*Math.sin(Math.PI*u);
    p.q-=c.pop*Math.exp(-(((u-.55)/.2)**2));
    return p}
  const u=clamp01((t-s-a)/r),through=Object.assign({},h,{a:h.a+(h.a-w.a)*.08,l:h.l*1.15,x:h.x*1.04,s:0});
  const p=u<.3?mix(Object.assign({},h,{s:0}),through,out(u/.3)):mix(through,i,smooth((u-.3)/.7));
  const d=Math.sin(u*Math.PI*5)*(1-u)**2;                                                    // uitveren
  p.q+=d*(.035+c.pop*.3);p.l+=d*.055;p.a+=d*10;p.s=0;
  if(c.hop>=8)p.q-=.1*Math.sin(Math.PI*clamp01(u/.22));                                      // neerkomen na de sprong
  if(c.slip){const g=Math.sin(Math.PI*clamp01((u-.1)/.65));p.x+=c.slip*g;p.l-=.2*g}           // sleedash: glijden en remmen
  if(u>.92){p.k=null;p.e=0}
  return p}
/* Gemeten in el-lala_full/up.png (68 breed): muts+beertjes y0-22 · pompon x1-13 y25-37 · rode strik x22-40 y21-38
   gezicht x48-58 y32-47 (blijft stil) · achterhaar x1-28 y40-100 · voorlok x55-65 y58-80 · schouder (38,63) · heup y100 · benen x29-54 */
const LL={muts:22,pompY:40,heup:100,achter:20,voor:56,lokY:56,lokEind:82,strik:[21,21,20,18],beenX:40};
function lalaSway(f){const t=f.clock,v=f.move;
  if(f.hurt){const T=f.T??t,d=Math.exp(-T*6);return[Math.cos(T*30)*3*d,-Math.cos(T*24)*4*d]}
  if(v){const k=t-v.t[0];if(k<0){const u=clamp01(t/v.t[0]);return[-2.5*u,2*u]}
    const d=Math.exp(-k*4.5);return[Math.sin(k*24+.6)*4*d,-Math.cos(k*19)*3.5*d]}
  if(f.land){const d=Math.exp(-t*7);return[Math.sin(t*25)*3.5*d,-Math.cos(t*21)*3.5*d]}
  if(f.vy<0)return[-2.5*Math.exp(-t*3),2.5*Math.exp(-t*3)];
  if(f.vy){const u=Math.min(1,t/.2);return[2*u,-3*u+Math.sin(t*22)*.8*u]}
  if(f.walk){const w=f.run?15.5:11,m=f.run?1.5:1;return[Math.sin(t*w*2-1.1)*1.5*m,(-1.2+Math.sin(t*w*2-2))*1.6*m]}
  return[Math.sin(t*2.5-.9)*1.1+Math.sin(t*24)*2.5*Math.exp(-(t%3.6)*8),Math.sin(t*2.5-1.7)*1.8]}
function lalaArt(g,im,sh,x,y,W0,f){const[kop,lint]=lalaSway(f),t=f.clock,rust=!f.move&&!f.hurt&&!f.vy&&!f.land,
    golf=rust?(f.walk?(f.run?1.8:1.3):.9):0,snel=f.walk?(f.run?15:11):3,{muts,pompY,heup,achter:A,voor:V,lokY,lokEind,strik:[bx,by,bw,bh]}=LL;
  for(let r=0;r<muts;r+=2)g.drawImage(im,0,r,W0,2,x+Math.round(kop*(1-r/muts)),y+r,W0,2);
  for(let r=muts;r<sh;r+=2){const h=Math.min(2,sh-r);let a=0,b=0;
    if(r<pompY)a=lint*.6*Math.sin(Math.PI*(r-muts)/(pompY-muts));                                  // pompon
    else if(r<heup){const u=(r-pompY)/(heup-pompY);a=u*(lint+golf*Math.sin(t*snel-u*4))}           // haar: golf loopt naar de punten
    if(r>=lokY&&r<lokEind)b=Math.sin(Math.PI*(r-lokY)/(lokEind-lokY))*(-lint*.4+golf*.6*Math.sin(t*snel-1.5));
    a=Math.max(-4,Math.min(4,Math.round(a)));b=Math.max(-2,Math.min(3,Math.round(b)));             // uitrekken: geen kieren
    g.drawImage(im,0,r,A,h,x+a,y+r,A-a,h);g.drawImage(im,A,r,V-A,h,x+A,y+r,V-A,h);g.drawImage(im,V,r,W0-V,h,x+V,y+r,W0-V+b,h)}
  const dx=Math.round(Math.max(-1,Math.min(1,kop*.5))),dy=Math.round(Math.max(-1,Math.min(1,lint*.4)));
  if(dx||dy)g.drawImage(im,bx,by,bw,bh,x+bx+dx,y+by+dy,bw,bh)}                                      // rode strik wipt na
function lalaSchouder(v,t,from){const m=M.lala,p=lalaPose({move:v,t,from}),hy=m.hip-m.h,x=m.sh[0]-m.w/2,y=m.sh[1]-m.h-hy,c=Math.cos(p.l),n=Math.sin(p.l);
  let k=1;if(p.s){const z=Math.cos(p.s*Math.PI*2);k=Math.abs(z)<.2?.2*Math.sign(z||1):z}
  return{x:p.x+k*(2-p.q)*(x*c-y*n)/SS,y:-p.y+p.q*(hy+x*n+y*c)/SS}}
/* ankerpunt van Lala's hand (of voet bij een trap), voor de debug-weergave */
function lalaAnchor(v,t,from,geenDraai){if(v.row!=null)return anker('lala',v,t);const m=M.lala,p=lalaPose({move:v,t,from}),hy=m.hip-m.h;let X,Y;if(geenDraai)p.s=0;
  if(p.k!=null){const r=p.k*Math.PI/180,L=(m.h-m.hip-6)*p.g;X=3+Math.cos(r)*L;Y=Math.min(-4,hy+Math.sin(r)*L)}
  else{const A=reach(p),x1=-m.w/2+m.sh[0]+A[2],y1=-m.h+m.sh[1]+A[3]-hy,c=Math.cos(p.l),sn=Math.sin(p.l);X=x1*c-y1*sn;Y=hy+x1*sn+y1*c}
  let sx=1;if(p.s){const c=Math.cos(p.s*Math.PI*2);sx=Math.abs(c)<.2?.2*Math.sign(c||1):c}
  return{x:p.x+sx*(2-p.q)*X/SS,y:-p.y+p.q*Y/SS}}
function pose(f){if(f.id==='lala')return lalaPose(f);const p=posture(f);return f.move&&f.move.fluid?armAt(f,p):p}
function posture(f){const m=f.move;if(!m){const t=f.clock;if(f.id==='emco')return calm(f);if(f.vy||f.y<FL)return P({q:f.vy<0?1.07:.97,l:.06});
  if(f.walk){return P({y:Math.abs(Math.sin(t*11))*2.5,l:.07,walk:1})}return P({q:1+Math.sin(t*3)*.012})}
 const [s,a,r]=m.t,t=f.t,i=P({});if(t<s){const p=mix(i,m.w,out(t/s));if(m.fluid)p.q*=1-.04*Math.sin(Math.PI*t/s);return p}
 if(t<s+a){const u=(t-s)/a,p=mix(m.w,m.h,m.fluid?back(Math.min(1,u*2.6)):out(Math.min(1,u*2.2)));if(m.h.s)p.s=m.h.s*u;
   return p}
 const u=(t-s-a)/r,p=mix(m.h,i,u<.35?0:((u-.35)/.65)**2);p.s=0;
 if(m.fluid){const d=Math.sin(u*Math.PI*4)*(1-u)**2;p.q+=.035*d;p.l+=.04*d;p.a+=8*d} /* naveren */
 return p}
function limb(g,x0,y0,x1,y1,w,c){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/2)+1;g.fillStyle=c;for(let i=0;i<=n;i++)g.fillRect(Math.round(lerp(x0,x1,i/n)-w/2),Math.round(lerp(y0,y1,i/n)-w/2),w,w)}
/* Lala: ronde pixelkwast voor arm, manchet en hand (geen vierkante blokjes) */
function rond(g,x0,y0,x1,y1,w,c){const n=Math.ceil(Math.hypot(x1-x0,y1-y0)/2)+1,R=w/2;g.fillStyle=c;
  for(let i=0;i<=n;i++){const cx=Math.round(lerp(x0,x1,i/n)),cy=Math.round(lerp(y0,y1,i/n));
    for(let r=0;r<w;r++){const d=r+.5-R,h=Math.round(Math.sqrt(Math.max(0,R*R-d*d)));g.fillRect(cx-h,Math.round(cy-R+r),2*h,1)}}}
/* bovenlijf van Emco: oorpunten en sjaaleind bewegen apart (sprite in stroken) */
function art(g,id,im,sh,x,y,f){const W0=M[id].w;
  if(id!=='emco'){lalaArt(g,im,sh,x,y,W0,f);return}
  const t=f.clock,mv=f.move,w=f.run?15:10.5;let ear,sc;
  if(mv){const k=t-mv.t[0];ear=k>0?Math.sin(k*30)*3.5*Math.exp(-k*7):-2*t/mv.t[0];sc=ear*.7}
  else if(f.walk){ear=Math.sin(t*w-.8)*1.8;sc=Math.sin(t*w-1.4)*2.2}
  else if(f.vy||f.land){ear=(f.land?3:2)*Math.exp(-t*6);sc=-2*Math.exp(-t*4)}
  else{ear=Math.sin(t*2.2)*.9+Math.sin(t*26)*3.5*Math.exp(-(t%3.2)*8);sc=Math.sin(t*2.6-1)*1.4}
  const cut=(sx,sy,cw,ch,dx=0,dy=0)=>g.drawImage(im,sx,sy,cw,ch,x+sx+dx,y+sy+dy,cw,ch);
  for(let r=0;r<34;r+=2)cut(0,r,W0,2,Math.round(ear*(1-r/34)));
  cut(0,34,W0,16);cut(18,50,W0-18,32);cut(0,50,18,32,Math.round(sc),Math.round(Math.abs(sc)*-.5));cut(0,82,W0,sh-82)}
function drawFighter(g,f,alpha=1,white=0){if(sheetFrame(g,f,alpha,white))return;
 const id=f.id,m=M[id],S=ST[id],p=pose(f),src=white?W:I;
 g.save();g.globalAlpha=alpha;g.imageSmoothingEnabled=false;g.translate(Math.round((f.x+p.x*f.dir)*SS),Math.round((f.y-p.y)*SS));
 let sx=f.dir;if(p.s){const c=Math.cos(p.s*Math.PI*2);sx*=Math.abs(c)<.2?.2*Math.sign(c||1):c}g.scale(sx*(2-p.q),p.q);
 const hx=-m.w/2,hy=m.hip-m.h,posing=p.e>1||p.k!=null;
 if(!posing&&!p.walk){g.translate(0,hy);g.rotate(p.l);g.translate(0,-hy);art(g,id,src[id+'_full'],m.h,hx,-m.h,f);g.restore();return}
 /* benen */
 const lh=m.h-m.hip;
 if(p.walk&&id==='lala'){for(const [ang,lift,shade,off] of [[-p.sw,Math.max(0,p.lift||0),.92,4],[p.sw,Math.max(0,-(p.lift||0)),1,0]]){g.save();const px=hx+LL.beenX;g.translate(px,hy-lift);g.rotate(ang);g.globalAlpha=alpha*shade;g.drawImage(src[id+'_low'],hx-px-off,0);g.restore()}}
 else if(p.walk){const sw=Math.sin(f.clock*(id!=='emco'?11:f.run?15:10.5))*(id!=='emco'?.28:f.run?.45:.3);for(const [ang,dim] of [[-sw,.72],[sw,1]]){g.save();g.translate(0,hy);g.rotate(ang);g.globalAlpha=alpha*(dim<1?.9:1);g.drawImage(src[id+'_low'],hx-(dim<1?3:0),0);g.restore()}}
 else if(p.k!=null){g.save();g.translate(-5,0);g.scale(.8,1);g.drawImage(src[id+'_low'],hx,hy);g.restore();
  const r=p.k*Math.PI/180,L=(lh-6)*p.g,x1=3+Math.cos(r)*L,y1=Math.min(-4,hy+Math.sin(r)*L);limb(g,3,hy,x1,y1,17,S.edge);limb(g,3,hy,x1,y1,11,white?'#fff':S.leg);
  if(S.net&&!white)for(let i=1;i<9;i++){g.fillStyle=S.edge;g.fillRect(Math.round(lerp(3,x1,i/10))+(i%2?-2:2),Math.round(lerp(hy,y1,i/10)),2,2)}
  g.save();g.translate(x1,y1);g.rotate(r-Math.PI/2);const im=src[id+'_full'],bh=id==='lala'?32:18;g.drawImage(im,0,m.h-bh,m.w,bh,-m.w/2-4,-6,m.w,bh);g.restore()}
 else g.drawImage(src[id+'_low'],hx,hy);
 g.translate(0,hy);g.rotate(p.l);g.translate(0,-hy);art(g,id,src[id+(p.e>1?'_up':'_full')],p.e>1?m.hip+4:m.hip,hx,-m.h,f);
 if(p.e>1){const arm=id==='lala'?rond:limb; const [ox,oy]=m.sh,x0=hx+ox,y0=-m.h+oy,A=p.arm||reach(p),ex=x0+A[0],ey=y0+A[1],x1=x0+A[2],y1=y0+A[3],r=p.arm?Math.atan2(y1-ey,x1-ex):p.a*Math.PI/180,w=id==='emco'?11:7;
  for(const [dw,c] of [[5,S.edge],[0,white?'#fff':S.sleeve]]){arm(g,x0,y0,ex,ey,w+dw,c);arm(g,ex,ey,x1,y1,w+dw-1,c)}
  if(S.net&&!white){g.fillStyle=S.edge;for(let i=2;i<10;i++)g.fillRect(Math.round(lerp(x0,x1,i/11))+(i%2?-2:1),Math.round(lerp(y0,y1,i/11))+(i%2?1:-1),2,2);arm(g,x0,y0,x0+Math.cos(r)*4,y0+Math.sin(r)*4,13,'#fff4f2');arm(g,lerp(x0,x1,.84),lerp(y0,y1,.84),lerp(x0,x1,.9),lerp(y0,y1,.9),12,'#fff4f2')}
  if(!p.arm||p.grip>.2){arm(g,x1,y1,x1+Math.cos(r)*2,y1+Math.sin(r)*2,11,S.edge);arm(g,x1,y1,x1+Math.cos(r)*2,y1+Math.sin(r)*2,7,white?'#fff':S.hand)}} /* in de zak: geen losse hand */
 g.restore()}
/* ---- VFX ---- */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
function parts(g,k,u,spread,wob){const m=M[k];m.parts.forEach(([n,px,py],i)=>{const im=I[n],cx=px+im.width/2-m.w/2,cy=py+im.height/2-m.h/2,d=1+out(u)*spread*(1+(i%3)*.25),s=u<.6?1:1-(u-.6)/.4,nv=wob?Math.sin(u*26-i*.7)*(1-u)**2:0;
 if(s<=0)return;g.save();g.translate(cx*d+nv*5,cy*d+u*u*(8+i%4*4)-nv*4);g.rotate(Math.sin(u*7+i)*.25+nv*.3+(im.width<30?u*(i%2?2:-2):0));g.scale(s,s);g.drawImage(im,-im.width/2,-im.height/2);g.restore()})}
/* Lala: de deeltjes zijn uitgesneden uit de slash. Ze staan vanaf het begin op hun plek en vliegen daarna pas los */
function lalaDeeltjes(g,k,u,wit){const m=M[k],v=Math.max(0,(u-.18)/.82),s=v<.6?1:1-(v-.6)/.4;if(s<=0)return;
  m.parts.forEach(([n,px,py],i)=>{const im=(wit?W:I)[n];if(!im)return;const cx=px+im.width/2-m.w/2,cy=py+im.height/2-m.h/2,d=1+out(v)*.35*(1+(i%3)*.25),w=Math.sin(v*26-i*.7)*(1-v)**2*Math.min(1,v*6);
    g.save();g.translate(cx*d+w*5,cy*d+v*v*(8+i%4*4)-w*4);g.rotate((Math.sin(v*7+i)-Math.sin(i))*.25+w*.3+(im.width<30?v*(i%2?2:-2):0));g.scale(s,s);g.drawImage(im,-im.width/2,-im.height/2);g.restore()})}
function drawFx(g,e){const u=e.t/e.life;if(u<0||u>=1)return;g.save();g.imageSmoothingEnabled=false;g.translate(e.x*SS,e.y*SS);
 if(e.kind==='slash'){const m=M[e.k];g.scale(e.dir*e.m,(e.f?-1:1)*e.m*(e.sy||1));g.rotate(e.r);
  const lala=e.k[0]==='l',cx=lala?0:-m.w*.05,cy=lala?m.h*.3:-m.h*.15,a0=lala?2.6:3.0,span=lala?4.3:-4.9;
  const head=out(Math.min(1,u/.4)),tail=u<.45?0:((u-.45)/.55)**1.5;
  g.save();g.beginPath();g.moveTo(cx,cy);g.arc(cx,cy,400,a0+span*tail,a0+span*head,span<0);g.clip();
  const A=e.fade!=null?Math.max(0,e.fade/FADE):1;g.globalAlpha=A;g.drawImage(I[e.k],-m.w/2,-m.h/2);if(lala&&u<.4)lalaDeeltjes(g,e.k,u);if(u<.12){g.globalAlpha=.8*A;g.drawImage(W[e.k],-m.w/2,-m.h/2);if(lala)lalaDeeltjes(g,e.k,u,true)}g.restore();
  if(lala){if(u>=.4){g.globalAlpha=(u>.75?(1-u)*4:1)*A;lalaDeeltjes(g,e.k,u)}}
  else if(u>.18){g.globalAlpha=(u>.75?(1-u)*4:1)*A;parts(g,e.k,(u-.18)/.82,.35,e.sync)}}
 else if(e.kind==='hit'&&e.lala){const m=M[e.k],sc=e.m*(u<.1?.55+u/.1*.77:u<.24?1.32-(u-.1)/.14*.32:1+(u-.24)*.16),A=u<.55?1:(1-u)/.45;
  g.scale(sc*e.dir,sc);g.save();g.rotate(e.r+out(u)*.18);g.globalAlpha=A;g.drawImage(u<.1?W[e.k]:I[e.k],-m.w/2,-m.h/2);
  if(u>=.1&&u<.7){g.globalCompositeOperation='lighter';g.globalAlpha=.55*(1-u/.7);g.drawImage(I[e.k],-m.w/2,-m.h/2)}g.restore();g.globalAlpha=A;parts(g,e.k,u,.75)}
 else if(e.kind==='hit'){const m=M[e.k],sc=e.m*(u<.12?.45+u/.12*.75:u<.25?1.2-(u-.12)/.13*.2:1+u*.08);g.scale(sc*e.dir,sc);
  const s=u<.55?1:1-(u-.55)/.45;g.save();g.scale(s,.4+.6*s);g.rotate(e.r+u*.15);g.drawImage(u<.1?W[e.k]:I[e.k],-m.w/2,-m.h/2);g.restore();g.globalAlpha=u>.8?(1-u)*5:1;parts(g,e.k,u,.6)}
 else if(e.kind==='ring'){g.strokeStyle=e.c;g.lineWidth=(1-u)*10+1;g.beginPath();g.ellipse(0,0,(10+out(u)*e.m)*SS,(3+out(u)*e.m*.28)*SS,0,0,7);g.stroke()}
 else{g.globalAlpha=1-u*u;g.fillStyle=e.c;const s=Math.max(2,Math.round((1-u)*e.m));g.fillRect((e.vx*e.t)*SS,(e.vy*e.t+90*e.t*e.t)*SS,s,s)}
 g.restore()}

const PRE={emco:'em',lala:'la'};
/* per stap: knockback, hoek, stapje (lunge = beginsnelheid, geen slide) en hitbox */
const SPEC=[
 {kb:10,ang:8, lift:0,  lunge:5,fxp:1,sfx:'punch',     hit:{x:-2,y:-36,w:44,h:20}},
 {kb:10,ang:80,lift:110,lunge:6,fxp:1,sfx:'punchHeavy',hit:{x:-2,y:-60,w:42,h:50}},
 {kb:12,ang:15,lift:0,  lunge:6,fxp:1,sfx:'punch',     hit:{x:-2,y:-42,w:48,h:28}},
 {kb:5, ang:5, lift:0,  lunge:4,fxp:1,sfx:'punch',     hit:{x:-2,y:-16,w:48,h:16},trip:1},
 {kb:95,ang:35,lift:0,  lunge:8,fxp:3,sfx:'punchHeavy',hit:{x:-2,y:-44,w:48,h:36}}];
export const EL_MOVES={};
for(const id of ['emco','lala'])MOVES[id].forEach((m,i)=>{const k=PRE[id]+(i+1);m.last=i===MOVES[id].length-1;
  EL_MOVES[k]={anim:k,el:id,n:i,dmg:m.dmg,...SPEC[i],t:m.t,chainWindow:.55,slide:false,vis:m};});
MOVES.emco.forEach((v)=>v.fluid=1);
for(const id of ['emco','lala'])MOVES[id].forEach((v,i)=>v.row=i);
let seed2=11;const R=()=>(seed2=(seed2*16807)%2147483647)/2147483647;
export const elMethods={
  elActions(f){const I2=f.in,a=f.act;
    /* één druk op J = één klap; de volgende kan na het eerste derde van het herstel, zodat alle drie de fases zichtbaar blijven */
    if(!I2.buf.atk||(a&&!(a.type==='move'&&a.phase===2&&a.t>=a.m.t[0]+a.m.t[1]+a.m.t[2]*.35)))return;delete I2.buf.atk;
    const N=MOVES[f.id].length;f.elStep=this.time-(f.elLast??-9)<1.2?((f.elStep||0)+1)%N:0;f.elLast=this.time;
    const k=PRE[f.id]+(f.elStep+1),from=f.id==='emco'&&a&&a.m&&a.m.vis?pose({move:a.m.vis,t:a.t,from:a.armFrom}).arm:null;const lalaFrom=f.id==='lala'&&a&&a.m&&a.m.vis?lalaPose({move:a.m.vis,t:a.t,from:a.lalaFrom}):null;this.startMove(f,k);
    if(f.id==='lala'){G=this;for(const e of this.fx.el)if(e.f0===f&&e.kind==='slash'&&e.fade==null)e.fade=e.t<0?0:FADE-1e-6; // vorige klap: meteen uitfaden (0,05 s)
      if(f.act&&lalaFrom)f.act.lalaFrom=P({a:lalaFrom.a,e:lalaFrom.e,k:lalaFrom.k,l:lalaFrom.l,x:lalaFrom.x,y:lalaFrom.y,q:lalaFrom.q})} // alleen beeld
    if(f.act&&from)f.act.armFrom=from; // alleen beeld: geen terug-in-de-zak tussen twee combo-klappen
    if(f.vfxOn||(f.shop&&f.shop.replaceFx))return;const m=EL_MOVES[k],fx=m.vis.fx,start=m.t[0]+.02;
    const e={kind:'slash',k:f.id+'_slash',x:f.x,y:f.y,dir:f.dir,r:fx.r,f:0,sy:fx.sy||1,m:fx.m*.8,t:-start,start,end:m.t[0]+m.t[1]-1e-6,life:.3,f0:f,anim:k,sync:true,g:this,act:f.act};
    G=this;follow(e);this.fx.el.push(e)},
  elHitFx(f,m,v,x,y){const id=f.id,last=m.n===MOVES[id].length-1,big=last,sync=true,add=(o)=>this.fx.el.push(Object.assign({t:sync?.03:0,dir:1,m:1,r:0},sync?{sync:true,g:this}:null,o));
    const worp=R()*.5-.25,la=id==='lala';
    add({kind:'hit',lala:la,k:id==='emco'?'emco_hit':last?'lala_hit4':'lala_hit',x,y,dir:f.dir,m:last?(la?1:1.1):.34+m.dmg*.045,life:big||last?.6:.38,r:la?m.vis.fx.r*.7+worp*.3:worp}); // Lala: draait mee met de slagrichting
    for(let i=0;i<6+m.dmg;i++){const an=R()*6.28,sp=70*(.4+R());add({kind:'bit',x,y,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp-20,life:.25+R()*.35,m:8,c:ST[id].bits[i%3]})}
    if(big||last){add({kind:'ring',x:v.x,y:v.y,m:46,life:.45,c:ST[id].ring});add({kind:'ring',x,y,m:28,life:.3,c:'#fff'});this.fx.shake=Math.max(this.fx.shake,9);this.freeze=Math.max(this.freeze,.16)}
    if(m.trip)add({kind:'ring',x:v.x,y:f.y,m:26,life:.3,c:'#c9c2d8'})},
};
/* ---- Emco: slash volgt de actie (alleen beeld; schrijft nooit in de simulatie) ---- */
const FADE=.05,SLOW=.25,RND=Math.random; // online vervangt Math.random tijdens step(): zo herkennen we online
let G=null,DEBUG=false;
if(typeof window!=='undefined')window.addEventListener('keydown',(ev)=>{if(ev.code==='KeyT'&&!ev.repeat&&!/INPUT|TEXTAREA/.test(ev.target?.tagName||''))DEBUG=!DEBUG});
/* hand (of voet bij een trap) t.o.v. de vechter, kijkrichting rechts, in wereldpixels */
function hand(v,t,from){if(v.row!=null)return anker('emco',v,t);const m=M.emco,p=pose({move:v,t,from}),hx=-m.w/2,hy=m.hip-m.h;let X,Y;
  if(p.k!=null){const r=p.k*Math.PI/180,L=(m.h-m.hip-6)*p.g;X=3+Math.cos(r)*L;Y=Math.min(-4,hy+Math.sin(r)*L)}
  else{const A=p.arm||POCKET,x1=hx+m.sh[0]+A[2],y1=-m.h+m.sh[1]+A[3]-hy,c=Math.cos(p.l),sn=Math.sin(p.l);X=x1*c-y1*sn;Y=hy+x1*sn+y1*c}
  return{x:p.x+(2-p.q)*X/SS,y:-p.y+p.q*Y/SS}}
/* de slash zit elke tik precies op de hand (of voet) van de houding op dat moment */
function follow(e){const f=e.f0;if(e.fade!=null)return;
  if(f.act===e.act){const v=e.act.m.vis,t=Math.min(e.end,Math.max(e.act.t,e.start));
    const p=f.id==='lala'?lalaAnchor(v,t,e.act.lalaFrom,true):hand(v,t,e.act.armFrom);e.ox=p.x;e.oy=p.y}
  e.dir=f.dir;e.x=f.x+f.dir*e.ox;e.y=f.y+e.oy}
/* klok en plek gelijkzetten; ook vlak vóór het tekenen, zodat er geen frame achterstand is */
function link(e){const f=e.f0;if(e.fade!=null)return;
  if(f.act===e.act){e.t=e.act.t-e.start;follow(e)}
  else if(f.act)e.fade=e.t<0?0:FADE;                  // nieuwe move: meteen uitfaden
  else follow(e)}
function syncStep(e,dt){const g=e.g,f=e.f0,d=dt*g.timeScale,stop=g.freeze>0;
  if(e.kind!=='slash'){if(!stop)e.t+=d;return e.t<e.life}
  if(e.fade!=null){if(e.t<0)return false;e.fade-=d;return e.fade>0}                       // afgebroken: snel weg, ook tijdens hitstop
  if(f.act===e.act)e.t=e.act.t-e.start;                              // zelfde klok als de pose, dus stil bij hitstop
  else if(!f.act&&e.t>=0&&!(f.hitstun>0||f.stun>0||f.dead)){if(!stop)e.t+=d} // move normaal klaar: uitspelen
  else{if(e.t<0)return false;e.fade=FADE;return true}                // nieuwe move of onderbroken
  follow(e);return e.t<e.life}
function slowmo(){if(!G)return;
  const on=DEBUG&&Math.random===RND&&G.fighters.some((f)=>(f.id==='emco'||f.id==='lala')&&f.act&&f.act.type==='move');
  if(on&&G.timeScale===1)G.timeScale=SLOW;else if(!on&&G.timeScale===SLOW)G.timeScale=1}
export const elFxStep=(list,dt)=>{slowmo();return list.filter((e)=>{if(e.sync)return syncStep(e,dt);
  const old=e.t;e.t+=dt;if(old<0&&e.f0&&(!e.f0.act||!e.f0.act.m||e.f0.act.m.anim!==e.anim))return false;return e.t<e.life})};
function cross(g,x,y,c){g.fillStyle=c;g.fillRect(x-4,y-.5,8,1);g.fillRect(x-.5,y-4,1,8)}
function drawDebug(g,list){if(!DEBUG||!G)return;g.save();g.globalAlpha=1;g.lineWidth=1;g.font='7px monospace';
  for(const f of G.fighters){const a=f.act;if(f.id!=='emco'||!a||a.type!=='move'||!a.m.vis)continue;const h=a.m.hit,on=a.phase===1;
    g.strokeStyle=on?'#ff2020':'#ffd000';g.setLineDash(on?[]:[3,3]);g.strokeRect(f.dir>0?f.x+h.x:f.x-h.x-h.w,f.y+h.y,h.w,h.h);
    const p=hand(a.m.vis,a.t,a.armFrom);cross(g,f.x+f.dir*p.x,f.y+p.y,'#00e5ff');
    g.fillStyle='#fff';g.fillText(`${a.m.anim} t=${a.t.toFixed(2)} ${['uithaal','RAAK','herstel'][a.phase]||''}`,f.x-30,f.y-60)}
  for(const e of list)if(e.sync&&e.kind==='slash'&&e.t>=0)cross(g,e.x,e.y,'#ff40ff');
  for(const f of G.fighters){const a=f.act;if(f.id!=='lala'||!a||a.type!=='move'||!a.m.vis)continue;const h=a.m.hit,on=a.phase===1;
    g.strokeStyle=on?'#ff2020':'#ffd000';g.setLineDash(on?[]:[3,3]);g.strokeRect(f.dir>0?f.x+h.x:f.x-h.x-h.w,f.y+h.y,h.w,h.h);
    const p=lalaAnchor(a.m.vis,a.t,a.lalaFrom);cross(g,f.x+f.dir*p.x,f.y+p.y,'#00e5ff');cross(g,f.x,f.y,'#40ff60');const q=lalaSchouder(a.m.vis,a.t,a.lalaFrom);cross(g,f.x+f.dir*q.x,f.y+q.y,'#ffff00');
    g.fillStyle='#fff';g.fillText(`${a.m.anim} t=${a.t.toFixed(2)} ${['uithaal','RAAK','herstel'][a.phase]||''}`,f.x-30,f.y-60)}
  g.restore()}
export function drawElFx(g,list){if(!list)return;for(const e of list){if(e.sync&&e.kind==='slash')link(e);if(e.t<0||!I.lala_hit4||!I.lala_hit4.naturalWidth)continue;g.save();g.scale(1/3,1/3);drawFx(g,e);g.restore()}drawDebug(g,list)}
const HURT=new WeakMap(); // tijd sinds de laatste klap, zodat elke treffer in een combo opnieuw schokt
function sinceHit(b,t){if(!b)return t;let h=HURT.get(b);if(!h||h.d!==b.damage||t<h.at){h={d:b.damage,at:t};HURT.set(b,h)}return t-h.at}
export function drawEl(g,id,anim,animT,x,y,dir,o={}){if(!I[id+'_full']||!I[id+'_full'].naturalWidth)return;
  const m=EL_MOVES[anim],air=anim==='jump'||anim==='fall';
  const f={id,x:0,y:air?-1:0,vy:anim==='jump'?-1:air?1:0,dir,clock:animT,t:animT,walk:anim==='walk'||anim==='run'||anim==='dash',run:anim==='run'||anim==='dash',land:anim==='land',hurt:anim==='hurt'||anim==='knockback',move:m&&m.el===id?m.vis:null,from:o.body&&o.body.act&&o.body.act.m&&o.body.act.m.anim===anim?o.body.act.armFrom:null};
  if(id==='lala')f.from=o.body&&o.body.act&&o.body.act.m&&o.body.act.m.anim===anim?o.body.act.lalaFrom:null;
  g.save();g.translate(x+(o.dx||0),y);
  if(id==='emco'&&f.hurt){const T=sinceHit(o.body,animT),big=anim==='knockback'?1.35:1;g.translate(Math.cos(T*85)*3*big*Math.exp(-T*12),0);g.rotate(-dir*(.09+.27*Math.exp(-T*6))*big)}
  else if(id==='lala'&&f.hurt){const T=sinceHit(o.body,animT),big=anim==='knockback'?1.35:1,d=Math.exp(-T*10);f.T=T;
    g.translate((Math.cos(T*80)*3.5*d-dir*4*d)*big,0);g.rotate(-dir*(.08+.28*Math.exp(-T*6))*big)}
  else if(f.land&&!(o.body&&o.body.stun>0)){}
  else if(anim==='ko'){g.translate(22*dir,-7);g.rotate(-Math.PI/2*dir)}else if(anim==='hurt'||anim==='knockback'){g.rotate(-.16*dir)}else if(anim==='crouch'||anim==='land'||anim==='block'||anim==='shield'){g.scale(1.06,.9)}else if(anim==='stunned'){g.rotate(Math.sin(animT*6)*.07)}
  g.scale(1/3,1/3);if(id==='emco'&&!o.ghost)for(const q of[[-2,0],[2,0],[0,-2]]){g.save();g.translate(q[0],q[1]);drawFighter(g,f,(o.alpha??1)*.3,1);g.restore()}drawFighter(g,f,o.alpha??1);if(id==='lala'&&f.T<.07)drawFighter(g,f,(o.alpha??1)*.65,1);g.restore()}
