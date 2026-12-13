"use strict";
function createPulse(index=0){
 const W=960,H=540,R=9,SPEED=380,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),TAU=Math.PI*2;
 const tracks=[
  {name:"Cold Signal",bpm:112,beats:96,root:45,scale:[0,3,7,10],difficulty:"NORMAL",accent:"#64f8e6",danger:"#ff568e",sky:"#111b34"},
  {name:"Overdrive",bpm:136,beats:112,root:41,scale:[0,3,7,10],difficulty:"HARD",accent:"#a99dff",danger:"#ff658b",sky:"#201832"},
  {name:"System Collapse",bpm:156,beats:128,root:43,scale:[0,3,6,10],difficulty:"EXPERT",accent:"#8beeff",danger:"#ff427e",sky:"#21152f"}
 ];
 index=clamp(index|0,0,2);const track=tracks[index],hazards=[];let uid=0;
 const add=(kind,start,duration,warning,shape)=>hazards.push({id:++uid,kind,start,end:start+duration,warning,...shape});
 const rect=(t,d,x,y,w,h,warning=1.5)=>add("rect",t,d,warning,{x,y,w,h});
 function gate(t,vertical,slot){const span=vertical?W:H,gap=span*(.42-index*.03),center=gap/2+(span-gap)*slot/2,left=center-gap/2,right=center+gap/2;
  if(vertical){if(left>0)rect(t,.64,0,0,left,H,2.4);if(right<W)rect(t,.64,right,0,W-right,H,2.4)}
  else{if(left>0)rect(t,.64,0,0,W,left,2.4);if(right<H)rect(t,.64,0,right,W,H-right,2.4)}}
 function bars(t,vertical,offset){const span=vertical?W:H,step=span/5,width=step*(.39+index*.024);
  for(let i=0;i<5;i++)if((i+offset)%2===0){const p=(i+.5)*step-width/2;if(vertical)rect(t,.58,p,0,width,H);else rect(t,.58,0,p,W,width)}}
 function burst(t,side,offset){const n=6+index,v=190+index*15;
  for(let j=0;j<n;j++){const pos=(j+.5+offset*.13)/n*(side%2?H:W);let x,y,vx,vy;
   if(side===0){x=pos;y=-18;vx=Math.sin(j*.9)*13;vy=v}
   else if(side===1){x=W+18;y=pos;vx=-v;vy=Math.cos(j*.8)*13}
   else if(side===2){x=pos;y=H+18;vx=Math.cos(j*.7)*13;vy=-v}
   else{x=-18;y=pos;vx=v;vy=Math.sin(j*.8)*13}
   add("orb",t,Math.ceil((side%2?W:H)/v)+.8,0,{x,y,vx,vy,r:9+index})}}
 function constellation(t,bar){for(let j=0;j<4+index;j++){const x=105+((j*227+bar*137)%750),y=75+((j*131+bar*61)%390);add("circle",t+(j%2)*.5,.68,1.25,{x,y,r:53+index*7})}}
 function ring(t,bar){const x=bar%2?W*.28:W*.72,y=bar%3?H*.28:H*.7,v=230+index*15,gap=Math.atan2(H/2-y,W/2-x);
  add("ring",t,Math.ceil((Math.hypot(W,H)+60)/v),1.6,{x,y,r:15,v,thickness:11+index,gap,opening:Math.PI*.42})}
 function sweep(t,bar){add("sweep",t,2.2,1.65,{x:W/2,y:H/2,a:bar*.73,spin:(bar%2?1:-1)*(.68+index*.09),length:590,width:12+index})}
 // Phrases keep the chart readable. Long-duration attacks have their own eight-beat slot.
 for(let b=4;b<track.beats-8;){
  const bar=b/4,pattern=bar%8,drop=(b>=32&&b<64)||b>=track.beats-28;
  if(b<16){bars(b,bar%2===0,bar%2);if(b===12)constellation(b+2,bar);b+=4;continue}
  if(b>=64&&b<72&&b<track.beats-28){constellation(b,bar);b+=4;continue}
  if(pattern===0||pattern===4){gate(b,bar%8===0,(Math.floor(bar/2)+index)%3);constellation(b+2,bar);b+=4}
  else if(pattern===1||pattern===5){burst(b,bar%4,bar%2);if(drop&&bar%2)bars(b+2,bar%2===1,1);b+=8}
  else if(pattern===2||pattern===6){ring(b,bar);if(drop)constellation(b+2,bar);b+=8}
  else{sweep(b,bar);if(drop)constellation(b+3,bar);b+=4}
 }
 gate(track.beats-4,true,(index+1)%3);hazards.sort((a,b)=>a.start-b.start);
 const duration=track.beats*60/track.bpm,s={phase:"menu",paused:false,time:0,beat:0,score:0,hits:0,health:5,dashes:0,near:0,events:[],player:{x:480,y:360,dx:1,dy:0,dash:0,cool:0,inv:0},active:[],warnings:[]},grazed=new Set(),hitIds=new Set();
 function emit(type,data={}){s.events.push({type,...data});if(s.events.length>500)s.events.shift()}
 function geometry(h,b){const t=Math.max(0,b-h.start);
  if(h.kind==="orb")return {x:h.x+h.vx*t,y:h.y+h.vy*t,r:h.r};
  if(h.kind==="ring")return {x:h.x,y:h.y,r:h.r+h.v*t,thickness:h.thickness,gap:h.gap,opening:h.opening};
  if(h.kind==="sweep"){const a=h.a+h.spin*t;return {x:h.x,y:h.y,x2:h.x+Math.cos(a)*h.length,y2:h.y+Math.sin(a)*h.length,width:h.width,a}}
  return h}
 function distance(h,x,y,b){const g=geometry(h,b);
  if(h.kind==="rect"){const dx=Math.abs(x-g.x-g.w/2)-g.w/2,dy=Math.abs(y-g.y-g.h/2)-g.h/2;return Math.hypot(Math.max(0,dx),Math.max(0,dy))+Math.min(0,Math.max(dx,dy))}
  if(h.kind==="ring"){const dx=x-g.x,dy=y-g.y,a=Math.atan2(dy,dx),delta=Math.atan2(Math.sin(a-g.gap),Math.cos(a-g.gap));
   if(Math.abs(delta)>=g.opening)return Math.abs(Math.hypot(dx,dy)-g.r)-g.thickness;
   const edge=g.gap+(delta<0?-1:1)*g.opening;return Math.hypot(dx-Math.cos(edge)*g.r,dy-Math.sin(edge)*g.r)-g.thickness}
  if(h.kind==="sweep"){const dx=g.x2-g.x,dy=g.y2-g.y,k=clamp(((x-g.x)*dx+(y-g.y)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(x-g.x-k*dx,y-g.y-k*dy)-g.width}
  return Math.hypot(x-g.x,y-g.y)-g.r}
 const activeAt=b=>hazards.filter(h=>h.start<=b&&b<h.end);
 const warningAt=b=>hazards.filter(h=>h.warning>0&&h.start-h.warning<=b&&b<h.start);
 function start(){if(s.phase!=="menu")return false;s.phase="play";emit("start");return true}
 function pause(){if(s.phase!=="play")return false;s.paused=!s.paused;return s.paused}
 function dash(dx,dy){const p=s.player;if(s.phase!=="play"||s.paused||p.cool>0||p.dash>0)return false;let n=Math.hypot(dx,dy);if(!n){dx=p.dx;dy=p.dy;n=Math.hypot(dx,dy)||1}p.dx=dx/n;p.dy=dy/n;p.dash=.19;p.cool=.92;s.dashes++;emit("dash",{x:p.x,y:p.y});return true}
 function tick(dt,input={}){if(s.phase!=="play"||s.paused)return;dt=clamp(Number(dt)||0,0,.05);if(!dt)return;
  const p=s.player;s.time=Math.min(duration,s.time+dt);s.beat=s.time*track.bpm/60;p.cool=Math.max(0,p.cool-dt);p.inv=Math.max(0,p.inv-dt);
  const target=Number.isFinite(input.targetX)&&Number.isFinite(input.targetY),dx=target?input.targetX-p.x:clamp(Number(input.dx)||0,-1,1),dy=target?input.targetY-p.y:clamp(Number(input.dy)||0,-1,1),n=Math.hypot(dx,dy);
  if(input.dash)dash(dx,dy);const dashing=p.dash>0;
  if(dashing){const move=Math.min(dt,p.dash);p.x+=p.dx*840*move;p.y+=p.dy*840*move;p.dash=Math.max(0,p.dash-dt)}
  else if(n>0){const move=target?Math.min(n,SPEED*dt):SPEED*dt;p.dx=dx/n;p.dy=dy/n;p.x+=p.dx*move;p.y+=p.dy*move}
  p.x=clamp(p.x,17,W-17);p.y=clamp(p.y,17,H-17);s.active=activeAt(s.beat);s.warnings=warningAt(s.beat);
  let collision=false;
  for(const h of s.active){const d=distance(h,p.x,p.y,s.beat);if(d<R){collision=true;hitIds.add(h.id);if(dashing&&!grazed.has(h.id)){grazed.add(h.id);s.near++;s.score+=100;emit("graze",{x:p.x,y:p.y})}}
   else if(d<R+15&&!grazed.has(h.id)&&!hitIds.has(h.id)){grazed.add(h.id);s.near++;s.score+=40;emit("graze",{x:p.x,y:p.y})}}
  if(collision&&!dashing&&p.inv<=0){p.inv=1.35;s.health--;s.hits++;emit("hit",{x:p.x,y:p.y});if(s.health===0){s.phase="lost";emit("lost");return}}
  s.score+=dt*(22+index*8);
  if(s.time>=duration-1e-7){s.time=duration;s.beat=track.beats;s.score+=s.health*500;s.phase="won";emit("won")}
 }
 const rank=()=>s.phase!=="won"?"—":s.hits===0?"S":s.hits<=1?"A":s.hits<=3?"B":"C";
 return {s,W,H,R,SPEED,tracks,track,index,hazards,duration,geometry,distance,activeAt,warningAt,start,pause,dash,tick,rank,drain:()=>s.events.splice(0)}
}
if (typeof module !== "undefined" && module.exports) module.exports = createPulse;
