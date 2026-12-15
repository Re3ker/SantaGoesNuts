'use strict';
const canvas=document.querySelector('#world'), ctx=canvas.getContext('2d',{alpha:false});
let c=ctx,W,H,unit,ratio,small,sky,city,clouds;
const team=new Image();
team.src='assets/team.png';
const ink='#1c0b35',yellow='#ffe51d',red='#ff183d', white='#fffefb';
const {sin,cos,PI,abs,min,max}=Math;
const rand=(a,b)=>a+(b-a)*Math.random();
const clamp=(x,a,b)=>max(a,min(x,b));
function seeded(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296)}
function local(x,y,r=0,s=1,sy=s){c.save();c.translate(x,y);if(r)c.rotate(r);c.scale(s,sy)}
function done(){c.restore()}
function finish(fill,stroke,width){
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function poly(p,f,s,w=4){
 c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
 if(f)c.closePath();finish(f,s,w)
}
function path(d,f,s,w=4){c.beginPath();const p=new Path2D(d);
 if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}}
function oval(x,y,a,b,f,s,w=4){c.beginPath();c.ellipse(x,y,a,b,0,0,PI*2);finish(f,s,w)}
function rect(x,y,w,h,f,s,l=3,r=0){c.beginPath();c.roundRect(x,y,w,h,r);finish(f,s,l)}
function grad(y,a,b,h){const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g}
function word(str,x,y,size,fill=white,stroke=ink,w=size*.106,width=1e5){
 c.textAlign='center';c.textBaseline='middle';c.font=size+'px Bangers,Impact,sans-serif';
 if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.strokeText(str,x,y,width)}
 c.fillStyle=fill;c.fillText(str,x,y,width)
}
function spark(x,y,r,col=white){local(x,y,.25,r/10);poly([-2,-2,0,-12,2,-2,10,0,2,2,0,12,-2,2,-10,0],col);done()}
function burst(x,y,rx,ry,count,col,outline,sw,seed=64){
 const rnd=seeded(seed),p=[];
 for(let i=0;i<2*count;i++){const a=i*PI/count,r=i%2?.54+rnd()*.15:.75+rnd()*.31;p.push(x+rx*cos(a)*r,y+ry*sin(a)*r)}
 poly(p,col,outline,sw)
}
function dots(x,y,w,h,step,col){
 c.fillStyle=col;c.beginPath();
 for(let i=0;i<h;i+=step)for(let j=(i/step%2)*step/2;j<w;j+=step){
  let r=.47*step*(1-i/h);c.moveTo(x+j+r,y+i);c.arc(x+j,y+i,r,0,PI*2)}
 c.fill()
}
function sheet(w,h,draw,density=1){
 const prev=c,o=document.createElement('canvas');o.width=Math.ceil(w*density);o.height=Math.ceil(h*density);
 c=o.getContext('2d');c.scale(density,density);c.lineJoin=c.lineCap='round';draw();c=prev;return o
}
function tile(img,offset,y=0){
 const w=img.width;
 for(let x=-(offset%w);x<W;x+=w)c.drawImage(img,x,y)
}
function scenery(){
 sky=sheet(Math.ceil(W),Math.ceil(H),()=>{
 rect(0,0,W,H,grad(0,'#02dbf0','#98faff',.78*H));
 for(const side of [-1,1]){
 local(side===1?0:W,0,-.28*side,side,1);
 dots(-130,-10,W*.46,205,9,'#0071dc92');done()
 }
 const rng=seeded(10);
 for(let i=0;i<46;i++){
 const a=rng()*PI*2;
 local(W*.44,H*.47,a,W,H);
 const d=.31+rng()*.27;
 poly([d,0,1,-.03,1,.04],i%3?'#ffffff23':'#edffff40');done()}
 });
 clouds=sheet(1900,510,()=>{
 const rng=seeded(91);
 for(let i=0;i<13;i++){
 local(100+i*141,rng()*340+90,-.09,.55+rng()*.55);
 path('M-100 31 Q-39 6 -22 8 Q15 -55 65 -9 Q105 -12 143 26 Q56 12 -100 31Z','#ffffffdd');
 path('M-84 34 Q13 10 126 22 Q49 12 33 -3 Q-5 10 -84 34Z','#cef0ff');done()
 }
 });
 city=sheet(1800,410,()=>{
 const rng=seeded(156);
 for(let i=0;i<3;i++){
 const color=['#80baf4','#588fe7','#4974cf'][i];
 for(let x=0;x<1800;){
 const w=36+rng()*61,y=150+i*64+rng()*75-38*cos(x/139);
 rect(x,y,w,410-y,color);
 if(rng()<.72)poly([x,y+1,x+w*.52,y-20-rng()*40,x+w,y+1],color);
 else oval(x+w/2,y,w/2,w/2,color);
 if(rng()<.24){
 rect(x+10,y-59,25,81,color);poly([x+4,y-56,x+23,y-118,x+42,y-56],color);
 oval(x+23,y-115,4,4,color);rect(x+19,y-46,6,14,'#fff9c9')
 }
 for(let j=7;j<w-6;j+=16)if(rng()>.3)rect(x+j,y+9,6,10,'#fff4bf',null,0,3);
 x+=w-1
 }
 for(let x=0;x<1800;x+=32)oval(x,234+i*67+rng()*26,56,45,['#a1cefa','#80b9ff','#689ae7'][i]);
 }
 });
}
function background(dist,t){
 c.drawImage(sky,0,0,W,H);
 tile(clouds,dist*.064+t*4,H*.52-375);
 tile(city,dist*.245,H*.77-267);
 rect(0,H*.77+140,W,H,'#689ae7');
 for(let i=0;i<72;i++){
 const x=((i*173.7-dist*(.16+(i%4)*.078)-t*16)%W+W)%W,y=(i*372.4+t*(16+i%7*5))%H;
 if(i%6===0)spark(x,y,6+3*sin(t*3+i));else oval(x,y,2+i%3,2+i%3,'#ffffffac')
 }
}
const palette=[['#ff4260','#b62050'],['#12c5c6','#137895'],['#ffbd23','#f47726'],['#bc70ff','#7340bc'],['#439df6','#2d54c6'],['#ff7dc8','#e53b81']];
function windowPane(x,y,w,h){
 local(x,y,0,w/46,h/54);
 rect(-26,-3,52,60,'#ffefe1',ink,4,6);
 rect(-21,2,42,50,grad(0,'#ff9416','#fff74b',39),ink,3,5);
 poly([-18,21,-4,4,8,4,-18,35],'#fffab4');
 poly([0,2,0,51],null,ink,4);poly([-20,27,20,27],null,ink,4);
 rect(-30,51,60,8,'#fff',ink,3,3);done()
}
function cottage(type,no){
 const [body,shade]=palette[type],rng=seeded(no+71);
 const image=sheet(316,570,()=>{
 local(158,0);
 const peak=(no%3-1)*24;
 // Offset gables, coloured plaster, shutters and bricks
 poly([-131,163,peak,60,130,165,148,570,-145,570],body,ink,6);
 poly([-128,182,peak,72,129,180,131,212,peak,120,-128,220],shade);
 for(let k=0;k<23;k++){
 const x=-126+rng()*230,y=192+rng()*300;
 rect(x,y,7+rng()*19,6,shade,null,0,2)
 }
 for(let j=0;j<3;j++){
 const y=224+j*114;
 poly([-134,y-23,134,y-30],null,ink,5);
 poly([-130,y-27,130,y-34],null,'#ffffffba',4);
 for(const x of [-76,0,76]){
 local(x,y,(rng()-.5)*.09);windowPane(0,0,44,55);done()
 }
 }
 const flat=no%3===1;
 if(flat){
 path('M-134 183L-134 137L-91 137L-91 104L-48 104L-48 71L48 71L48 104L91 104L91 137L134 137L134 185Z',body,ink,6);
 for(let i of [-1,1]){
 local(0,0,0,i,1);
 for(let j=0;j<3;j++){
 local(j*43,69+j*33);
 rect(-5,-6,57,14,'#e1e9ff',ink,4,6);
 oval(41,4,5,10,white);rect(-3,-5,53,8,white,null,0,4);done()
 }
 done()}
 }else{
 local(peak*.36,0);
 const d='M-148 174 Q-121 128 -68 105 Q-36 56 0 57 Q45 53 73 107 Q112 121 148 179 L138 193 Q112 195 97 164 Q55 144 25 110 Q6 81 -22 109 Q-55 149 -99 166 Q-133 203 -148 174Z';
 path(d,shade,ink,6);
 const snow='M-151 170 Q-145 139 -89 110 Q-69 99 -51 78 Q-7 32 39 61 Q62 76 81 101 Q141 132 151 170 C152 191 128 194 117 169 Q109 145 98 157 Q78 180 72 143 C65 126 52 146 41 116 Q28 91 15 96 Q-8 77 -23 104 Q-31 125 -47 120 Q-57 157 -73 145 Q-90 132 -94 157 Q-100 187 -119 168 Q-137 204 -151 170Z';
 path(snow,'#c6cefc',ink,6);
 path('M-148 166 Q-142 140 -84 111 Q-64 98 -44 76 Q-3 36 38 66 Q54 75 78 104 Q138 134 147 166 Q132 161 118 144 Q105 132 94 141 Q83 151 75 131 Q49 125 46 106 Q39 92 25 87 Q-9 63 -31 99 Q-37 113 -52 107 Q-61 129 -79 129 Q-91 128 -105 151 Q-114 155 -117 148Z',white);
 done()
 }
 if(no%4===0){
 oval(0,145,27,27,'#0e9763',ink,5);oval(0,145,11,11,body,ink,4);
 for(let i=0;i<9;i++)oval(19*cos(i*.7),145+19*sin(i*.7),4,4,i%2?red:yellow);
 poly([-18,113,0,122,16,112,17,134,0,126,-18,134],red,ink,3)
 }else{
 windowPane(peak,130,39,47);
 for(let i=0;i<2;i++){
 local(peak+(i?32:-32),135,i?.07:-.07);
 rect(-8,-2,16,40,shade,ink,3,2);
 for(let j=0;j<4;j++)poly([-5,5+j*8,5,5+j*8],null,ink,2);done()}
 }
 if(no%2===0){
 path('M-129 181 Q-63 219 0 183 Q66 217 129 176',null,ink,3);
 for(let i=0;i<13;i++){
 const y=188+15*abs(sin(i*PI/6))-i*.34;
 oval(-126+i*21,y,5,7,[yellow,red,'#04facf',white][i%4],ink,2.4)
 }}
 done()
 },min(1.6,max(1,ratio)));
 return image
}
function chimney(x,y,gold,active,hit,t){
 local(x,y);
 const col=gold?'#ffaf11':'#ed3749';
 // Bury the base below the lowest roof step at either extreme offset.
 // The snow silhouette in front determines the visible height on each side.
 rect(-39,2,78,165,col,ink,5,3);
 rect(20,7,16,156,gold?'#e77a0b':'#b82144');
 for(let i=0;i<8;i++){
 let h=13+i*19;
 poly([-36,h,36,h-2],null,'#ffb298',2.4);
 for(let dx=-29+(i%2)*18;dx<36;dx+=37)poly([dx,h,dx,h+17],null,'#9b2548',2.5)
 }
 if(active){oval(0,4,63,29,'#fff15a66');oval(0,1,55,22,null,yellow,7)}
 local(0,0,0,1,hit?1+.18*sin(16*t):1);
 path('M-49 10 Q-51 -14 -32 -16 Q0 -20 36 -15 Q50 -12 49 9 Q46 24 34 15 Q24 32 13 16 Q5 11 -7 18 Q-16 32 -25 17 Q-33 10 -39 19 Q-50 24 -49 10Z',gold?'#ffea38':white,ink,5);
 oval(0,-4,36,8,ink);
 if(hit)poly([-17,0,-3,10,20,-16],null,'#4aff75',8);
 done();
 if(gold){spark(27,30,12);spark(-29,55,9)}
 done()
}
// Box width and height, wrapping paper, lid, ribbon and print.
const presents=[
 [50,45,'#ff1636','#ff4563',yellow,'plain'],
 [64,31,'#03b478','#3df4a0','#fffaf0','dots'],
 [37,58,'#6a3bdb','#b176ff','#ffbf14','stars'],
 [36,33,'#02bfff','#5cf5ff','#ff2878','snow'],
 [61,54,'#ff42a4','#ff92cc','#63faff','stripes'],
 [56,38,'#ff9b0a','#ffdf28','#e11942','stars']
];
function gift(x,y,r,s=1,design=0){
 const [w,h,paper,lid,ribbon,print]=presents[design];
 const left=-w/2,top=-h/2;
 local(x,y,r,s);
 rect(left,top,w,h,paper,ink,4,3);
 rect(w*.21,top+2,w*.29-2,h-4,'#35043937');
 if(print==='stripes'){
  for(let i=0;i<4;i++)poly([left+3,top+17+8*i,-6,top+12+8*i],null,'#ffaddc',4);
  for(let i=0;i<4;i++)poly([6,top+17+8*i,-left-3,top+12+8*i],null,'#ffaddc',4)
 }
 for(const side of [-1,1]){
  if(print==='dots')for(let i=0;i<3;i++)oval((12+i*7)*side,i===1?10:1,2.4,2.4,white);
  if(print==='stars'){
   spark(side*w*.31,2,5,white);
   spark(side*w*.34,h*.32,3.8,white)
  }
  if(print==='snow'){
   local(11*side,5,.25);
   for(let i=0;i<3;i++){c.rotate(PI/3);poly([-4,0,4,0],null,white,2)}
   done()
  }
 }
 rect(left-4,top-5,w+8,13,lid,ink,4,3);
 rect(-5.5,top-5,11,h+5,ribbon,ink,3);
 poly([left+1,top,left*.49,top],null,white,2.6);
 local(0,top-5,0,min(1,w/48));
 for(let i of [-1,1]){
 local(0,0,0,i,1);
 path('M0 0 Q7 -29 23 -16 Q34 -2 0 0Z',ribbon,ink,3.8);
 path('M7 -4 Q12 -13 19 -11 Q24 -8 7 -4Z',paper,ink,2);done()
 }
 oval(0,-1,6,5,ribbon,ink,3);done();done()
}

