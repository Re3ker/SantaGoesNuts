'use strict';
const $=id=>document.getElementById(id);
const stage=$('stage'),playButton=$('play'),song=$('song'),hint=$('hint');
let mode='home',clock=0,elapsed=0,dist=0,last=0,score=0,combo=0,hits=0,misses=0,peak=0;
let houses=[],fx=[],drops=[],serial=0,shake=0,throwAge=Infinity,target=null,step,playerScale,handX,playerY;
let parcelBag=[],styleBag=[],nextGift=0,lastGift=0,throwStyle='normal';
const bossTest=new URLSearchParams(location.search).get('test')==='boss';
const roundTime=bossTest?2:30,rageTime=5,timeBonus=20;
const recordKey=bossTest?'nuts.test.best':'nuts.best';
if(bossTest)canvas.setAttribute('aria-label',canvas.getAttribute('aria-label').replace('30 Sekunden Startzeit','Bosstest mit 2 Sekunden Startzeit'));
const speedInterval=5,speedSteps=9,baseSpeed=206,speedGain=22;
const reactionWindow=.35;
let limit=roundTime,rageUntil=0,laughBuffer,laughSource;
function raging(){return clock<rageUntil}
function rageLeft(){return clamp(rageUntil-clock,0,rageTime)}
function activateRage(){
 rageUntil=clock+rageTime;
 limit+=timeBonus;
 shake=1;
 fx=fx.filter(p=>p.kind!=='rush');
 if(mode==='finish'){setMode('play');music()}
 burstNoise(450,6700,.65,.49);
 tone(85,39,.63,.53,'triangle');
 playLaugh()
}
// Draw without replacement. Keep the start of each new bag different from the last draw.
function takeVariant(bag,values,previous){
 if(!bag.length)bag.push(...values);
 const choices=bag.map((v,i)=>i).filter(i=>bag[i]!==previous);
 const i=choices.length?choices[Math.floor(Math.random()*choices.length)]:0;
 return bag.splice(i,1)[0]
}
function prepareThrow(){
 lastGift=nextGift;
 nextGift=takeVariant(parcelBag,presents.map((_,i)=>i),lastGift);
 throwStyle=raging()?'smash':takeVariant(styleBag,['normal','normal','normal','lob','lob','smash'],throwStyle)
}
let best=+read(recordKey)||0,muted=read('nuts.mute')==='true',audio,effects,noise,loaded=false;
let cueOutput,cueVoice,cueSample,masterGain,musicGain;
const volumeSlider=$('volume'),volumeToggle=$('volumeToggle');
let volume=clamp(Math.round(+read('nuts.volume'))||100,1,100);
const mediaLevels=new Map([[song,.67]]);
const fmt=n=>n.toLocaleString('de-DE');
function read(key){try{return localStorage.getItem(key)}catch{return null}}
function save(key,v){try{localStorage.setItem(key,v)}catch{}}
function portrait(){return innerWidth<=innerHeight}
const touchDevice=matchMedia('(pointer:coarse)');
async function landscapeFullscreen(){
 try{
  if(!document.fullscreenElement&&document.fullscreenEnabled)await document.documentElement.requestFullscreen();
  if(touchDevice.matches&&screen.orientation?.lock)await screen.orientation.lock('landscape')
 }catch{
  // The orientation screen stays available for browsers without lock support.
  $('rotate').hidden=true
 }
}
function resize(){
 if(portrait()){
  if(mode==='play')pauseGame();
  song.pause();
  return
 }
 const oldStep=step,oldHand=handX;
 const w=innerWidth,h=innerHeight;
 unit=min(h/900,w/790);ratio=min(devicePixelRatio||1,2,2520/w)*unit;
 W=w/unit;H=h/unit;small=w/h<1.09;
 canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
 ctx.setTransform(ratio,0,0,ratio,0,0);ctx.lineJoin=ctx.lineCap='round';
 scenery();
 nights=[];
 step=clamp(W/5.6,241,342);
 playerScale=min(1.09,W*.386/690)*(small?1.39:1);
 handX=W*(small?.28:.26);playerY=H*(small?.33:.285);
 if(mode==='home')resetHouses();
 else {
  // Retain the timing and relative positions of the targets on rotation.
  for(const h of houses){
   h.x=dist+handX+(h.x-dist-oldHand)*step/oldStep;
   h.art=cottage(h.color,h.id)
  }
  for(const a of drops){a.x=handX;a.y=playerY+34*playerScale}
  extend();
 }
 layout()
}
function uiSize(){return min(W/1410,H/905)}
let controlsLeft;
function layout(){
 if(portrait())return;
 if(mode==='play')controlsLeft=$('controls').getBoundingClientRect().left/unit;
 const home=mode==='home';
 let size=home?(small?min(1.08,W/890,H/1240):uiSize()):min(W/880,H/880);
 const x=home&&!small?W*.724:W*.5;
 const y=home?(small?H*.355:H*.515):H*.503;
 stage.style.setProperty('--size',(size*56*unit)+'px');
 stage.style.setProperty('--x',x*unit+'px');stage.style.setProperty('--y',y*unit+'px')
}
// Keep the mix (including voice ducking) independent of the user's volume.
function setMediaLevel(player,level){
 mediaLevels.set(player,level);
 player.muted=muted;
 if(player===song&&musicGain)musicGain.gain.value=level;
 else player.volume=level*volume/100
}
function soundUI(){
 const value=muted?0:volume;
 for(const [player,level] of mediaLevels)setMediaLevel(player,level);
 if(masterGain)masterGain.gain.setTargetAtTime(value/100,audio.currentTime,.006);
 volumeSlider.value=value;
 volumeSlider.style.setProperty('--level',value+'%');
 volumeSlider.setAttribute('aria-valuetext',value+' Prozent');
 $('volumeValue').textContent=value+'%';
 $('sound').classList.toggle('toggled',muted);
 $('sound').setAttribute('aria-label',muted?'Ton einschalten':'Ton ausschalten')
}
function unlock(){
 if(!audio&&window.AudioContext){
  audio=new AudioContext({latencyHint:'interactive'});
  preloadBattleClips();
  masterGain=audio.createGain();masterGain.gain.value=muted?0:volume/100;
  masterGain.connect(audio.destination);
  effects=audio.createGain();
  cueOutput=audio.createGain();
  cueOutput.connect(masterGain);
  // Some mobile browsers ignore HTMLMediaElement.volume.
  if(song.volume===1&&audio.createMediaElementSource&&location.protocol!=='file:'){
   musicGain=audio.createGain();musicGain.gain.value=mediaLevels.get(song);
   audio.createMediaElementSource(song).connect(musicGain);musicGain.connect(masterGain)
  }
  const limiter=audio.createDynamicsCompressor();
  limiter.threshold.value=-9;limiter.knee.value=5;limiter.ratio.value=8;
  limiter.attack.value=.002;limiter.release.value=.086;
  effects.connect(limiter);limiter.connect(masterGain);
  noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate);
  const samples=noise.getChannelData(0);
  for(let i=0;i<samples.length;i++)samples[i]=rand(-1,1)
 }
 if(audio?.state==='suspended')audio.resume().catch(()=>{});
}
function music(){
 if(duel){
  if(duel.run&&!duel.outcome)song.play().catch(()=>{});
  return
 }
 setMediaLevel(song,.67);
 // Track length is independent of the round timer and Rage bonuses.
 const trackLength=Number.isFinite(song.duration)?song.duration:60;
 const position=elapsed<trackLength?elapsed:15+(elapsed-trackLength)%(trackLength-15);
 if(song.readyState && Math.abs(song.currentTime-position)>.055)song.currentTime=position;
 song.play().catch(()=>{})
}
// In overtime return to the first drop, skipping the quiet opening.
song.addEventListener('ended',()=>{
 if(!duel&&mode==='play'&&limit>elapsed+.15){
  song.currentTime=15;song.play().catch(()=>{})
 }
});
// Three pitched "ho" syllables. A burst of air excites the same vowel
// resonances as the glottal pulses, then the vowel closes towards an "oo".
function santaLaugh(){
 const sr=audio.sampleRate,buffer=audio.createBuffer(1,Math.ceil(sr*1.52),sr);
 const out=buffer.getChannelData(0),rng=seeded(254);
 for(const [offset,duration,pitch] of [[0,.38,145],[.337,.335,178],[.63,.65,207]]){
  const filters=[[540,94,1],[925,110,.63],[2460,180,.12],[3330,240,.044]];
  const state=filters.map(()=>[0,0]);
  let phase=0;
  for(let i=0;i<duration*sr;i++){
   const t=i/sr,u=t/duration;
   const f=pitch*(.71+.39*sin(PI*min(1,u*2.15))-.27*u+.026*sin(42*t));
   phase=(phase+f/sr)%1;
   const voice=clamp((t-.038)*52,0,1);
   const pulse=phase<.61?sin(2*PI*phase/.61):0;
   const src=pulse*voice+(rng()-.5)*(1.08-voice);
   let sample=0;
   for(let j=0;j<filters.length;j++){
    const [freq,width,amp]=filters[j],r=Math.exp(-PI*width/sr);
    const omega=2*PI*freq*(1-.28*u*u)/sr;
    const v=2*r*cos(omega)*state[j][0]-r*r*state[j][1]+src*(1-r)*sin(omega);
    state[j][1]=state[j][0];state[j][0]=v;sample+=amp*v
   }
   out[Math.round(offset*sr)+i]+=sample*min(1,t/.024)*(1-u**2)**2
  }
 }
 let top=0;
 for(let i=0;i<out.length;i++){
  if(i>=Math.round(sr*.129))out[i]+=.19*out[i-Math.round(sr*.129)];
  top=max(top,abs(out[i]))
 }
 for(let i=0;i<out.length;i++)out[i]=.53*Math.tanh(2.4*out[i]/top);
 return buffer
}
function playLaugh(offset=0){
 if(!audio||offset>=1.52)return;
 laughBuffer??=santaLaugh();
 laughSource=audio.createBufferSource();
 laughSource.buffer=laughBuffer;laughSource.connect(effects);
 laughSource.start(0,offset)
}
function tone(f,to,d,vol,kind='sine',delay=0){
 if(!audio||muted)return;
 const t=audio.currentTime+delay,osc=audio.createOscillator(),gain=audio.createGain();
 osc.type=kind;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(to,t+d);
 gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(vol,t+.008);gain.gain.exponentialRampToValueAtTime(.0001,t+d);
 osc.connect(gain);gain.connect(effects);osc.start(t);osc.stop(t+d+.02)
}
function burstNoise(from,to,d,vol,delay=0,pan=0){
 if(!audio||muted)return;
 const t=audio.currentTime+delay,src=audio.createBufferSource(),filter=audio.createBiquadFilter();
 const gain=audio.createGain(),stereo=audio.createStereoPanner();
 src.buffer=noise;filter.type='bandpass';filter.Q.value=.78;
 filter.frequency.setValueAtTime(from,t);filter.frequency.exponentialRampToValueAtTime(to,t+d);
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(vol,t+.004);
 gain.gain.exponentialRampToValueAtTime(.0001,t+d);stereo.pan.value=pan;
 src.connect(filter);filter.connect(gain);gain.connect(stereo);stereo.connect(effects);
 src.start(t,rand(0,.15));src.stop(t+d)
}
// One soft mallet strike. The upper modes die away before the wooden body.
function makeCue(){
 const sr=audio.sampleRate,buffer=audio.createBuffer(1,Math.ceil(sr*.16),sr);
 const out=buffer.getChannelData(0),rng=seeded(71);
 let tap=0;
 for(let i=0;i<out.length;i++){
  const t=i/sr;
  tap+=.24*(rng()-.5-tap);
  const body=.225*sin(2*PI*349.23*t)*Math.exp(-t*35)
            +.116*sin(2*PI*523.25*t)*Math.exp(-t*48);
  const strike=.104*sin(2*PI*980*t)*Math.exp(-t*119)+.39*tap*Math.exp(-t*190);
  out[i]=(body+strike)*min(1,t/.002)*min(1,(.16-t)/.018)
 }
 return buffer
}
function readySound(){
 const t=audio.currentTime;
 cueSample??=makeCue();
 cueVoice=audio.createBufferSource();
 cueVoice.buffer=cueSample;cueVoice.connect(cueOutput);
 effects.gain.cancelScheduledValues(t);
 effects.gain.setTargetAtTime(.38,t,.004);
 effects.gain.setTargetAtTime(1,t+.095,.024);
 cueVoice.start(t)
}
function tossSound(style){
 if(style==='smash'){
  tone(134,330,.106,.2,'triangle');
  burstNoise(6100,410,.225,.58,.103);
  tone(735,71,.188,.29,'triangle',.115);
  return
 }
 if(style==='lob'){
  tone(420,1090,.32,.115,'sine',.043);
  tone(1090,330,.36,.092,'sine',.352);
  burstNoise(1800,6800,.31,.23,.08);
  return
 }
 burstNoise(3900,400,.23,.33);
 tone(395,970,.105,.15,'triangle');
 tone(780,239,.27,.11,'sine',.071)
}
function hitSound(gold){
 // Short box impact, then a pitched reward on the F-major scale.
 tone(225,63,.205,.48,'triangle');
 burstNoise(3400,630,.113,.52);
 const f=[523.25,587.33,659.26,698.46,784,880,932.33,1046.5,1174.66,1318.51][combo-1];
 const notes=gold?[698.46,880,1046.5,1396.91]:[f,f*1.5];
 notes.forEach((v,i)=>{
  const delay=.028+i*.055;
  tone(v,v,gold?.55:.32,.163,'sine',delay);
  tone(v*2.005,v*2,.124,.048,'sine',delay)
 })
}
function boom(){
 tone(247,42,.265,.65,'triangle');
 tone(92,34,.68,.46,'sine',.035);
 burstNoise(5500,890,.175,.84);
 burstNoise(1050,143,.71,.85,.025);
 for(let i=0;i<6;i++){
  const d=.105+i*.061+rand(0,.027),f=rand(260,620);
  tone(f,f*.51,.113,.145-i*.014,'triangle',d);
  burstNoise(f*5,f*1.8,.107,.33-i*.032,d,i%2?.62:-.62)
 }
}
function setMode(m){
 closeVolume();
 dirty=true;mode=m;stage.dataset.mode=m;layout();
 playButton.querySelector('span').textContent=m==='pause'?'Weiter':m==='end'?'Nochmal':'Spielen';
 $('message').innerHTML=m==='end'?hits+' Treffer · '+misses+' verfehlt · Kombo ×'+peak+'<br>Rekord '+fmt(best):m==='pause'?'Beim Pfeil oder Signalton abwerfen!':'';
 if(duel&&(m==='end'||m==='pause'))$('message').innerHTML=duelMessage()+(m==='end'?'<br>Rekord '+fmt(best):'');
 hint.textContent=bossTest?'Bosstest · 2 Sekunden · Laser zuerst':touchDevice.matches?'Zum Abwerfen tippen':'Leertaste oder Klick zum Abwerfen';
 document.activeElement?.blur()
}
function start(){
 if(!loaded||portrait())return;
 if(mode==='home'&&touchDevice.matches)landscapeFullscreen();
 unlock();
 if(mode==='pause'){
  setMode('play');music();
  if(duel)resumeBattleClips(duel);
  else if(raging())playLaugh(rageTime-rageLeft());
  last=performance.now();return
 }
 if(duel){stopBattleClips();song.loop=false;song.src='assets/sleigh-bounce.mp3';duel=null}
 clock=elapsed=dist=score=hits=misses=combo=peak=shake=0;throwAge=Infinity;fx=[];drops=[];
 limit=roundTime;rageUntil=0;target=null;
 nextGift=lastGift=0;parcelBag=presents.map((_,i)=>i).slice(1);
 throwStyle='normal';styleBag=['normal','lob','smash'];
 setMode('play');resetHouses();last=performance.now();
 song.currentTime=0;music()
}
function pauseGame(){
 if(mode==='play'){song.pause();arrows.clear();laughSource?.stop();cueVoice?.stop();stopBattleClips();setMode('pause')}
 else if(mode==='pause')start()
}
function end(){
 song.pause();best=max(best,score);save(recordKey,best);setMode('end');
}
function newHouse(x){
 const id=serial++,rng=seeded(id*1371+41);
 return {id,x,color:id%6,level:.634+rng()*.098,offset:(rng()-.5)*.33,
  gold:id>2&&id%7===4,art:cottage(id%6,id),broken:0,hit:false}
}
function resetHouses(){
 serial=0;houses=[];
 // Keep the first playable roof a fixed distance ahead on every screen.
 const origin=mode==='home'?W*.322:handX+398+step;
 const first=mode==='home'?-2:Math.min(-4,Math.floor(-origin/step));
 for(let i=first;i<Math.ceil(W/step)+3;i++){
 const h=newHouse(origin+step*i);
 // The roof already below Santa should be past its drop window.
 if(mode!=='home'&&i===-2)h.offset=-.15;
 if(mode!=='home'&&i===-1)h.offset=-.05;
 if(mode==='home'&&i===0){h.offset=0;h.level=.666;h.color=0;h.art=cottage(0,0)}
 houses.push(h)
 }
}
function extend(){
 while(houses.length&&houses[0].x-dist<-step*1.35)houses.shift();
 while(houses.at(-1).x-dist<W+step)houses.push(newHouse(houses.at(-1).x+step))
}
function roof(h){return h.level*H}
function cx(h){return h.x+h.offset*step}
function speedLevel(t){return min(speedSteps,Math.floor(t/speedInterval))}
function travel(t){
 // Integrate all completed speed increases, including any crossed in flight.
 const n=speedLevel(t);
 return baseSpeed*t+speedGain*n*(t-speedInterval*(n+1)/2)
}
function bob(t=clock){return 10*sin(t*3.47)+6*sin(t*1.85)}
function ready(a){
 // Never prompt a new throw too late to react before the countdown ends.
 return mode==='play'&&!duel&&throwAge>=releaseTime&&a?.ok&&!a.h.inFlight&&!a.h.hit&&!a.h.broken
  &&(a.h.openedAt!==undefined||limit-elapsed>=reactionWindow)
}
function aim(){
 const y=playerY+bob()+34*playerScale;
 let choice=null;
 for(const h of houses){
 const duration=.62*Math.sqrt((roof(h)-y)/(.34*H));
 const dx=handX+duration*104+travel(clock+duration)-dist;
 const err=dx-(cx(h)-dist);
 // Keep a signalled chimney available long enough for an audio-only response.
 const held=clock-h.openedAt<reactionWindow&&!h.inFlight&&!h.hit&&!h.broken;
 if(!held&&abs(dx-(h.x-dist))>step*.6)continue;
 const speed=baseSpeed+speedGain*speedLevel(clock+duration);
 const tolerance=max(min(56,step*.195),speed*reactionWindow/2);
 const candidate={h,duration,err,y,ok:held||abs(err)<=tolerance,dx};
 if(held)return candidate;
 if(!choice||abs(err)<abs(choice.err))choice=candidate
 }
 return choice
}
function drop(){
 if(mode!=='play'||duel||throwAge<releaseTime)return;
 const a=aim();
 if(!a||a.h.broken||a.h.hit||a.h.inFlight)return;
 a.h.inFlight=true;
 throwAge=0;prepareThrow();
 // Aim is locked before the style is chosen. Only the flight time and path change.
 const duration=a.duration*({normal:1,smash:.56,lob:1.19}[throwStyle]);
 drops.push({...a,duration,style:throwStyle,design:lastGift,x:handX,age:0,time:clock,rage:raging()});
 tossSound(throwStyle)
}
function explode(h,win,frenzy){
 const x=cx(h),y=roof(h);
 for(let i=0;i<(win?23:60)*(frenzy?2:1);i++){
 const angle=rand(-1.3,1.3),v=rand(110,win?475:775)*(frenzy?1.32:1);
 fx.push({kind:win?'star':i%4?'paper':'brick',x:x+rand(-23,23),y:y+(win?0:67),
 vx:v*sin(angle),vy:-v*cos(angle),life:rand(.48,1.15),age:0,r:rand(0,6),size:rand(6,15),
 color:[yellow,red,'#5aff83','#ff6cff','#00e6ff',white][i%6]})
 }
}
function impact(a){
 const h=a.h;
 h.inFlight=false;
 if(a.ok&&combo===9)activateRage();
 const frenzy=a.rage||raging();
 if(frenzy){
  shake=max(shake,.84);
  fx.push({kind:'nova',age:0,life:.46,x:cx(h),y:roof(h)});
  tone(108,43,.36,.48,'sine');burstNoise(3100,225,.31,.54)
 }
 if(a.style==='smash'){
  shake=max(shake,.52);
  tone(168,42,.23,.46,'triangle');
  burstNoise(2600,260,.18,.51);
  fx.push({kind:'shock',x:cx(h)+(a.ok?0:a.err),y:roof(h),age:0,life:.27})
 }
 if(a.ok){
 h.hit=true;h.when=clock;hits++;combo=min(10,combo+1);peak=max(peak,combo);
 const points=(h.gold?500:100)*combo*(frenzy?2:1);score+=points;
 fx.push({kind:'score',x:cx(h),y:roof(h)-29,label:'+'+fmt(points),life:.86,age:0,frenzy});
 explode(h,true,frenzy);
 hitSound(h.gold)
 }else{
 combo=0;misses++;h.broken=.001;shake=1;
 explode(h,false,frenzy);boom();
 fx.push({kind:'boom',x:h.x,y:roof(h)+7,life:.69,age:0,frenzy})
 }
}
function update(dt){
 if(mode==='pause'||mode==='end')return;
 if(duel){runDuel(dt);return}
 clock+=dt;
 if(mode==='home')return;
 const prev=elapsed;elapsed=min(limit,elapsed+dt);
 dist=travel(clock);extend();
 if(speedLevel(prev)<speedLevel(elapsed)&&elapsed<limit&&!raging()){
  fx.push({kind:'rush',age:0,life:.84})
 }
 if(elapsed>=limit)mode='finish',stage.dataset.mode='finish';
 throwAge+=dt;shake=max(0,shake-dt*3);
 houses.forEach(h=>{if(h.broken)h.broken+=dt});
 for(const p of fx){
 p.age+=dt;
 if(p.vy!==undefined){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*1140;p.r+=dt*7}
 }
 fx=fx.filter(p=>p.age<p.life);
 for(const a of drops){
 a.age+=dt;
 if(a.age>=a.duration)impact(a)
 }
 drops=drops.filter(a=>a.age<a.duration);
 target=aim();
 if(ready(target)){
  target.h.openedAt??=clock;
  if(!target.h.signalled&&!muted&&audio?.state==='running'&&limit-elapsed>=reactionWindow){
   target.h.openedAt=clock;
   target.h.signalled=true;
   readySound()
  }
 }
 if(mode==='finish'&&!drops.length)beginDuel()
}
function drawHouse(h,focus=false){
 const x=h.x-dist,y=roof(h),zoom=step/290;
 if(x<-step||x>W+step)return;
 local(x,y,0,zoom);
 const height=max(570,(H-y)/zoom+12);
 function wall(){
  for(let wy=552;wy<height;wy+=114){
   c.drawImage(h.art,0,h.art.height*318/570,h.art.width,h.art.height*114/570,-158,wy,316,114)
  }
 }
 if(h.broken){
 let t=h.broken;
 if(t<1.1)for(const side of [-1,1]){
 local(side*(t*194+68),112-310*t+1050*t*t,side*t*3.25);
 const w=h.art.width/2;
 c.drawImage(h.art,side===1?w:0,0,w,h.art.height,-79,-112,158,570);done()
 }
 }else{
 wall();
 const dx=h.offset*290;
 chimney(dx,0,h.gold,focus,h.hit,clock-(h.when||0));
 c.drawImage(h.art,-158,0,316,570);
 if(focus){
 local(dx,-55+sin(clock*13)*6,0,1.05);
 poly([-29,-15,-11,-15,0,-3,11,-15,29,-15,0,17],yellow,ink,5);done()
 }else if(h.gold&&!h.hit){
 for(let i=0;i<3;i++)spark(dx+sin(i*4+clock)*49,-25+cos(i*4+clock)*20,9,yellow)
 }
 }
 done()
}
function drawFX(){
 for(const p of fx){
 const u=p.age/p.life;
 local(p.x===undefined?W*.5:p.x-dist,p.y??H*.46,p.r||0);
 c.globalAlpha=min(1,(1-u)*5);
 if(p.kind==='star')spark(0,0,p.size*(1-u),p.color===white?white:yellow);
 if(p.kind==='nova'){
  const radius=(1-(1-u)**3)*185;
  c.globalAlpha=1-u;
  burst(0,0,radius,radius*.74,19,'#ff401e',ink,4);
  burst(0,0,radius*.86,radius*.65,19,yellow,null,0);
  burst(0,0,radius*.59,radius*.45,15,white,null,0);
  oval(0,0,radius*1.1,radius*.56,null,white,8*(1-u))
 }
 if(p.kind==='shock'){
  oval(0,0,12+132*u,6+42*u,null,white,10*(1-u));
  for(let i=0;i<9;i++){
   local(0,0,i*PI/9-PI*.96,1+u);
   poly([26+31*u,-5,84+17*u,0,26+31*u,5],yellow,ink,2);done()
  }
 }
 if(p.kind==='paper')rect(-5,-9,10,19,p.color,ink,2);
 if(p.kind==='brick'){rect(-15,-8,30,16,'#ff5539',ink,3);poly([-13,-4,12,-4],null,'#ff988a',2)}
 if(p.kind==='boom')blast(0,-95*u,-.15,min(1,u*7)*(.98+.09*sin(u*13))*(p.frenzy?1.38:1),'KRAWUMM!');
 if(p.kind==='score')word(p.label,0,-145*u,(p.frenzy?88:71)+15*sin(min(1,u*5)*PI),p.frenzy?white:yellow);
 if(p.kind==='rush'&&!raging()){
  local(W*.24,-H*.17-u*25,-.08,min(1,u*9)*min(1,W/1420));
  word('TEMPO +',0,0,55,yellow);done()
 }
 done()
 }
}
function hud(){
 const s=min(1.22,W/1280,H/840);
 local(23*s,26*s,-.067,s);
 poly([-14,18,26,10,11,0,276,6,245,21,298,19,238,42,269,51,221,68,3,83,19,59,-22,64,3,41,-16,48,8,21],ink);
 word(fmt(score),123,42,73,white,null,0,215);
 poly([18,78,228,71,206,81,240,83,219,94,221,111,12,120,23,105,6,104],yellow);
 word('KOMBO ×'+combo,121,99,36,ink,null,0);done();
 const seconds=Math.ceil(limit-elapsed);
 local(W/2,72*s,0,s*(seconds<=10?1+.047*cos(elapsed*PI*2):1));
 rect(-16,-65,32,24,yellow,ink,5,6);
 rect(-86,-42,172,78,red,ink,6,37);
 poly([-55,-30,-24,-35,0,-32,-53,-26],white);
 word(String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0'),0,2,55,seconds<=10?yellow:white,ink,6);
 if(rageLeft()>rageTime-2){
  c.globalAlpha=min(1,(rageLeft()-rageTime+2)*3);
  word('+'+timeBonus+' SEK.',0,78,56,yellow,ink,9)
 }
 done();
 if(elapsed<4.2&&!hits&&!misses){
 local(W*.56,H*.495,-.04,min(1,W/1080));
 c.globalAlpha=clamp(4.2-elapsed,0,1);
 word(muted?'Beim gelben Pfeil abwerfen!':'Beim Pfeil oder Signalton abwerfen!',0,0,43,ink,white,8);done()
 }
}

function home(){
 const s=small?min(W/860,H/1200):uiSize();
 const f=small?min(W*.00104,H/1060):min(W/1570,H/877);
 const x=small?W*.212:W*.165,y=(small?.528:.294)*H+bob();
 const h=houses[2];
 const tx=small?W*.514:W*.322;
 h.x=tx;
 for(let i=0;i<houses.length;i++){
 const house=houses[i];house.x=tx+(i-2)*step;
 if(small)house.level=.77+.037*sin(i*8);
 else if(i>=3)house.level=.702+.025*sin(i*7);
 drawHouse(house)
 }
 const gy=roof(h),gx=tx;
 const py=y+39*f,px=x+143*f,dy=gy-py;
 if(!small){
 local(gx,gy-40,0,.85);
 poly([-29,-15,-11,-15,0,-3,11,-15,29,-15,0,17],yellow,ink,5);done()
 }
 const u=.62+.07*sin(clock*3.4),endX=px+(gx-px)*u,endY=py+dy*u*u;
 c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(endX,py+4,endX,endY);finish(null,white,8);
 gift(endX,endY,-.28+.13*sin(clock*3),f*(small?1.39:1.63));
 flight(x,y,f,clock,Infinity,true);
 if(!small){
 const bx=tx-step*1.14,by=H*.726;
 for(let i=0;i<20;i++){
 let n=(clock*.59+i*.331)%1;
 local(bx+sin(i*367)*193*n,by-730*n+782*n*n,clock*5+i);
 rect(0,0,10,21,[yellow,white,red,'#ff44aa','#60f137'][i%5],ink,2);done()
 }
 blast(bx,by,-.23,.94+.025*sin(clock*4),'KRAWUMM!')
 }
 logo(small?W/2:W*.722,small?H*.204:H*.292,s*.94,clock);
 if(best>0){
 local(23,51,-.055,small?.82:1);word('Rekord '+fmt(best),122,0,43,white,ink,7);done()
 }
}
function drawParcel(a){
 if(a.age<releaseTime)return;
 const u=(a.age-releaseTime)/(a.duration-releaseTime);
 const smash=a.style==='smash',lob=a.style==='lob';
 const key=poses[a.style][2];
 const t=a.time+releaseTime;
 const {lift,tilt}=sleighPose(t,releaseTime,a.style);
 const startX=a.x+(key[6]*cos(tilt)-key[7]*sin(tilt)-143)*playerScale;
 const startY=playerY+bob(t)+(lift+key[6]*sin(tilt)+key[7]*cos(tilt))*playerScale;
 const remaining=travel(a.time+a.duration)-travel(a.time+a.age);
 const finishX=cx(a.h)-dist-remaining+(a.ok?0:a.err);
 const dy=roof(a.h)-startY;
 function pos(v){
  const arc=v*(1-v);
  // Keep the high part of the arc above the glove, clear of the antlers.
  const curl=lob?(-29*sin(PI*min(1,v/.63))+58*sin(PI*max(0,(v-.48)/.52))**2)*playerScale:0;
  const x=startX+(finishX-startX)*v+curl;
  const y=startY+dy*(smash?v:lob?v*v-.88*arc:.24*v+.76*v*v);
  return [x,y]
 }
 const [x,y]=pos(u);
 if(smash){
  const len=min(u*Math.hypot(finishX-startX,dy),185);
  local(x,y,Math.atan2(dy,finishX-startX));
  if(a.rage){
   for(let i=-1;i<=1;i++)fire(-11,i*19,min(1,len/95)*(i===0?5.8:3.8),i+clock*35,-PI/2)
  }
  poly([0,-23,-len,0,0,23],'#ff5827');
  poly([0,-17,-len*.89,-5,-len*.47,2,-len*.79,10,0,15],yellow);
  for(const side of [-1,1])poly([-9,side*29,-len*.86,side*23,-len*.28,side*32],white);
  done()
 }else{
  for(let i=1;i<=9;i++){
   const v=u-i*.033;
   if(v<0)break;
   const p=pos(v);
   if(lob)spark(...p,13-i,i%2?white:yellow);
   else poly([...pos(v+.033),...p],null,'#ffffffcd',10-i)
  }
 }
 const scale=.81*playerScale;
 const angle=key[8]+tilt+(lob?PI*2+.72:smash?-.57:1.06)*u;
 gift(x,y,angle,scale+(1.05-scale)*min(1,u*3),a.design)
}
function draw(){
 if(duel)drawDuel();
 else{
 background(dist,clock);
 if(mode==='home'){home();return}
 if(raging())rageSky(clock,rageLeft());
 local(shake*rand(-10,10),shake*rand(-10,10));
 for(const h of houses)drawHouse(h,ready(target)&&target.h===h);
 flight(handX-143*playerScale,playerY+bob(),playerScale,clock,throwAge,false,throwStyle,
        throwAge<releaseTime?lastGift:nextGift,raging());
 for(const a of drops)drawParcel(a);
 drawFX();done();
 if(raging())rageBanner(rageLeft());
 hud();
 }
 if(mode==='pause'||mode==='end'){
 rect(0,0,W,H,'#180b3b93');
 local(W/2,H*.34,-.085,min(W/870,H/920));
 burst(0,0,401,138,20,yellow,ink,7);
 word(mode==='pause'?'PAUSE':fmt(score)+' PUNKTE',3,10,104,ink,ink,13,582);
 word(mode==='pause'?'PAUSE':fmt(score)+' PUNKTE',0,1,104,white,ink,13,582);done()
 }
}
function frame(now){
 const dt=clamp((now-last)*.001,0,.25);last=now;
 if(!portrait()&&W&&(!['end','pause'].includes(mode)||dirty)){update(dt);draw();dirty=false}
 requestAnimationFrame(frame)
}
let dirty=true;
function action(){if(mode==='play')drop();else if(mode!=='finish')start()}
function changeVolume(value){
 unlock();
 muted=value===0;
 if(!muted){volume=value;save('nuts.volume',volume)}
 save('nuts.mute',muted);soundUI();
 if(!muted&&mode==='play'&&song.paused)music()
}
function toggleSound(){
 changeVolume(muted?volume:0);
 if(!muted)tone(760,960,.16,.12)
}
volumeSlider.oninput=()=>changeVolume(volumeSlider.valueAsNumber);
volumeSlider.onchange=()=>{if(mode!=='play')tone(760,960,.16,.12)};
volumeToggle.onclick=()=>{
 const open=volumeToggle.getAttribute('aria-expanded')!=='true';
 volumeToggle.setAttribute('aria-expanded',open);
 if(open)volumeSlider.focus({preventScroll:true})
};
function closeVolume(){volumeToggle.setAttribute('aria-expanded','false')}
document.addEventListener('pointerdown',e=>{if(!$('audioControls').contains(e.target))closeVolume()});
$('audioControls').addEventListener('focusout',e=>{
 if(e.relatedTarget&&!$('audioControls').contains(e.relatedTarget))closeVolume()
});
$('audioControls').addEventListener('keydown',e=>{
 if(e.code==='Escape'){
  closeVolume();e.target.blur();e.stopPropagation()
 }else if(e.target===volumeSlider&&(e.code.startsWith('Arrow')||e.code==='Space'||e.code==='Enter')){
  e.stopPropagation()
 }
});
function fullscreen(){
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 else landscapeFullscreen()
}
$('rotate').hidden=!(touchDevice.matches&&screen.orientation?.lock);
$('rotate').onclick=landscapeFullscreen;
function playFromMenu(){
 if(mode==='home'||mode==='end'||mode==='pause')start()
}
playButton.onclick=playFromMenu;
playButton.addEventListener('pointerup',e=>{
 if(e.isPrimary&&e.pointerType==='touch')playFromMenu()
});
$('sound').onclick=toggleSound;$('full').onclick=fullscreen;$('pause').onclick=pauseGame;
if(!document.fullscreenEnabled)$('full').style.display='none';
canvas.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)drop()});
document.addEventListener('keydown',e=>{
 if(portrait()||e.ctrlKey||e.altKey||e.metaKey)return;
 if(e.code==='Space'||e.code==='Enter'){
  if(e.target.matches?.('button:focus-visible'))return;
  e.preventDefault();if(!e.repeat)action()
 }else if(!e.repeat){
 if(e.code==='KeyP'||(e.code==='Escape'&&mode==='play'))pauseGame();
 if(e.code==='KeyM')toggleSound();
 if(e.code==='KeyF')fullscreen()
 }
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')pauseGame()});
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement&&touchDevice.matches)screen.orientation?.unlock?.();
 $('full').classList.toggle('toggled',!!document.fullscreenElement);
 $('full').setAttribute('aria-label',document.fullscreenElement?'Vollbild verlassen':'Vollbild')
});
window.addEventListener('resize',()=>{if(loaded){resize();dirty=true}});
new ResizeObserver(()=>{dirty=true}).observe(stage);
soundUI();
Promise.all([team.decode(),krampus.decode(),document.fonts.load('42px Bangers').catch(()=>{})]).then(()=>{
 loaded=true;resize();setMode('home');playButton.disabled=false;last=performance.now();requestAnimationFrame(frame)
}).catch(()=>{playButton.querySelector('span').textContent='Bitte neu laden'});
