'use strict';
const krampus=new Image();
krampus.src='assets/krampus.png';
const bossHP=148,entrance=8*60/140,shotInterval=30/140;
let duel=null;
const arrows=new Set();
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const mix=(from,to,u)=>from+(to-from)*u;
function bossScale(){return min(W/(small?2390:2580),H/1860)}
function sleighScale(){return min(W/(small?1950:2180),H/1160)}
function fightTrack(file){
 song.loop=true;song.src='assets/'+file+'.mp3';song.volume=.67;
 song.play().catch(()=>{})
}
function beginDuel(){
 song.pause();shake=0;arrows.clear();
 duel={time:0,run:0,hp:bossHP,lives:3,base:score,outcome:null,outro:0,inv:0,
  x:.105,y:.54,bx:.808,by:.54,dx:0,dy:0,goal:null,shots:[],orbs:[],bits:[],
  firing:shotInterval*releaseTime/.46,wave:0,next:1.55,hit:0,cast:0,storm:false,phaseTime:0,count:0};
 setMode('play');
 for(const [i,n] of [880,830.61,698.46,523.25,415.3,349.23,261.63,174.61].entries()){
  tone(n,n,.67,.13,'sine',i*entrance/8);
  tone(2*n,2*n,.35,.052,'sine',i*entrance/8)
 }
 burstNoise(3600,110,1.3,.49)
}
function duelMessage(){
 if(mode==='pause')return 'Ausweichen mit Pfeiltasten, WASD oder Ziehen<br>Santa wirft automatisch';
 const d=duel;
 return d.outcome==='win'?'Krampus besiegt!<br>'+fmt(d.base)+' × 10 = '+fmt(score)+' Punkte':'Krampus entwischt!<br>'+fmt(score)+' Punkte gerettet'
}
function resolveDuel(result){
 const d=duel;
 if(d.outcome)return;
 d.outcome=result;d.shots.length=d.orbs.length=0;song.pause();arrows.clear();
 if(result==='win'){
  score=d.base*10;
  shatter(d.bx,d.by,yellow,98);shake=1;
  [349.23,440,523.25,698.46,880,1046.5].forEach((n,i)=>{
   tone(n,n,1.04,.18,'triangle',i*.102);tone(2*n,2*n,.51,.068,'sine',i*.102)
  })
 }else{
  shatter(d.x,d.y,red,45);
  [349.23,311.13,261.63,174.61].forEach((n,i)=>tone(n,n,.62,.148,'triangle',i*.19))
 }
}
function shatter(x,y,col,n){
 const bits=duel.bits;
 for(let i=0;i<n;i++){
  const a=rand(0,PI*2),speed=rand(56,396);
  bits.push({x,y,vx:cos(a)*speed,vy:sin(a)*speed-64,color:i%3===0?white:i%3===1?col:yellow,
   age:0,max:rand(.16,.54),r:rand(3,10),angle:a})
 }
}
function fireVolley(){
 const d=duel,k=d.wave++,big=k%3===2||d.storm&&k%3===1;
 const startX=d.bx-310*bossScale()/W,startY=d.by-285*bossScale()/H;
 const speed=big?.223:d.storm?.38:.31;
 const lifetime=(startX-d.x)/speed;
 const aimY=clamp(d.y,.19,.92);
 // Lock each volley to Santa's position at launch. No tracking after release.
 const pattern=big?[0]:k%3===0?[-.155,0,.155]:[-.085,.085];
 for(const offset of pattern){
  const goal=clamp(aimY+offset,.12,.98);
  d.orbs.push({x:startX,y:startY,from:startY,goal,speed,lifetime,t:0,
   curve:(k%2?1:-1)*(big?.056:.113),big,hp:big?3:1,flash:0,col:big?'#a527f4':offset>0?'#abef10':'#ff158e'})
 }
 d.cast=.35;
 d.next=d.storm?1.52:2.1;
 tone(big?224:462,big?57:147,.32,.115,'triangle');
 burstNoise(1700,290,.24,.14)
}
function duelInput(x,y){
 if(!duel||duel.outcome||mode!=='play')return;
 duel.goal={x:clamp(x,.078,.235),y:clamp(y,.19,.91)}
}
function trackPointer(e){
 if(!duel||mode!=='play'||!e.isPrimary)return;
 const x=e.clientX/innerWidth,y=e.clientY/innerHeight;
 if(e.pointerType==='mouse')duelInput(x,y);
 else if(e.type==='pointerdown'){
  canvas.setPointerCapture(e.pointerId);
  duel.drag={x,y,sx:duel.x,sy:duel.y};
 }else if(duel.drag&&canvas.hasPointerCapture(e.pointerId)){
  const r=duel.drag;
  duelInput(r.sx+x-r.x,r.sy+(y-r.y)*1.45)
 }
}
canvas.addEventListener('pointermove',trackPointer);
canvas.addEventListener('pointerdown',trackPointer);
const motionKeys=['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','KeyA','KeyD'];
document.addEventListener('keydown',e=>{
 if(!duel||mode!=='play'||e.ctrlKey||e.altKey||!motionKeys.includes(e.code))return;
 e.preventDefault();arrows.add(e.code);duel.goal=null
});
document.addEventListener('keyup',e=>arrows.delete(e.code));
window.addEventListener('blur',()=>arrows.clear());
function fly(d,dt){
 const key=(a,b)=>Number(arrows.has(a)||arrows.has(b));
 const vx=d.goal?clamp((d.goal.x-d.x)*14,-.47,.47):.41*(key('ArrowRight','KeyD')-key('ArrowLeft','KeyA'));
 const vy=d.goal?clamp((d.goal.y-d.y)*16,-1.45,1.45):.87*(key('ArrowDown','KeyS')-key('ArrowUp','KeyW'));
 d.dx=mix(d.dx,vx,1-Math.exp(-dt*29));d.dy=mix(d.dy,vy,1-Math.exp(-dt*29));
 d.x=clamp(d.x+d.dx*dt,.078,.235);d.y=clamp(d.y+d.dy*dt,.19,.91)
}
function runDuel(dt){
 // Fixed upper bound prevents tunnelling through ornaments on a slow frame.
 while(dt>0&&mode==='play'){
  const step=min(1/120,dt);fightStep(step);dt-=step
 }
}
function fightStep(dt){
 const d=duel;
 d.time+=dt;
 shake=max(0,shake-dt*3);
 for(const p of d.bits){
  p.age+=dt;p.x+=p.vx*dt/W;p.y+=p.vy*dt/H;p.vy+=dt*520;p.angle+=dt*7
 }
 d.bits=d.bits.filter(p=>p.age<p.max);
 if(d.outcome){
  d.outro+=dt;
  if(d.outro>1.65)end();
  return
 }
 if(d.time<entrance)return;
 if(!d.run)fightTrack('krampus');
 d.run+=dt;d.hit=max(0,d.hit-dt);d.cast=max(0,d.cast-dt);d.inv=max(0,d.inv-dt);
 d.phaseTime+=dt;
 fly(d,dt);
 const bs=bossScale(),ps=sleighScale(),size=min(W/1500,H/900);
 const drift=min(.12,.32-bs*475/H,bs*230/H);
 d.bx=.806+.015*sin(d.run*1.41);
 const orbit=d.run*clamp(2*W/H,.73,1);
 d.by=.545+(.065+drift)*(.74*sin(orbit*1.47)+.26*sin(orbit*2.66));
 d.firing-=dt;d.next-=dt;
 if(d.firing<=0){
  d.firing+=shotInterval;
  d.shots.push({x:d.x+142*ps/W,y:d.y,line:d.y,design:d.count++%6,t:0});
  tone(370,132,.097,.046,'triangle');burstNoise(3350,760,.093,.092)
 }
 if(d.next<=0)fireVolley();
 for(const o of d.orbs){
  o.t+=dt;o.x-=o.speed*dt;o.flash=max(0,o.flash-dt);
  const u=o.t/o.lifetime;
  o.y=mix(o.from,o.goal,u)+o.curve*4*u*(1-u)
 }
 for(const g of d.shots){
  g.t+=dt;g.x+=dt*.86;
  // Santa throws just over the antlers. Aim and collision use the same path.
  const u=min(1,g.t*.86*W/(456*ps));
  g.y=g.line-(124*sin(PI*u)-22*(1-u))*ps/H;
  for(const o of d.orbs){
   if(o.hp<=0||Math.hypot((o.x-g.x)*W,(o.y-g.y)*H)>(o.big?65:41)*size)continue;
   o.hp--;o.flash=.088;g.spent=true;
   shatter(o.x,o.y,o.col,o.hp?5:19);
   tone(o.hp?342:789,135,.128,.109,'triangle');
   if(!o.hp)burstNoise(5200,1100,.23,.29);
   break
  }
  if(g.spent)continue;
  const dx=(g.x-d.bx)*W/bs,dy=(g.y-d.by)*H/bs;
  const body=((dx+32)/307)**2+((dy+196)/275)**2<1;
  const tree=((dx+56)/388)**2+((dy-197)/230)**2<1;
  if(!body&&!tree)continue;
  d.hp--;d.hit=.093;g.spent=true;
  shatter(g.x,g.y,yellow,9);
  tone(174,96,.115,.118,'triangle');
  if(!d.hp){resolveDuel('win');return}
  if(!d.storm&&d.hp<=bossHP/4){
   d.storm=true;d.phaseTime=0;d.next=max(1,d.next);
   fightTrack('krampus-finale');boom();shake=.77
  }
 }
 d.shots=d.shots.filter(g=>!g.spent&&g.x<1.05);
 for(const o of d.orbs){
  if(!o.hp||d.inv>0)continue;
  const dx=(o.x-d.x)*W,dy=(o.y-d.y)*H,rad=(o.big?44:22)*size;
  if((dx/(108*ps+rad))**2+(dy/(57*ps+rad))**2>1)continue;
  o.hp=0;d.lives--;d.inv=1.62;shake=1;boom();shatter(o.x,o.y,red,32);
  if(!d.lives){resolveDuel('loss');return}
 }
 d.orbs=d.orbs.filter(o=>o.hp>0&&o.x>-.11)
}

