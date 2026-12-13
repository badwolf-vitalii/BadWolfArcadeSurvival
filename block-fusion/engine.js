"use strict";
function createFusion(mode="marathon",seed=Date.now()){
 const W=10,H=22,HIDDEN=2,TYPES=["I","J","L","O","S","T","Z"],clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const modes={marathon:{name:"Marathon",goal:150,leveling:true},sprint:{name:"Sprint 40",goal:40,leveling:false},endless:{name:"Endless",goal:Infinity,leveling:true}};
 if(!Object.hasOwn(modes,mode))mode="marathon";
 const initial={I:["....","IIII","....","...."],J:["J..","JJJ","..."],L:["..L","LLL","..."],O:[".OO.",".OO.","....","...."],S:[".SS","SS.","..."],T:[".T.","TTT","..."],Z:["ZZ.",".ZZ","..."]};
 const shapes={};for(const type of TYPES){let m=initial[type].map(r=>[...r].map(c=>c!=="."));
  shapes[type]=[];for(let r=0;r<4;r++){const pts=[];m.forEach((row,y)=>row.forEach((v,x)=>{if(v)pts.push([x,y])}));shapes[type].push(pts);if(type!=="O")m=m.map((row,y)=>row.map((_,x)=>m[m.length-1-x][y]))}}
 // Standard SRS rotation offsets, expressed in screen coordinates (positive y down).
 const J={"01":[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],"10":[[0,0],[1,0],[1,1],[0,-2],[1,-2]],"12":[[0,0],[1,0],[1,1],[0,-2],[1,-2]],"21":[[0,0],[-1,0],[-1,-1],[0,2],[-1,2]],"23":[[0,0],[1,0],[1,-1],[0,2],[1,2]],"32":[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],"30":[[0,0],[-1,0],[-1,1],[0,-2],[-1,-2]],"03":[[0,0],[1,0],[1,-1],[0,2],[1,2]]};
 const I={"01":[[0,0],[-2,0],[1,0],[-2,1],[1,-2]],"10":[[0,0],[2,0],[-1,0],[2,-1],[-1,2]],"12":[[0,0],[-1,0],[2,0],[-1,-2],[2,1]],"21":[[0,0],[1,0],[-2,0],[1,2],[-2,-1]],"23":[[0,0],[2,0],[-1,0],[2,-1],[-1,2]],"32":[[0,0],[-2,0],[1,0],[-2,1],[1,-2]],"30":[[0,0],[1,0],[-2,0],[1,2],[-2,-1]],"03":[[0,0],[-1,0],[2,0],[-1,-2],[2,1]]};
 let rng=(Number(seed)>>>0)||1;const rand=()=>((rng=(Math.imul(rng,1664525)+1013904223)>>>0)/4294967296),row=()=>Array(W).fill(null);
 const s={mode,phase:"ready",paused:false,board:Array.from({length:H},row),piece:null,queue:[],hold:null,canHold:true,score:0,lines:0,level:1,combo:-1,b2b:0,tetrises:0,spins:0,pieces:0,time:0,fall:0,lock:0,resets:0,lastRotate:false,kick:0,events:[]};
 function emit(type,data={}){s.events.push({type,...data});if(s.events.length>100)s.events.shift()}
 function fill(){while(s.queue.length<7){const bag=[...TYPES];for(let i=bag.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}s.queue.push(...bag)}}
 function cells(p){return shapes[p.type][p.r].map(([x,y])=>[p.x+x,p.y+y])}
 function fits(p,board=s.board){return cells(p).every(([x,y])=>x>=0&&x<W&&y<H&&y>=-4&&(y<0||!board[y][x]))}
 function grounded(p=s.piece){return !!p&&!fits({...p,y:p.y+1})}
 function spawn(type){if(!type){fill();type=s.queue.shift();fill()}s.piece={type,x:3,y:0,r:0};s.fall=0;s.lock=0;s.resets=0;s.lastRotate=false;s.kick=0;
  if(!fits(s.piece)){s.phase="lost";emit("lost");return false}return true}
 fill();spawn();
 function start(){if(s.phase!=="ready")return false;s.phase="play";emit("start");return true}
 function pause(){if(s.phase!=="play")return false;s.paused=!s.paused;return s.paused}
 const playing=()=>s.phase==="play"&&!s.paused;
 function resetLock(was){if(was&&s.resets<15){s.lock=0;s.resets++}}
 function move(dir){if(!playing()||!dir)return false;const p=s.piece,q={...p,x:p.x+Math.sign(dir)};if(!fits(q))return false;const was=grounded();s.piece=q;s.lastRotate=false;resetLock(was);return true}
 function rotate(dir=1){if(!playing())return false;const p=s.piece;if(p.type==="O")return false;const r=(p.r+(dir<0?3:1))%4,table=p.type==="I"?I:J,tests=table[""+p.r+r],was=grounded();
  for(let i=0;i<tests.length;i++){const [dx,dy]=tests[i],q={...p,r,x:p.x+dx,y:p.y+dy};if(fits(q)){s.piece=q;s.lastRotate=true;s.kick=i;resetLock(was);emit("rotate");return true}}return false}
 function down(soft=false){if(!playing())return false;const q={...s.piece,y:s.piece.y+1};if(!fits(q))return false;s.piece=q;if(soft)s.score++;return true}
 function ghost(p=s.piece){let q={...p};while(fits({...q,y:q.y+1}))q.y++;return q}
 function hold(){if(!playing()||!s.canHold)return false;const old=s.hold;s.hold=s.piece.type;s.canHold=false;spawn(old);emit("hold");return true}
 function spinKind(){const p=s.piece;if(p.type!=="T"||!s.lastRotate)return "";
  const occupied=(x,y)=>x<0||x>=W||y>=H||y<0||!!s.board[y][x];
  const cx=p.x+1,cy=p.y+1,c=[[cx-1,cy-1],[cx+1,cy-1],[cx+1,cy+1],[cx-1,cy+1]].map(([x,y])=>occupied(x,y));if(c.filter(Boolean).length<3)return "";
  const front=[[0,1],[1,2],[2,3],[3,0]][p.r];return c[front[0]]&&c[front[1]]||s.kick===4?"full":"mini"}
 function lock(){if(!playing())return false;const p=s.piece,pts=cells(p);if(!fits(p)||pts.some(([x,y])=>y<0)){s.phase="lost";emit("lost");return false}
  const spin=spinKind();for(const [x,y] of pts)s.board[y][x]=p.type;s.pieces++;const cleared=[];
  for(let y=0;y<H;y++)if(s.board[y].every(Boolean))cleared.push({y,colors:[...s.board[y]]});
  const n=cleared.length;if(n){const gone=new Set(cleared.map(c=>c.y));s.board=s.board.filter((_,y)=>!gone.has(y));while(s.board.length<H)s.board.unshift(row())}
  const difficult=n>0&&(n===4||!!spin),base=spin==="full"?[400,800,1200,1600][n]||0:spin==="mini"?[100,200,400][n]||0:[0,100,300,500,800][n]||0;
  let points=base*s.level,b2bBonus=difficult&&s.b2b>0;
  if(b2bBonus)points=Math.floor(points*1.5);
  if(n){s.combo++;if(s.combo>0)points+=50*s.combo*s.level;if(difficult)s.b2b++;else s.b2b=0;s.lines+=n;if(n===4)s.tetrises++}else s.combo=-1;
  if(spin)s.spins++;
  const perfect=n>0&&s.board.every(r=>r.every(c=>!c));if(perfect)points+=([0,800,1200,1800,2000][n]||0)*s.level;
  s.score+=points;const title=spin?(spin==="mini"?"MINI T-SPIN":"T-SPIN")+(n?" "+["","SINGLE","DOUBLE","TRIPLE"][n]:""):["","SINGLE","DOUBLE","TRIPLE","TETRIS"][n];
  if(n||spin)emit("clear",{rows:cleared,n,spin,title,points,combo:s.combo,b2b:b2bBonus,perfect});else emit("lock");
  const level=modes[mode].leveling?1+Math.floor(s.lines/10):1;if(level!==s.level){s.level=level;emit("level",{level})}
  if(s.lines>=modes[mode].goal){s.phase="won";emit("won");return true}
  // Lock out only when every block of the locked piece was above the visible field.
  if(!n&&pts.every(([x,y])=>y<HIDDEN)){s.phase="lost";emit("lost");return true}
  s.canHold=true;spawn();return true}
 function hardDrop(){if(!playing())return false;const g=ghost();s.score+=(g.y-s.piece.y)*2;s.piece=g;return lock()}
 function gravity(){return Math.max(.035,.8*Math.pow(.78,s.level-1))}
 function tick(dt,soft=false){if(!playing())return;dt=clamp(Number(dt)||0,0,.1);if(!dt)return;s.time+=dt;
  const interval=soft?Math.min(.035,gravity()):gravity();s.fall+=dt;
  while(s.fall+1e-10>=interval){s.fall=Math.max(0,s.fall-interval);if(!down(soft)){s.fall=0;break}}
  if(grounded()){s.lock+=dt;if(s.lock>=.5)lock()}
 }
 return {s,W,H,HIDDEN,TYPES,shapes,modes,modeInfo:modes[mode],cells,fits,grounded,ghost,gravity,start,pause,move,rotate,down,hold,hardDrop,tick,drain:()=>s.events.splice(0)}
}
if(typeof module!=="undefined"&&module.exports)module.exports=createFusion;
