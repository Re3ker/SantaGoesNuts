'use strict';
const krampus=new Image();
krampus.src='assets/krampus.png';
const bossHP=444,entrance=8*60/140,shotInterval=30/140;
// Final "HA" onset in the stereo recording, measured from playback start.
const laserWarmup=1.22;
const upgrades={
 heal:{label:'VOLLE HERZEN!',color:'#ff3158',duration:1.35},
 laser:{label:'LASER',color:'#0088fe',duration:5},
 shield:{label:'SCHUTZSCHILD',color:'#04dfff',duration:6},
 triple:{label:'DREIFACHWURF',color:'#bc61ff',duration:7}
};
let duel=null;
// Decode ahead of the fight. Local file previews can play the same clips
// through media elements when the browser disallows file:// fetches.
const battleClips={
 hit:{url:'assets/hit.wav',level:.30},
 laugh:{url:'assets/krampus-laugh.mp3',level:1},
 win:{url:'assets/krampus-win.mp3',level:.68},
 loss:{url:'assets/krampus-loss.mp3',level:.68},
 laser:{url:'assets/santa-laser.wav',level:1,duration:1.846}
};
function preloadBattleClips(){
 for(const clip of Object.values(battleClips)){
  if(location.protocol==='file:')clip.player=new Audio(clip.url);
  else{
   fetch(clip.url).then(r=>r.arrayBuffer()).then(data=>audio.decodeAudioData(data))
    .then(b=>{clip.buffer=b;clip.duration=b.duration}).catch(()=>{clip.player=new Audio(clip.url)})
  }
 }
}
// Separate voices let simultaneous gifts and the finishing hit play out.
// The 39 ms sample fits between laser ticks (62.5 ms).
function playBossHit(beam){
 if(!audio||muted)return;
 const clip=battleClips.hit;
 const level=beam?.17:clip.level;
 if(clip.buffer){
  const src=audio.createBufferSource(),gain=audio.createGain();
  src.buffer=clip.buffer;gain.gain.value=level;
  src.connect(gain);gain.connect(effects);
  // Spread hits arriving on the same frame without delaying later laser ticks.
  const now=audio.currentTime,at=clamp(clip.next||0,now,now+.03);
  src.start(at);clip.next=at+.012
 }else{
  const pool=clip.pool??=[clip.player??new Audio(clip.url)];
  if(pool.length<3&&!pool.some(p=>p.paused))pool.push(new Audio(clip.url));
  const player=pool.find(p=>p.paused)||pool[0];
  setMediaLevel(player,level);player.currentTime=0;player.play().catch(()=>{})
 }
}
function playClip(name,offset=0){
 if(!audio||muted)return;
 const clip=battleClips[name];
 stopClip(clip);
 if(clip.duration&&offset>=clip.duration)return;
 if(clip.buffer){
  const src=audio.createBufferSource(),gain=audio.createGain();
  src.buffer=clip.buffer;gain.gain.value=clip.level;clip.gain=gain.gain;
  src.connect(gain);gain.connect(effects);
  clip.voice=src;src.start(0,offset)
 }else{
  const player=clip.player??=new Audio(clip.url);
  setMediaLevel(player,clip.level);player.currentTime=offset;player.play().catch(()=>{})
 }
}
function stopClip(clip){
 clip.player?.pause();clip.voice?.stop();clip.voice=null;clip.gain=null
}
function stopBattleClips(){
 for(const p of battleClips.hit.pool||[])p.pause();
 for(const clip of Object.values(battleClips))stopClip(clip)
}
function laserAge(d){
 return laserWarmup-d.charge+upgrades.laser.duration-d.powerLeft
}
function mixBattleVoices(d){
 // Let the last syllable cut through even when a bauble hits mid-charge.
 const duck=d.power==='laser'?smooth((battleClips.laser.duration+.16-laserAge(d))/.24):0;
 const volume=mix(d.taunt>0?.34:.67,.26,duck);
 if(abs(mediaLevels.get(song)-volume)>.01)setMediaLevel(song,volume);
 const laugh=battleClips.laugh,level=mix(1,.21,duck);
 if(abs(laugh.level-level)>.01){
  laugh.level=level;
  if(laugh.player)setMediaLevel(laugh.player,level);
  if(laugh.gain)laugh.gain.setTargetAtTime(level,audio.currentTime,.009)
 }
}
function resumeBattleClips(d){
 if(d.power==='laser')playClip('laser',laserAge(d));
 if(d.taunt>0)playClip('laugh',1.32-d.taunt);
 if(d.outcome)playClip(d.outcome,d.outro)
}
const arrows=new Set();
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const mix=(from,to,u)=>from+(to-from)*u;
function bossScale(){return min(W/(small?2390:2580),H/1860)}
function sleighScale(){return min(W/(small?1950:2180),H/1160)}
function fightTrack(file){
 song.loop=true;song.src='assets/'+file+'.mp3';setMediaLevel(song,.67);
 song.play().catch(()=>{})
}
function beginDuel(){
 song.pause();shake=0;arrows.clear();
 duel={time:0,run:0,hp:bossHP,lives:3,base:score,outcome:null,outro:0,inv:0,
  x:.105,y:.54,bx:.808,by:.54,dx:0,dy:0,facing:1,goal:null,shots:[],orbs:[],bits:[],
  pickup:null,pickupDelay:bossTest?1.1:3.7,bag:bossTest?['laser']:[],power:null,powerLeft:0,charge:0,beamTick:0,
  firing:shotInterval*releaseTime/.46,wave:0,next:1.55,hit:0,blink:0,taunt:0,cast:0,storm:false,phaseTime:0,count:0};
 setMode('play');
 for(const [i,n] of [880,830.61,698.46,523.25,415.3,349.23,261.63,174.61].entries()){
  tone(n,n,.67,.13,'sine',i*entrance/8);
  tone(2*n,2*n,.35,.052,'sine',i*entrance/8)
 }
 burstNoise(3600,110,1.3,.49)
}
function duelMessage(){
 if(mode==='pause')return (touchDevice.matches?'Zum Ausweichen ziehen':'Ausweichen mit Pfeiltasten, WASD oder Maus')+'<br>Santa wirft automatisch<br>Power-ups mit dem Schlitten einsammeln!';
 const d=duel;
 return d.outcome==='win'?'Krampus besiegt!<br>'+fmt(d.base)+' × 10 = '+fmt(score)+' Punkte':'Krampus entwischt!<br>'+fmt(score)+' Punkte gerettet'
}
function resolveDuel(result){
 const d=duel;
 if(d.outcome)return;
 stopClip(battleClips.laser);d.charge=0;
 d.outcome=result;d.shots.length=d.orbs.length=0;d.power=d.pickup=null;song.pause();arrows.clear();
 mixBattleVoices(d);
 if(result==='win'){
  score=d.base*10;
  shatter(d.bx,d.by,yellow,98);shake=1;
  d.taunt=0;stopClip(battleClips.laugh)
 }else{
  shatter(d.x,d.y,red,45)
 }
 playClip(result)
}
function shatter(x,y,col,n){
 const bits=duel.bits;
 for(let i=0;i<n;i++){
  const a=rand(0,PI*2),speed=rand(56,396);
  bits.push({x,y,vx:cos(a)*speed,vy:sin(a)*speed-64,color:i%3===0?white:i%3===1?col:yellow,
   age:0,max:rand(.16,.54),r:rand(3,10),angle:a})
 }
}
function releasePickup(d){
 // Draw a shuffled set of four. Save healing for a wound when possible.
 if(!d.bag.length)d.bag=Object.keys(upgrades);
 let choices=d.bag.filter(k=>k!==d.lastDrop&&(k!=='heal'||d.lives<3));
 if(!choices.length)choices=d.bag;
 const kind=choices[Math.floor(Math.random()*choices.length)];
 d.bag.splice(d.bag.indexOf(kind),1);d.lastDrop=kind;
 // Pick a lane away from the sled at launch. Never home in after release.
 const side=d.by>d.y?1:-1,dir=d.x>d.bx?1:-1;
 const y=d.by+side*.16;
 const lane=side>0?rand(max(.57,d.y+.19),.92):rand(.08,min(.43,d.y-.19));
 d.pickup={kind,x:d.bx,y,from:y,lane,dir,age:0};
 tone(523,523,.19,.12,'triangle');tone(784,784,.25,.13,'triangle',.095)
}
function updatePickup(d,dt,realDt=dt){
 // Wind-up is separate from the full five seconds of active beam.
 if(d.charge>0){
  d.chargeElapsed+=realDt;
  const {player,voice}=battleClips.laser;
  // Local media playback can start a few frames late, especially after a seek.
  // Follow its clock, but never let a stalled or blocked clip hold up the game.
  const sync=player&&!voice&&!muted&&!player.paused&&!player.seeking&&
   abs(player.currentTime-d.chargeElapsed)<.18;
  const elapsed=sync?player.currentTime:d.chargeElapsed;
  d.charge=clamp(laserWarmup-elapsed,0,d.charge);
  if(!d.charge){
   shake=max(shake,.61);
   burstNoise(3800,260,.42,.24);tone(168,55,.49,.29,'triangle')
  }
 }else d.powerLeft=max(0,d.powerLeft-dt);
 if(!d.powerLeft)d.power=null;
 const p=d.pickup;
 if(!p){
  d.pickupDelay-=dt;
  if(d.pickupDelay<=0)releasePickup(d);
  return
 }
 p.age+=dt;
 p.x+=dt*(p.dir>0?.096:-.211);
 p.y=mix(p.from,p.lane,smooth(p.age/1.48))+.026*sin(p.age*4.4);
 const size=min(W/1500,H/900),ps=sleighScale();
 const dx=(p.x-d.x)*W,dy=(p.y-d.y)*H;
 if((dx/(112*ps+41*size))**2+(dy/(66*ps+41*size))**2<=1){
  d.power=p.kind;d.powerLeft=upgrades[p.kind].duration;d.beamTick=0;
  if(p.kind==='heal')d.lives=3;
  shatter(p.x,p.y,upgrades[p.kind].color,22);
  if(p.kind==='laser'){
   d.charge=laserWarmup;d.chargeElapsed=0;playClip('laser');
  }else [523,659,784,1047].forEach((f,i)=>tone(f,f,.23,.14,'triangle',i*.053));
  d.pickup=null;d.pickupDelay=rand(7.5,9.5)
 }else if(p.x<-.06||p.x>1.06){
  d.pickup=null;d.pickupDelay=rand(3.6,5.4)
 }
}
function fireVolley(){
 const d=duel,k=d.wave++,big=k%3===2||d.storm&&k%3===1;
 const startX=d.bx-310*bossScale()/W,startY=d.by-285*bossScale()/H;
 const speed=big?.223:d.storm?.38:.31;
 const gap=startX-d.x;
 // Lock each volley to Santa's position at launch. No tracking after release.
 const pattern=big?[0]:k%3===0?[-.155,0,.155]:[-.085,.085];
 for(const offset of pattern){
  const goal=clamp(d.y+offset,.02,.98);
  // Santa can be directly above the throwing hand, or on its right.
  const lifetime=max(abs(gap)/speed,abs(goal-startY)/.9,.12);
  d.orbs.push({x:startX,y:startY,from:startY,goal,speed:gap/lifetime,lifetime,t:0,
   curve:(k%2?1:-1)*(big?.056:.113)*min(1,lifetime),big,hp:big?3:1,flash:0,col:big?'#a527f4':offset>0?'#abef10':'#ff158e'})
 }
 d.cast=.35;
 d.next=d.storm?1.52:2.1;
 tone(big?224:462,big?57:147,.32,.115,'triangle');
 burstNoise(1700,290,.24,.14)
}
// Limit only the visible sled, independent of screen shape and input device.
function flightBounds(){
 const s=sleighScale();
 return {mx:158*s/W,my:105*s/H}
}
function duelInput(x,y){
 if(!duel||duel.outcome||mode!=='play')return;
 const {mx,my}=flightBounds();
 duel.goal={x:clamp(x,mx,1-mx),y:clamp(y,my,1-my)}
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
  duelInput(r.sx+(x-r.x)*1.45,r.sy+(y-r.y)*1.45);
  duel.drag={x,y,sx:duel.goal.x,sy:duel.goal.y}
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
 const vx=d.goal?clamp((d.goal.x-d.x)*14,-1.16,1.16):.65*(key('ArrowRight','KeyD')-key('ArrowLeft','KeyA'));
 const vy=d.goal?clamp((d.goal.y-d.y)*16,-1.45,1.45):.87*(key('ArrowDown','KeyS')-key('ArrowUp','KeyW'));
 d.dx=mix(d.dx,vx,1-Math.exp(-dt*29));d.dy=mix(d.dy,vy,1-Math.exp(-dt*29));
 const {mx,my}=flightBounds();
 d.x=clamp(d.x+d.dx*dt,mx,1-mx);d.y=clamp(d.y+d.dy*dt,my,1-my)
}
function runDuel(dt){
 // Fixed upper bound prevents tunnelling through ornaments on a slow frame.
 while(dt>0&&mode==='play'){
  const step=min(1/120,dt);fightStep(step);dt-=step
 }
}
function hitBoss(d,dir,x,y,beam=false){
 d.hp--;d.hit=.16;d.hitSide=dir;
 if(!d.blink)d.blink=.32;
 shatter(x,y,yellow,beam?4:9);
 playBossHit(beam);
 if(!d.hp){resolveDuel('win');return}
 if(!d.storm&&d.hp<=bossHP/4){
  d.storm=true;d.phaseTime=0;d.next=max(1,d.next);
  fightTrack('krampus-finale');boom();shake=.77
 }
}
// The same two ellipses determine parcel hits and the end of the laser.
const bossShapes=[[-32,-196,307,275],[-56,197,388,230]];
function bossEdge(d,y,dir){
 const s=bossScale(),dy=(y-d.by)*H/s;
 let edge=Infinity;
 for(const [x0,y0,rx,ry] of bossShapes){
  const q=1-((dy-y0)/ry)**2;
  if(q>=0)edge=min(edge,dir*x0-rx*Math.sqrt(q))
 }
 return d.bx+dir*edge*s/W
}
function fireBeam(d,dt,size){
 const dir=d.facing,edge=bossEdge(d,d.y,dir);
 const aligned=Number.isFinite(edge);
 d.beamEnd=aligned?d.x+dir*max(0,(edge-d.x)*dir):dir>0?1:0;
 // A continuous beam clears ornaments up to its first contact with the boss.
 for(const o of d.orbs){
  const r=(o.big?62:39)*size;
  if(o.hp&&abs(o.y-d.y)*H<r&&(o.x-d.x)*W*dir>=-r&&(o.x-d.beamEnd)*W*dir<=r){
   o.hp=0;shatter(o.x,o.y,o.col,14)
  }
 }
 d.beamTick-=dt;
 if(d.beamTick<=0){
  d.beamTick+=1/16;
  tone(245,125,.09,.055,'triangle');
  if(aligned)hitBoss(d,dir,d.beamEnd,d.y,true)
 }
}
function fightStep(realDt){
 const d=duel;
 // Only world time slows down. Santa's call and his hands stay in sync.
 const dt=realDt*(d.charge>0?1-.48*smooth((laserWarmup-d.charge)/.32):1);
 clock+=dt;
 d.time+=dt;
 d.taunt=max(0,d.taunt-realDt);
 d.hit=max(0,d.hit-dt);d.blink=max(0,d.blink-dt);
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
 d.run+=dt;d.cast=max(0,d.cast-dt);d.inv=max(0,d.inv-dt);
 d.phaseTime+=dt;
 fly(d,dt);
 const bs=bossScale(),ps=sleighScale(),size=min(W/1500,H/900);
 const drift=min(.12,.32-bs*475/H,bs*230/H);
 d.bx=.806+.015*sin(d.run*1.41);
 // Leave a dead band wider than Krampus's idle drift to avoid flickering.
 if((d.x-d.bx)*d.facing>.018)d.facing*=-1;
 const orbit=d.run*clamp(2*W/H,.73,1);
 d.by=.545+(.065+drift)*(.74*sin(orbit*1.47)+.26*sin(orbit*2.66));
 updatePickup(d,dt,realDt);
 mixBattleVoices(d);
 d.firing-=dt;d.next-=dt;
 if(d.firing<=0){
  d.firing+=shotInterval;
  if(d.power!=='laser'){
   const design=d.count++%6;
   for(const spread of (d.power==='triple'?[-1,0,1]:[0])){
    d.shots.push({x:d.x+d.facing*142*ps/W,y:d.y,line:d.y,dir:d.facing,spread,design,t:0})
   }
   tone(370,132,.097,.046,'triangle');burstNoise(3350,760,.093,.092)
  }
 }
 if(d.next<=0)fireVolley();
 for(const o of d.orbs){
  o.t+=dt;o.x-=o.speed*dt;o.flash=max(0,o.flash-dt);
  const u=o.t/o.lifetime;
  // Continue along the tangent beyond the locked target, even on vertical shots.
  o.y=mix(o.from,o.goal,u)+o.curve*4*min(u,1)*(1-u)
 }
 if(d.power==='laser'&&!d.charge){
  fireBeam(d,dt,size);
  if(d.outcome)return
 }
 for(const g of d.shots){
  g.t+=dt;g.x+=dt*.86*g.dir;
  // The sleigh is clear in front now, so use a shallow throwing arc.
  const u=min(1,g.t*.86*W/(456*ps));
  g.y=g.line+g.spread*.111*smooth(g.t/.38)-(42*sin(PI*u)-22*(1-u))*ps/H;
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
  if(!bossShapes.some(([x,y,rx,ry])=>((dx-x)/rx)**2+((dy-y)/ry)**2<1))continue;
  g.spent=true;hitBoss(d,g.dir,g.x,g.y);
  if(d.outcome)return
 }
 d.shots=d.shots.filter(g=>!g.spent&&g.x>-.05&&g.x<1.05);
 for(const o of d.orbs){
  if(!o.hp)continue;
  const dx=(o.x-d.x)*W,dy=(o.y-d.y)*H,rad=(o.big?44:22)*size;
  if(d.power==='shield'&&Math.hypot(dx,dy)<172*ps+rad){
   o.hp=0;shatter(o.x,o.y,'#04dfff',16);tone(720,440,.17,.13);continue
  }
  if(d.inv>0)continue;
  if((dx/(108*ps+rad))**2+(dy/(57*ps+rad))**2>1)continue;
  o.hp=0;d.lives--;d.inv=1.62;shake=1;shatter(o.x,o.y,red,32);
  d.taunt=1.32;playClip('laugh');
  if(!d.lives){resolveDuel('loss');return}
  boom()
 }
 d.orbs=d.orbs.filter(o=>o.hp>0&&o.x>-.11&&o.x<1.11&&o.t<o.lifetime+1.6)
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
let hurtSprite;
function drawHurtFace(d){
 // Match the source sprite's coordinates, including the moving head transform.
 local(-641,-467);
 if(d.blink>.19){
  path('M531 177 Q533 160 543 156 L565 184 L558 191 Q540 184 532 186 Z','#933ccb',ink,4);
  path('M578 186 Q596 179 623 163 Q634 184 614 198 Q593 199 578 186Z','#933ccb',ink,4);
  path('M536 169 L551 179 L535 179 M618 176 L597 188 L618 190',null,ink,6)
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
 const pain=d.hit/.16;
 if(pain)c.translate(pain*16*d.hitSide,0);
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
 const chuckle=d.taunt>0?sin(PI*d.taunt/1.32)*sin(d.taunt*24):0;
 local(30,29+8*sin(t*4)+cast*14+14*chuckle,tilt*.46+cast*.094+.048*chuckle+.048*pain*(d.hitSide||0));
 c.drawImage(krampus,275,0,787,522,-366,-467,787,522);
 if(d.hit){
  hurtSprite??=sheet(787,522,()=>{
   c.drawImage(krampus,275,0,787,522,0,0,787,522);
   c.globalCompositeOperation='source-in';rect(0,0,787,522,'#ff1826')
  });
  c.save();c.globalAlpha=.46*pain;c.drawImage(hurtSprite,-366,-467);c.restore();
  drawHurtFace(d)
 }
 const windup=clamp(1-d.next/.48,0,1);
 if(d.next>.01&&!dying){
  const q=.65+.35*windup,big=d.wave%3===2||d.storm&&d.wave%3===1;
  const reload=smooth(1-d.cast/.35);
  bauble(-304-78*sin(reload*PI),mix(84,-286,reload),(big?78:54)*q,big?'#af17ef':'#ff158e',-.19+.12*sin(t*8));
  if(windup>.58)word('!',-396,-387,103,yellow,ink,13)
 }
 done();
 if(d.hit>0)spark(-312*d.hitSide,-30,65*pain,yellow);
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
function powerBadge(kind,x,y,s,t){
 const color=upgrades[kind].color;
 local(x,y,0,s);
 const p=[-28,-48,28,-48,56,0,28,48,-28,48,-56,0];
 poly(p,color,ink,14);poly(p,null,white,6);
 poly([-42,-6,-22,-39,22,-39,34,-18], '#ffffff44');
 if(kind==='heal'){
  path('M0 29 C-68 -11 -21 -45 0 -18 C21 -45 68 -11 0 29Z',white,ink,5);
  rect(-5,-16,10,29,red);rect(-15,-6,30,10,red)
 }else if(kind==='shield'){
  path('M0 -33 Q11 -24 29 -23 Q31 17 0 33 Q-31 17 -29 -23 Q-11 -24 0 -33Z',white,ink,6);
  path('M0 -21 Q9 -15 19 -15 Q19 9 0 21Z','#1381e4')
 }else if(kind==='laser'){
  local(0,0,-.6);
  poly([-30,-8,19,-8,19,8,-30,8],yellow,ink,5);
  poly([-27,0,20,0],null,white,5);
  burst(20,0,21,23,7,yellow,ink,4);spark(20,0,12);done()
 }else word('×3',-1,4,58,white,ink,7,72);
 spark(-29,-36,10+6*sin(8*t));spark(33,32,8+4*cos(8*t));
 done()
}
function drawPickup(d,size){
 const p=d.pickup;
 if(p){
  const x=p.x*W,y=p.y*H,color=upgrades[p.kind].color;
  for(let i=1;i<=5;i++){
   const offset=i*23*size;
   spark(x-p.dir*offset,y+sin(p.age*8+i*2)*18*size,(13-i*1.6)*size,i%2?white:color)
  }
  powerBadge(p.kind,x,y,size*(1.03+.06*sin(p.age*7)),p.age)
 }
}
function drawPower(d,size){
 if(d.power==='laser'&&!d.charge){
  const x=d.x*W,y=d.y*H,end=d.beamEnd*W;
  const start=x+d.facing*min(abs(end-x),170*sleighScale());
  const pulse=sin(d.time*36);
  for(const [w,color] of [[86,'#1658ff70'],[58,'#00baff88'],[39,'#02deff'],[24,white]]){
   poly([start,y,end,y],null,color,(w+pulse*3)*size)
  }
  for(let i=0;i<7;i++){
   const u=(i/7+d.time*1.67)%1;
   oval(mix(start,end,u),y,(7+u*5)*size,(18+u*24)*size,null,'#c7ffffbd',3*size)
  }
  spark(start,y,34*size,'#a4ffff');spark(end,y,(56+7*pulse)*size)
 }
 if(d.power==='shield'){
  const r=172*sleighScale();
  local(d.x*W,d.y*H,d.time*1.6,r/100);
  oval(0,0,100,100,'#03faff27','#0ceaff',9);
  oval(0,0,100,100,null,white,3);
  for(let i=0;i<6;i++){spark(100,0,12);c.rotate(PI/3)}
  done()
 }
}
function drawRoundObjects(d){
 const size=min(W/1500,H/900);
 drawPickup(d,size);
 for(const o of d.orbs){
  const x=o.x*W,y=o.y*H,r=size*(o.big?49:24);
  const slope=(o.goal-o.from+4*o.curve*(1-2*min(1,o.t/o.lifetime)))/o.lifetime;
  local(x,y,Math.atan2(-slope*H,o.speed*W),r/28);
  poly([0,-19,109,0,8,19],'#ff1283');poly([0,-9,91,0,0,8],'#ffb5fd');
  done();
  bauble(x,y,r,o.col,.48+.34*sin(o.t*7),o.big,o.hp,o.flash)
 }
 for(const g of d.shots){
  local(g.x*W,g.y*H,0,g.dir*size*.9,size*.9);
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
 const left=(tight?.327:.285)*W;
 const bw=tight?.58*W:min(.45*W,controlsLeft-left-10/unit);
 local(left+bw/2,tight?max(178*s,81/unit):69*s);
 rect(-bw/2,-25*s,bw,52*s,ink,white,5*s,26*s);
 const bar=bw-54*s,length=bar*d.hp/bossHP;
 if(length)rect(-bw/2+46*s,-17*s,length,36*s,grad(-17*s,'#ff4875','#d50533',36*s),null,0,13*s);
 for(let i=1;i<16;i++)rect(-bw/2+46*s+bar*i/16,-16*s,2*s,34*s,'#13072755');
 local(-bw/2,-2*s,0,s);
 oval(0,0,52,52,ink,white,4);c.clip();c.drawImage(krampus,424,23,409,372,-65,-52,128,113);done();
 word('KRAMPUS',0,1,39*s,white,ink,7*s);
 if(d.power){
  const power=upgrades[d.power],timed=d.power!=='heal';
  local(0,67*s,0,s);
  rect(-149,-26,298,58,ink,white,3,20);
  if(timed)rect(-119,18,238*(d.charge?1-d.charge/laserWarmup:d.powerLeft/power.duration),7,power.color,null,0,3);
  word(d.charge?'AUFLADEN':power.label+(timed?'  '+Math.ceil(d.powerLeft)+' s':''),9,timed?-3:4,36,white,null,0,225);
  powerBadge(d.power,-141,1,.61,d.time);done()
 }
 done()
}
function battleZoom(d){
 if(d.power!=='laser')return 1;
 const focus=d.charge?smooth(1-d.charge/laserWarmup):1-smooth((upgrades.laser.duration-d.powerLeft)/.34);
 return 1+.14*focus
}
function drawDuel(){
 const d=duel,u=d.time/entrance,fade=smooth(u*1.72),entry=smooth((u-.24)*1.62);
 $('controls').classList.toggle('over-sled',mode==='play'&&!d.outcome&&d.x>.67&&d.y<.235);
 // Zoom around the sled so mouse and touch targets stay under the player.
 const zoom=battleZoom(d),zx=d.x*W*(1-zoom),zy=d.y*H*(1-zoom);
 local(zx,zy,0,zoom);
 if(u<1){
  background(dist,clock);
  drawNight(d,fade);
  local(0,smooth(u*1.32)*H*.46);
  for(const h of houses)drawHouse(h);
  done()
 }else drawNight(d,1);
 const shakeX=shake*rand(-9,9),shakeY=shake*rand(-9,9);
 local(shakeX,shakeY);
 drawKrampus(d,entry);
 done();done();
 if(u>=1)drawBattleHUD(d);
 local(zx,zy,0,zoom);
 local(shakeX,shakeY);
 drawPower(d,min(W/1500,H/900));
 const ps=sleighScale(),f=smooth(u*1.88);
 const px=mix(handX-143*playerScale,d.x*W,f);
 const py=mix(playerY+bob(),d.y*H,f);
 const fall=d.outcome==='loss'?d.outro:0;
 local(px,py+H*fall*fall*.58,(d.power==='laser'?0:clamp(d.dy*.094,-.12,.12)*d.facing)+fall*.68,d.facing,1);
 if(d.inv>0&&!fall)c.globalAlpha=.68+.28*cos(clock*23);
 const beam=d.power==='laser';
 const age=beam?Infinity:d.run?d.run%shotInterval*.46/shotInterval:Infinity;
 flight(0,0,mix(playerScale,ps,f),clock,age,beam,'smash',d.count%6,d.storm,d);
 if(d.inv>0&&!fall)oval(0,0,157*ps,92*ps,'#7cfcff40',white,4);
 done();
 drawRoundObjects(d);done();done();
 if(u<1){
  hud();
  if(u>.17){
   const s=min(W/1430,H/930);
   local(W*.365,H*.307,-.117,s*smooth((u-.17)*7));
   burst(0,0,396,141,20,yellow,ink,7);
   word('BOSS-ALARM!',0,5,85,ink,null);done()
  }
 }
 if(u>.33&&d.run<3.6&&!d.lastDrop&&!d.outcome){
  local(W*.5,H*.861,-.033,min(W/970,H/830));
  c.globalAlpha=clamp(3.6-d.run,0,1);
  word(matchMedia('(pointer:coarse)').matches?'Zum Ausweichen ziehen!':'Pfeiltasten / WASD / Maus',0,0,46);
  word('Santa wirft automatisch!',0,47,37,yellow);done()
 }
 if(d.storm&&d.phaseTime<1.24&&!d.outcome){
  local(.49*W,H*.82,-.09,min(W/980,H/900));word('RIESENKUGELN! 3 TREFFER!',0,0,61,yellow);done()
 }
 if(d.pickup&&d.run<6.2){
  local(W*.5,H*.89,-.035,min(W/1060,H/900));
  c.globalAlpha=clamp((6.2-d.run)*2,0,1);
  word('Sechsecke mit dem Schlitten einsammeln!',0,0,43,yellow);done()
 }
 if(d.outcome&&mode!=='end'){
  local(W/2,H*.43,-.09,min(W/930,H/840)*smooth(d.outro*4));
  burst(0,0,425,135,18,yellow,ink,8);
  word(d.outcome==='win'?'KRAMPUS K.O.!':'AUSGEKUGELT!',0,0,90,ink,null);done()
 }
}