// Cache transparent strips separately so each can scroll at its own speed.
let nights=[];
function nightLayer(storm){
 const sky=sheet(Math.ceil(W),Math.ceil(H),()=>{
  rect(0,0,W,H,grad(0,storm?'#140928':'#080a58',storm?'#ad38a2':'#177efb',H));
  for(const side of [-1,1]){
   local(side===1?0:W,0,-.24*side,side,1);
   dots(-140,-14,W*.46,188,10,storm?'#ee4fbb69':'#149dff78');done()
  }
 });
 const stars=sheet(1800,900,()=>{
  const rng=seeded(9163);
  for(let i=0;i<165;i++){
   const x=10+rng()*1780,y=rng()*900;
   if(i%11===0)spark(x,y,3+rng()*5);
   else oval(x,y,1+rng(),1+rng(),'#fff9')
  }
 });
 const lights=sheet(1920,265,()=>{
  const rng=seeded(44);
  for(let x=0;x<1920;x+=3){
   const a=x*2*PI/1920,y=194+41*sin(2*a)+21*cos(3*a);
   const length=84+52*rng()+25*cos(7*a);
   rect(x,y-length,3,length,grad(y-length,storm?'#fa72ff00':'#00ffe100',storm?'#ff3aa75c':'#32fedd70',length))
  }
 });
 const moon=sheet(320,320,()=>{
  const rng=seeded(8),r=76;
  const halo=c.createRadialGradient(160,160,r,160,160,160);
  halo.addColorStop(0,storm?'#ff6e9359':'#90edff5a');halo.addColorStop(1,'#ffffff00');
  oval(160,160,160,160,halo);
  oval(160,160,r,r,storm?'#ffcdbe':'#fff9bf');
  for(let i=0;i<14;i++){
   const a=rng()*PI*2,b=rng()*r*.8;
   oval(160+cos(a)*b,160+sin(a)*b,r*.087,r*.064,'#eeaa7844')
  }
 });
 const ridges=[0,1].map(near=>sheet(2160,310,()=>{
  const rng=seeded(921+near);
  const lit=storm?(near?'#502482':'#94419a'):(near?'#235bb2':'#4489d6');
  const dark=storm?(near?'#311654':'#6a3189'):(near?'#15317b':'#2763b6');
  const snow=storm?(near?'#e7b5ff':'#d684c2'):(near?'#bceaff':'#94cfff');
  const count=near?12:9;
  for(let i=0;i<count;i++){
   const x=(i+.18+rng()*.56)*2160/count,h=near?138+rng()*92:206+rng()*98;
   const w=h*(.91+rng()*.45),lean=(rng()-.5)*.49;
   // Repeat edge-crossing shapes on the opposite side of the strip.
   for(const at of [x,x-2160,x+2160]){
    if(at+w<0||at-w>2160)continue;
    local(at,310-h,0,w,h);
    poly([-1,1,0,0,1,1],lit);
    poly([0,0,1,1,lean,1,.08,.51],dark);
    poly([-.33,.33,0,0,.37,.37,.13,.22,.18,.38,-.015,.15,-.09,.28,-.12,.19],snow);
    poly([-.61,.69,-.19,.33,-.45,.66,-.42,.58],dark);
    done()
   }
  }
 }));
 const woods=[0,1].map(near=>sheet(1680,175,()=>{
  const rng=seeded(210+near);
  const col=storm?(near?'#190c3d':'#34145b'):(near?'#091550':'#122e76');
  rect(0,143,1680,32,col);
  const count=near?44:86;
  for(let i=0;i<count;i++){
   const h=near?79+83*rng():58+54*rng(),x=(i+rng()*.6)*1680/count;
   for(const at of [x,x-1680,x+1680]){
    if(at+h*.37<0||at-h*.37>1680)continue;
    local(at,175-h,0,h);
    poly([0,0,.18,.43,.105,.39,.255,.68,.15,.63,.36,1,-.36,1,-.15,.63,-.255,.68,-.105,.39,-.18,.43],col);
    if(near)poly([0,0,-.18,.43,-.04,.31,-.07,.38,.02,.28],storm?'#58337e':'#254691');
    done()
   }
  }
 }));
 return {sky,stars,lights,moon,ridges,woods}
}
function drawPanorama(layer,d,scroll,opacity){
 const {sky,stars,lights,moon,ridges,woods}=layer;
 const lift=(d.y-.54)*48;
 c.globalAlpha=opacity;c.drawImage(sky,0,0,W,H);
 tile(stars,scroll*15);
 c.globalAlpha=opacity*.47;
 tile(lights,scroll*42+670,92+17*sin(d.time*.9));
 c.globalAlpha=opacity;
 tile(lights,scroll*78,14+24*sin(d.time*.64));
 const r=min(160,W*.15);
 c.drawImage(moon,W*.68-175*Math.tanh(scroll/42)-r,H*.232-r-lift*.1,r*2,r*2);
 tile(ridges[0],scroll*116,H-310+24-lift*.32);
 tile(ridges[1],scroll*239,H-310+33-lift*.54);
 tile(woods[0],scroll*426,H-175+21-lift*.73);
 tile(woods[1],scroll*744,H-175+42-lift)
}
function drawNight(d,fade){
 local(0,0);
 // Integrating the speed ramp keeps every layer continuous at the phase change.
 const t=d.storm?d.phaseTime:0;
 const scroll=d.time+.56*(t-1+Math.exp(-t));
 const storm=smooth(t/.65);
 if(storm<1)drawPanorama(nights[0]??=nightLayer(false),d,scroll,fade);
 if(d.storm){
  drawPanorama(nights[1]??=nightLayer(true),d,scroll,storm);
  const flash=t%2.57;
  if(flash<.35){
   c.globalAlpha=.78*(1-flash/.35);
   const x=(.34+.31*sin(Math.floor(t/2.57)*47))*W;
   const points=[x,0,x+72,H*.11,x+24,H*.133,x+124,H*.26,x+83,H*.27,x+142,H*.38];
   poly(points,null,'#ff35c8',11);poly(points,null,white,4)
  }
 }
 c.globalAlpha=fade;
 // Keep the strongest snow trails near the edges, clear of the projectiles.
 for(let i=0;i<86;i++){
  const depth=i%5,speed=158+depth*depth*66;
  const x=((i*397-scroll*speed)%(W+120)+W+120)%(W+120)-100;
  const y=(i*283.71+d.time*(18+depth*5)+9*sin(i+d.time)+12)%H;
  const edge=y<H*.25||y>H*.73;
  const len=(3+depth*depth*(edge?3.5:1.04))*(1+.64*storm);
  if(!depth)oval(x,y,1.8,1.8,'#fffa');
  else poly([x,y,x+len,y-len*.055],null,edge?'#dbffff83':'#ccedff55',1+depth*.39)
 }
 done()
}
function bauble(x,y,r,col,angle,big=false,health=0,flash=0){
 local(x,y,angle,r/32);
 if(big){
  const ring=43+3*sin(clock*16);
  oval(0,0,ring,ring,'#ff135345','#ff2052',4);
  for(let i=0;i<3;i++)rect(-17+i*12,36,9,5,i<health?white:ink,ink,1)
 }
 oval(0,-42,6,8,null,ink,6);oval(0,-42,6,8,null,yellow,2);
 rect(-10,-39,20,12,yellow,ink,3,3);
 oval(0,0,32,32,flash?white:col,ink,5);
 path('M-28 4 Q3 43 28 -4 Q25 28 0 29 Q-23 27 -28 4Z','#2807417a');
 oval(-11,-15,9,6,white);oval(-1,-23,3,3,white);
 if(big){
  for(let i=0;i<6;i++){
   c.rotate(PI/3);
   poly([0,0,0,22],null,white,4);
   poly([-6,12,0,17,6,12],null,white,3)
  }
 }
 done()
}
function drawKrampus(d,entry){
 const dying=d.outcome==='win',k=dying?d.outro:0;
 if(k>1.3)return;
 const t=d.time,spin=d.storm?sin(t*5)*.24:sin(t*2.7)*.043;
 const cast=sin(PI*d.cast/.35),scale=bossScale();
 const tilt=spin-(1-entry)*.68;
 const ax=d.bx*W+(1-entry)*W*.59,ay=d.by*H+(1-entry)*H*.08+scale*(k*k*1140-330*k);
 local(ax,ay,k*3.1,scale);
 if(d.hit>0){c.translate(d.hit*118,0)}
 local(0,124,tilt+.046*cast);
 for(let i=-1;i<2;i++)fire(-70+i*34,320,3.8+.51*i,t*28+i*3,PI+.08*i);
 c.drawImage(krampus,156,673,946,563,-473,-226,946,563);
 const bulbs=[[-305,191],[-191,19],[-52,212],[54,126],[221,136],[277,-11]];
 bulbs.forEach(([x,y],i)=>{
  const a=.38*sin(4*t+i*.78)+tilt;
  poly([x,y-49,x+25*sin(a),y],null,yellow,5);
  bauble(x+25*sin(a),y,42,['#fa048c','#a721ef','#ff1745'][i%3],a)
 });
 if(d.storm){
  oval(0,49,454,140,null,'#ffb20e',6);
  for(let i=0;i<26;i++){
   const a=i*PI/13+t*3.7;
   oval(454*cos(a),49+140*sin(a),10,10,i%3?yellow:white)
  }
 }
 done();
 local(30,29+8*sin(t*4)+cast*14,tilt*.46+cast*.094);
 c.drawImage(krampus,275,0,787,522,-366,-467,787,522);
 const windup=clamp(1-d.next/.48,0,1);
 if(d.next>.01&&!dying){
  const q=.65+.35*windup,big=d.wave%3===2||d.storm&&d.wave%3===1;
  const reload=smooth(1-d.cast/.35);
  bauble(-304-78*sin(reload*PI),mix(84,-286,reload),(big?78:54)*q,big?'#af17ef':'#ff158e',-.19+.12*sin(t*8));
  if(windup>.58)word('!',-396,-387,103,yellow,ink,13)
 }
 done();
 if(d.hit>0)spark(-312,-30,65*d.hit/.093,yellow);
 if(dying){
  for(let i=0;i<5;i++){
   const u=clamp(k*2.1-.24*i,0,1);
   if(u===0||u===1)continue;
   local(212*sin(i*7),235*cos(i*4),k,Math.sin(PI*u));
   burst(0,0,275,226,16,red,ink,7);burst(0,0,224,182,16,yellow);done()
  }
 }
 done()
}
function drawRoundObjects(d){
 const size=min(W/1500,H/900);
 for(const o of d.orbs){
  const x=o.x*W,y=o.y*H,r=size*(o.big?49:24);
  const slope=(o.goal-o.from+4*o.curve*(1-2*o.t/o.lifetime))/o.lifetime;
  local(x,y,Math.atan2(-slope*H,o.speed*W),r/28);
  poly([0,-19,109,0,8,19],'#ff1283');poly([0,-9,91,0,0,8],'#ffb5fd');
  done();
  bauble(x,y,r,o.col,.48+.34*sin(o.t*7),o.big,o.hp,o.flash)
 }
 for(const g of d.shots){
  local(g.x*W,g.y*H,0,size*.9);
  poly([-18,-18,-99,-8,-76,0,-106,12,-14,18],'#ff5000');
  poly([-19,-12,-72,0,-16,11],yellow);
  poly([-17,-7,-51,0,-16,5],white);
  gift(0,0,sin(g.t*12)*.17,.92,g.design);done()
 }
 for(const p of d.bits){
  local(p.x*W,p.y*H,p.angle,size*(1-p.age/p.max));
  spark(0,0,p.r+4,p.color);done()
 }
}
function drawBattleHUD(d){
 const tight=W/H<1.22;
 const s=min(W/1260,H/865);
 local(137*s,58*s,-.073,s);
 poly([-140,-24,-87,-33,-110,-42,154,-38,119,-16,144,-11,106,32,-142,38,-110,16,-131,18,-98,-16],ink);
 word(fmt(d.base),0,1,63,white,null,0,208);
 for(let i=0;i<3;i++){
  local(-71+63*i,73,0,.93);
  path('M0 22 C-51 -7 -19 -43 0 -19 C19 -43 51 -7 0 22Z',d.lives>i?red:'#391047',white,5);
  if(d.lives>i)oval(-13,-12,6,4,white);done()
 }
 poly([-106,108,115,106,96,123,111,135,-99,149,-88,131],yellow,ink,4);
 word('SIEG ×10',0,128,35,ink,null);done();
 const bw=(tight?.58:.45)*W;
 local(W*(tight?.617:.51),tight?max(178*s,81/unit):69*s);
 rect(-bw/2,-25*s,bw,52*s,ink,white,5*s,26*s);
 const bar=bw-54*s,length=bar*d.hp/bossHP;
 if(length)rect(-bw/2+46*s,-17*s,length,36*s,grad(-17*s,'#ff4875','#d50533',36*s),null,0,13*s);
 for(let i=1;i<16;i++)rect(-bw/2+46*s+bar*i/16,-16*s,2*s,34*s,'#13072755');
 local(-bw/2,-2*s,0,s);
 oval(0,0,52,52,ink,white,4);c.clip();c.drawImage(krampus,424,23,409,372,-65,-52,128,113);done();
 word('KRAMPUS',0,1,39*s,white,ink,7*s);done()
}
function drawDuel(){
 const d=duel,u=d.time/entrance,fade=smooth(u*1.72),entry=smooth((u-.24)*1.62);
 if(u<1){
  background(dist,clock);
  drawNight(d,fade);
  local(0,smooth(u*1.32)*H*.46);
  for(const h of houses)drawHouse(h);
  done()
 }else drawNight(d,1);
 local(shake*rand(-9,9),shake*rand(-9,9));
 drawKrampus(d,entry);
 const ps=sleighScale(),f=smooth(u*1.88);
 const px=mix(handX-143*playerScale,d.x*W,f);
 const py=mix(playerY+bob(),d.y*H,f);
 const fall=d.outcome==='loss'?d.outro:0;
 local(px,py+H*fall*fall*.58,clamp(d.dy*.094,-.12,.12)+fall*.68);
 if(d.inv>0&&!fall)c.globalAlpha=.68+.28*cos(clock*23);
 const age=d.run?d.run%shotInterval*.46/shotInterval:Infinity;
 flight(0,0,mix(playerScale,ps,f),clock,age,false,'smash',Math.floor(d.run/shotInterval)%6,d.storm);
 if(d.inv>0&&!fall)oval(0,0,157*ps,92*ps,'#7cfcff40',white,4);
 done();
 drawRoundObjects(d);done();
 if(u<1){
  hud();
  if(u>.17){
   const s=min(W/1430,H/930);
   local(W*.365,H*.307,-.117,s*smooth((u-.17)*7));
   burst(0,0,396,141,20,yellow,ink,7);
   word('BOSS-ALARM!',0,5,85,ink,null);done()
  }
 }else drawBattleHUD(d);
 if((u>.33&&d.run<3.6)&&!d.outcome){
  local(W*.5,H*.861,-.033,min(W/970,H/830));
  c.globalAlpha=clamp(3.6-d.run,0,1);
  word(matchMedia('(pointer:coarse)').matches?'Zum Ausweichen ziehen!':'Pfeiltasten / WASD / Maus',0,0,46);
  word('Santa wirft automatisch!',0,47,37,yellow);done()
 }
 if(d.storm&&d.phaseTime<1.24&&!d.outcome){
  local(.49*W,H*.82,-.09,min(W/980,H/900));word('RIESENKUGELN! 3 TREFFER!',0,0,61,yellow);done()
 }
 if(d.outcome&&mode!=='end'){
  local(W/2,H*.43,-.09,min(W/930,H/840)*smooth(d.outro*4));
  burst(0,0,425,135,18,yellow,ink,8);
  word(d.outcome==='win'?'KRAMPUS K.O.!':'AUSGEKUGELT!',0,0,90,ink,null);done()
 }
}