function fire(x,y,size,phase,tilt=-.47){
 const length=1+.22*sin(phase)+.14*sin(phase*1.7);
 local(x,y,tilt,size,size*length);
 const wave=sin(phase)*5;
 for(const [scale,color] of [[1,'#ff2a18'],[.76,'#ffac00'],[.46,'#fff757']]){
  local(0,0,0,scale);
  c.beginPath();c.moveTo(0,3);
  c.bezierCurveTo(-15,3,-17,-8,-14,-21);
  c.quadraticCurveTo(-9,-12,-6,-12);
  c.bezierCurveTo(-12,-27,4+wave,-28,-1+wave,-44);
  c.bezierCurveTo(13,-34,3,-19,10,-16);
  c.lineTo(14,-25);c.quadraticCurveTo(21,1,0,3);
  finish(color,scale===1?'#951342':null,1.7);done()
 }
 done()
}
function reindeer(x,y,a,s,rage){
 local(x,y,.036*sin(a),s/728);
 if(rage){
  for(const [dx,dy,k] of [[-56,-146,3.8],[-1,-195,4.2],[65,-190,3.4],[131,-166,3.7],[187,-195,4.1],[237,-157,3.3]]){
   fire(dx,dy,k,a*2.9+dx,-.81+.14*sin(a+dx))
  }
 }
 // Legs pivot at hip and shoulder. Fold the lower legs on the recovery stroke.
 for(const side of [-1,1])for(const near of [0,1]){
 const q=a+near*1.35+(side<0?.42:0);
 const startX=side<0?-131:120;
 const startY=near?130:106;
 const u=.49+.58*sin(q),v=side<0?.7+.67*sin(q+.9):1.66+.72*sin(q+1.5);
 const kneeX=startX+side*133*cos(u),kneeY=startY+133*sin(u)*.61-32;
 const footX=kneeX+side*109*cos(v),footY=kneeY+109*sin(v);
 const leg=[startX,startY,kneeX,kneeY,footX,footY];
 poly(leg,null,ink,46);poly(leg,null,near?'#ffbd70':'#d37941',28);
 local(footX,footY,side>0?v:PI-v);
 path('M-16 -20 Q24 -25 52 6 Q18 28 -16 17Z','#672033',ink,8);done()
 }
 // Mask the original static legs at the silhouette of the torso.
 local(-764,-779);
 c.beginPath();c.moveTo(398,540);c.lineTo(1126,540);c.lineTo(1126,841);
 c.lineTo(930,841);c.lineTo(906,882);c.lineTo(873,894);c.lineTo(848,928);
 c.quadraticCurveTo(771,978,668,925);c.lineTo(637,929);c.lineTo(627,886);
 c.lineTo(584,885);c.lineTo(574,872);c.lineTo(397,865);c.closePath();c.clip();
 c.drawImage(team,398,540,728,482,398,540,728,482);done();
 if(rage){
  for(const [dx,dy] of [[-54,-165],[0,-209],[70,-191],[145,-169],[187,-197],[236,-159]]){
   fire(dx,dy,1.42,a*3.2+dx,-.72)
  }
  spark(337,-42,27,yellow)
 }
 done()
}
// Seconds, palm x/y, wrist rotation, fingers open, elbow lift, parcel x/y, rotation.
const releaseTime=.14;
const throwKeys=[
 [0,       100,-2, -.24,0, 0,121,-21,-.18],  // ready
 [.075,     91,-35,-.84,0,-9,109,-58,-.52], // wind-up
 [releaseTime,133,5,.38,1,-7,143,34,-.31],  // release
 [.218,    122,29, .95,1, 5,143,34,-.31],   // follow-through
 [.315,     95,14, .43,0, 6,112, 16, .08],
 [.385,     93, 4,-.14,0, 1,111, -9,-.08],
 [.46,     100,-2,-.24,0, 0,121,-21,-.18]
];
const poses={
 normal:throwKeys,
 smash:[throwKeys[0],[.088,81,-54,-1.12,0,-13,94,-82,-.79],
  [releaseTime,143,12,.41,1,-1,153,39,.33],
  [.204,121,43,1.31,1,16,136,56,.79],...throwKeys.slice(4)],
 lob:[throwKeys[0],[.062,99,21,.58,0,15,125,14,.34],
  [releaseTime,140,-15,-.54,1,4,159,-35,-.65],
  [.227,119,-44,-1.15,1,-14,146,-60,-.81],...throwKeys.slice(4)]
};
function throwingArm(t,age,preview,style,held){
 const keys=poses[style];
 let [x,y,a,open,elbow,px,py,angle]=throwKeys[0].slice(1);
 if(preview){
  [x,y,a,open,elbow]=[132,10+3*sin(t*4),.3,1,-4];
 }else if(age<.46){
  const i=keys.findIndex(k=>k[0]>age);
  const from=keys[i-1],to=keys[i],v=(age-from[0])/(to[0]-from[0]);
  const u=v*v*(3-2*v);
  [x,y,a,open,elbow,px,py,angle]=from.slice(1).map((value,k)=>value+(to[k+1]-value)*u)
 }else{
  y+=sin(t*4)*2;py+=sin(t*4)*2
 }
 const wx=x-15*cos(a),wy=y-15*sin(a);
 // Bend at the elbow behind the beard, then turn the cuff with the wrist.
 const arm=[49,-8,72+(x-95)*.32,2+elbow,wx,wy];
 poly(arm,null,ink,35);poly(arm,null,'#bf0935',29);
 poly(arm.map((v,i)=>i%2?v-4:v),null,red,19);
 return ()=>{
  if(!preview&&(age<releaseTime||age>.315)){
   const scale=age>.315?clamp((age-.315)/.11,0,1):1;
   gift(px,py,angle,.81*scale,held)
  }
  local(x,y,a);
  // Open the fingers as Santa lets go, then curl them back round the next box.
  for(let i=0;i<4;i++){
   local(4,i*5-7,open*(i-1.1)*.52);
   const length=8+open*(12-abs(i-1)*2);
   rect(-6,-5,length+6,10,red,ink,3.3,5);done()
  }
  path('M-16 -10 Q-3 -18 6 -11 Q14 -6 9 2 Q5 14 -14 10Z','#e70935',ink,3);
  path('M-10 -1 Q-7 -16 3 -18 Q13 -20 11 -12 L5 -6 Q8 -3 4 0',red,ink,3);
  path('M-7 -7 Q-4 -14 4 -14',null,'#ff7783',2);
  path('M-27 12 Q-35 6 -29 -4 Q-32 -11 -25 -15 Q-22 -23 -12 -19 Q-4 -19 -7 -12 Q-12 -4 -9 6 Q-5 14 -12 17 Q-22 21 -27 12Z','#d4d8ff',ink,3);
  path('M-28 4 Q-25 -14 -17 -16 Q-9 -18 -11 -12 Q-16 -7 -15 5 Q-11 13 -20 12 Q-29 12 -28 4Z',white);
  done()
 }
}
const santaMask=new Path2D('M304 0 H1010 V165 L982 183 Q962 188 954 209 Q958 262 900 289 L879 295 L995 298 L1090 401 V486 H304Z');
const passengerMask=new Path2D('M336 288 Q363 203 453 205 Q531 206 618 252 L625 223 L628 214 L627 188 L595 171 L580 146 L622 158 L642 119 L624 98 L539 100 V0 H1010 V165 L982 183 Q962 188 954 209 Q958 262 900 289 L879 295 L995 298 L1090 401 V486 H336Z');
const deerHead=new Path2D('M676 538 H1126 V841 H950 L930 880 L861 868 L820 820 L845 784 L865 772 L873 725 H791 V668 H676Z');
function cheerDeer(x,y,phase,scale){
 const bounce=sin(phase);
 local(x,y-abs(bounce)*7,.074*bounce,scale);
 oval(0,39,26,34,'#d97338',ink,4);oval(2,38,19,29,'#ffe2ac');
 // Raise both forelegs at the shoulders, with a second hinge at each hoof.
 for(const side of [-1,1]){
  const wave=sin(phase*1.52+side*.83);
  const ex=side*(39+6*wave),ey=11-wave*9;
  const hx=ex+side*(7+12*wave),hy=ey-32+7*cos(phase*1.52+side);
  const arm=[side*16,31,ex,ey,hx,hy];
  poly(arm,null,ink,15);poly(arm,null,'#ffb853',9);
  local(hx,hy,side*(.21+.53*wave));
  path('M-7 4 Q-14 -7 -8 -17 L0 -14 L8 -17 Q13 -5 7 4Z','#62263f',ink,3);
  poly([-5,-10,-4,-5],null,'#ffa69a',2);done()
 }
 local(0,0,-.105+.14*sin(phase+.3),.194);
 c.translate(-928,-722);c.clip(deerHead);
 c.drawImage(team,674,538,452,354,674,538,452,354);
 done();done()
}
function passengers(t,boarding){
 local(0,0);
 path('M-204 -3 Q-135 15 -65 -8 L-79 51 Q-170 77 -194 43Z','#950c38',ink,6);
 poly([-174,47,-150,78,-67,78],null,ink,12);
 poly([-174,47,-150,78,-67,78],null,yellow,6);
 for(let i=0;i<2;i++){
  const u=smooth((boarding*1.5-i*.45-.64)/.36);
  if(u>0){
   local(-165+i*72,-54-i*7-34*sin(PI*u),0,u);
   cheerDeer(0,0,t*8.6+i*2.7,i?.94:1);done()
  }
 }
 path('M-207 -10 Q-130 -6 -82 7 L-85 58 Q-188 64 -196 30Z','#dc1036',ink,5);
 path('M-204 -7 Q-139 -5 -89 8',null,ink,15);
 path('M-204 -7 Q-139 -5 -89 8',null,yellow,8);
 spark(-170,23,14,yellow);done()
}
function laserPose(t,d){
 const u=1-d.charge/laserWarmup,push=smooth((u-.83)/.17);
 const x=117-20*u+69*push,y=29-29*push+2*sin(36*t);
 const radius=9+23*u+3*sin(32*t);
 for(const side of [-1,1]){
  const hx=x-15,hy=y+side*(radius*.78+7);
  const arm=[side<0?68:14,side<0?0:17,hx-(side<0?12:42),hy+side*(12-9*push),hx-6,hy];
  poly(arm,null,ink,36);poly(arm,null,'#c80632',28);
  poly(arm.map((v,i)=>i%2?v-5:v),null,red,16);
  local(hx,hy,-side*.38,1,side);
  rect(-25,-15,14,30,white,ink,3,6);
  path('M-11 -10 Q2 -19 11 -9 L26 -7 Q33 -4 27 3 L12 8 Q-1 16 -12 9Z',red,ink,4);
  poly([3,5,21,0],null,'#990f33',3);done()
 }
 local(x,y,t*6);
 const halo=c.createRadialGradient(0,0,0,0,0,radius*2.7);
 halo.addColorStop(0,'#ffffff');halo.addColorStop(.4,'#10edffcf');halo.addColorStop(1,'#297cff00');
 oval(0,0,radius*2.7,radius*2.7,halo);
 for(let i=0;i<10;i++){
  c.rotate(PI/5);
  const r=radius+((i*.37+t*2)%1)*61;
  poly([r,0,r+17,3,r+25,-1],i%2?white:'#5effff')
 }
 oval(0,0,radius*1.35,radius*.92,null,'#a8feff',4);
 oval(0,0,radius,radius,white,'#00dcff',5);spark(0,0,radius*1.7);done()
}
function sleighPose(t,age,style){
 const swing=age<.34?sin(PI*clamp((age-.06)/.28,0,1)):0;
 const recoil=style==='smash'?2.8:style==='lob'?-.9:1;
 return {lift:-swing*4*recoil,tilt:.027*sin(t*3)-.045*swing*recoil}
}
function santa(t,age,preview,style='normal',held=0,rage=false,crew=null){
 const {lift,tilt}=sleighPose(t,age,style);
 const beam=crew?.power==='laser';
 const wind=beam?smooth((laserWarmup-crew.charge)/.84)*smooth(crew.charge/.18):0;
 local(-wind*16,lift,tilt-.14*wind);
 if(crew)passengers(t,crew.time);
 if(rage){
  for(let i=0;i<5;i++)fire(-88-i*14,71+i%2*4,2+i*.47,t*28+i,-PI/2);
 }
 const hand=beam?()=>laserPose(t,crew):throwingArm(t,age,preview,style,held);
 // Keep the original sled and torso perfectly registered across key poses.
 local(-160,-84,0,320/926,168/486);
 c.translate(-304,0);c.clip(crew?passengerMask:santaMask);
 c.drawImage(team,304,0,926,486,304,0,926,486);
 done();hand();
 if(rage){
  c.save();
  c.shadowBlur=15*ratio;c.shadowColor='#ff4315';
  const rail='M-125 77 L83 77 Q111 77 104 63 Q98 54 90 62';
  path(rail,null,'#ff5707',12);path(rail,null,yellow,7);path(rail,null,white,3);
  c.restore();
  for(let i=0;i<6;i++)spark(88-210*((t*1.4+i/6)%1),77,5+3*sin(t*24+i))
 }
 done();
 if(!preview&&age>=releaseTime&&age<.32){
  const u=(age-releaseTime)/.18;
  for(let i=-1;i<=1;i++){
   local(142,style==='lob'?-26:25,(style==='lob'?-.55:.48)+i*.63,sin(PI*u)*(style==='smash'?1.5:1));
   poly([23,0,49,-6,49,6],yellow,ink,3);done()
  }
 }
}
function flight(x,y,s,t,age,preview=false,style='normal',held=0,rage=false,crew=null){
 local(x,y,0,s);
 const a=t*7.9;
 for(let i=0;i<34;i++){
 const u=(i*.349+t*(1.34+.1*(i%3)))%1;
 const px=-120-u*438,py=22+sin(i*25)*(22+u*44);
 if(i%4===0)spark(px,py,12*(1-u),i%8?yellow:white);
 else {c.globalAlpha=1-u;poly([px,py,px-65-u*65,py+5,px,py+5],white);c.globalAlpha=1}
 }
 for(let i=0;i<5;i++){
 const u=(i*.2+t*1.2)%1;
 oval(-115-205*u,61+sin(i*11)*11+u*18,23*u,19*u,'#ffffffcd')
 }
 if(crew){
  for(let i=0;i<2;i++){
   const u=smooth(crew.time*1.5-i*.45);
   if(u<1)reindeer(mix(267+i*173,-130+i*76,u),-14-169*sin(u*PI)-41*u,a-i,182*(1-u),false)
  }
  local(24,0,0,.91);
  santa(t,age,preview,style,held,rage,crew);done();done();return
 }
 const h1=sin(a)*10-8,h2=sin(a-.86)*10-14;
 for(const dy of [0,9]){
 c.beginPath();c.moveTo(86,dy+5);c.quadraticCurveTo(205,dy+45+sin(a)*8,285,dy+h1+20);c.quadraticCurveTo(377,dy+35,459,dy+h2+20);
 finish(null,ink,4.7);finish(null,'#fe3249',1.9)
 }
 reindeer(267,h1,a,182,rage);reindeer(440,h2,a-.86,182,rage);
 santa(t,age,preview,style,held,rage);
 done()
}
function rageSky(t,left){
 local(0,0);
 c.globalAlpha=min(1,(rageTime-left)*8,left*4);
 const glow=c.createRadialGradient(W*.39,H*.42,H*.11,W*.39,H*.42,max(W*.74,H*.76));
 glow.addColorStop(0,'#ffb81324');glow.addColorStop(.58,'#ff47228a');glow.addColorStop(1,'#b20f52ea');
 rect(0,0,W,H,glow);
 for(let i=0;i<45;i++){
  const phase=(i*.382+t*(.92+i%4*.18))%1;
  const x=W-(W+385)*phase,y=(i*173.6)%H;
  poly([x,y,x+87+58*(i%6),y-6,x+121,y+3],i%3?'#fff994a6':'#ff4500cc');
  if(i%3===0)spark(x,y,7+4*sin(i+t*24),yellow)
 }
 done()
}
function rageBanner(left){
 const age=rageTime-left,portrait=H>W*1.28;
 const s=portrait?min(W/1010,H/2120):min(W/1450,H/910);
 const intro=clamp((1.68-age)*4,0,1);
 const zoom=1+.065*sin(age*12);
 const x=portrait?W*.5:W*.746,y=portrait?H*.168:small?H*.49:H*.335;
 local(x,y,-.104,s*zoom*min(1,age*8+.06,left*6));
 if(intro>0){
  local(0,0,0,intro);
  burst(0,0,352,157,21,'#ff341f',ink,7,93);
  burst(0,0,321,135,21,yellow,null,0,93);
  word('SANTA GOES',0,-30,65,white,ink,13);
  word('NUTS!',0,47,119,'#ff2a21',ink,18);
  word('NUTS!',0,44,119,'#ff2a21',white,5);
  done()
 }
 local(0,159*intro);
 poly([-181,-30,178,-26,153,30,-187,33],ink);
 word('RAGE  ×2   '+Math.ceil(left)+' s',0,1,49,yellow,null);
 rect(-166,31,324,14,ink,ink,6,6);
 rect(-166,31,324*left/rageTime,14,'#ff5b17',null,0,6);
 done();done()
 if(age<1.46){
  local(handX-133*playerScale,playerY+135*playerScale,-.12,playerScale);
  c.globalAlpha=clamp((1.46-age)*4,0,1);
  for(let i=0;i<3;i++){
   const u=age-[0,.337,.63][i];
   if(u<=0)continue;
   local((i-1)*77,12*sin(i*3)-u*17,(i-1)*.14,min(1,u*12)+.19*sin(min(PI,u*14)));
   word(i===2?'HO!':'HO',0,0,48,i===2?yellow:white,ink,8);
   done()
  }
  done()
 }
}
function blast(x,y,r,sz,text){
 local(x,y,r,sz);
 burst(0,0,182,130,17,'#ff3344',ink,5);
 burst(0,0,161,111,17,'#fff428',null,0);
 word(text,0,6,56,ink,null,0,246);done()
}
function logo(x,y,s,t){
 local(x,y,-.105+.009*sin(t*2),s);
 burst(0,0,356,197,18,'#ff5124',ink,6,424);
 burst(0,0,328,173,18,yellow,null,0,424);
 for(const side of [-1,1]){
 local(side*211,-95,0,side,1);
 poly([14,12,53,-40,70,-21],yellow,ink,5);poly([30,31,96,7,97,26],yellow,ink,5);done()
 }
 function big(txt,x,y,n,color,width){
 word(txt,x+3,y+13,n,ink,ink,25,width);
 word(txt,x,y,n,color,ink,21,width);
 word(txt,x,y,n,color,white,6,width)
 }
 big('SANTA',-16,-61,168,grad(-111,'#fff','#dce9ff',112),399);
 big('NUTS!',50,65,194,grad(1,'#ff5031','#ef003a',115),365);
 local(-168,51,-.14);poly([-68,-33,69,-26,61,32,-78,25],yellow,ink,7);
 word('GOES',-5,1,55,ink,null,0,114);done();
 spark(186,-66,18);spark(-127,103,13);spark(162,14,9);
 done()
}
