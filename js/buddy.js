// The buddy: which one it is, its expressions, and how it reacts to being petted.
// Nothing here counts or remembers pets; only the chosen buddy is saved.
const BUDDY_STORE='pixel-bedside.buddy';
try{const k=localStorage.getItem(BUDDY_STORE);if(k&&Object.keys(BUDDIES).includes(k))bKey=k}catch(e){console.warn('Saved buddy could not be read:',e)}
function chooseBuddy(key){
  bKey=key;react=null;hearts=[];
  try{localStorage.setItem(BUDDY_STORE,key)}catch(e){console.warn('Buddy could not be saved:',e)}
}

const WORDS={cat:'purr',dog:'woof',bunny:'sniff',frog:'ribbit',owl:'hoot'};
// Where the ears are, in sprite cells: rows top to bottom, and how far in from each side.
// Fern has no ears, so the bumps above the eyes count.
const EARS={cat:[-2,2,5],dog:[3,7,2],bunny:[-2,3,6],frog:[1,4,6],owl:[-2,2,5]};
const CHEEKS={cat:[2,3],dog:[3,4],bunny:[2,3],frog:[2,3],owl:[2,3]};

// ---- Expressions: your sprites with a few cells changed ----
function poseRows(key,{eyes='open',blush=false,yawn=false,tall=0}){
  const b=BUDDIES[key],plain=['open','half','closed'].includes(eyes),rows=spriteRows(b,plain?eyes:'open');
  const set=(y,xs,ch)=>{for(const x of xs)rows[y][x]=ch},around=rows[6][3];
  if(eyes==='happy'){set(6,[4,5,12,13],'K');set(7,[4,5,12,13],around);set(7,[3,6,11,14],'K')}
  if(eyes==='wide'){set(5,[4,5,12,13],'E');set(5,[4,12],'W')}
  if(eyes==='grumpy'){ // one eye open, brows down
    set(6,[4,5],b.lid);set(6,[12,13],b.face);set(7,[12,13],'K');
    set(4,[3,14],'K');set(5,[4,5,6,11,12,13],'K');
  }
  if(blush){const [a,c]=CHEEKS[key];for(const y of [8,9])for(const x of [a,c,17-a,17-c])if(!'K.'.includes(rows[y][x]))rows[y][x]='R'}
  if(yawn){
    if(key==='frog'){set(10,[6,7,8,9,10,11],'K');set(11,[6,7,8,9,10,11],'H');set(12,[6,7,8,9,10,11],'K')}
    else if(key==='owl'){set(9,[8,9],'H');set(10,[8,9],'Y')}
    else{set(9,[7,8,9,10],'K');set(10,[8,9],'H');set(10,[7,10],'K');set(11,[8,9],'K')}
  }
  if(tall>0)for(let i=0;i<tall;i++)rows.splice(13,0,rows[13].slice());
  if(tall<0)rows.splice(14,1);
  // The tail (right of the body) moves as one piece instead of stretching.
  if(tall)for(let y=11;y<rows.length;y++)for(let x=17;x<20;x++)rows[y][x]=y-tall<11?'.':b.rows[y-tall].padEnd(20,'.')[x];
  return rows;
}
function drawPose(g,key,pose){
  const {x,y,scale}=BUDDY,rows=poseRows(key,pose);
  if(pose.wave){ // a raised paw, behind the head and above the clock
    const b=BUDDIES[key],up=pose.wave===1?0:3,px=x-6-(up?1:0),py=y+3-up;
    rect(g,INK,px+1,py,7,16);rect(g,INK,px,py+1,9,6);
    const fur=b.pal[b.face]||COL[b.face];rect(g,fur,px+2,py+1,5,14);rect(g,fur,px+1,py+2,7,4);
  }
  g.save();g.translate(x,y+(18-rows.length)*scale);g.scale(scale,scale);
  blit(g,rows,0,0,null,Object.assign({},BUDDIES[key].pal,{H:'#d6409a',R:'#ee7fb9'}));
  g.restore();
}

// ---- Which spot is under the finger (x and y in art pixels) ----
function spotAt(x,y){
  const col=(x-BUDDY.x)/BUDDY.scale,row=(y-BUDDY.y)/BUDDY.scale;
  if(col<-1||col>=20||row<(bKey==='frog'||bKey==='dog'?0:-2)||row>=19)return null;
  const [top,bottom,edge]=EARS[bKey],side=col<9?-1:1;
  if(row>=top&&row<bottom+1&&(col<edge+1||col>=17-edge))return {spot:'ears',side};
  if(row>=11)return {spot:'belly',side};
  if(row>=8&&(col<6||col>=12))return {spot:'cheeks',side};
  return {spot:'head',side};
}

// ---- Reactions ----
const MOODS={
  morning:{slow:1.2,beat:200,hearts:{head:3,cheeks:2,belly:1,ears:0},burst:8},
  day:{slow:1,beat:110,hearts:{head:3,cheeks:2,belly:1,ears:0},burst:10},
  evening:{slow:1.6,beat:320,hearts:{head:1,cheeks:1,belly:1,ears:0},burst:5}
};
const LASTS={head:1800,cheeks:1600,belly:1500,ears:900},STRETCH=1700,NIGHT_LASTS=3400;
let react=null,hearts=[],lastPet=-1e9;

function pet({spot,side},mood,now){
  if(mood==='night'){ // woken up: one reluctant heart, and more taps do not add to it
    if(!react)react={mood,spot,side,begin:now,end:now+NIGHT_LASTS,due:[[now+1700,1]]};
    return;
  }
  const m=MOODS[mood],fresh=now-lastPet>20000;lastPet=now;
  if(react&&now<react.begin)return; // let the morning stretch finish
  const begin=now+(mood==='morning'&&fresh?STRETCH:0);
  react={mood,spot,side,begin,end:begin+LASTS[spot]*m.slow,due:[[begin+(spot==='belly'?600*m.slow:150),m.hearts[spot]]]};
}
function addHearts(n,now,mood){
  for(let i=0;i<n;i++)hearts.push(mood==='night'?
    {x:100,y:136,born:now,life:1700,rise:170,sway:0,color:'#e9a7d9'}:
    {x:BUDDY.x+4+Math.floor(Math.random()*30),y:BUDDY.y+4-Math.floor(Math.random()*8),born:now+i*110,life:1500+Math.random()*500,
      rise:mood==='evening'?75:48,sway:Math.random()*6,color:i%2?'#e9a7d9':'#d6409a'});
  if(hearts.length>24)hearts=hearts.slice(-24);
}

// The pose for this moment. idleEyes is what the buddy does when nobody is petting it.
function poseAt(now,idleEyes){
  if(react){ // hearts first, so a slow device that skips frames never drops them
    react.due=react.due.filter(([at,n])=>now<at||(addHearts(n,now,react.mood),false));
    if(now>=react.end)react=null;
  }
  if(!react)return {eyes:idleEyes,dx:0,dy:0,word:''};
  const {mood,spot,side}=react,age=Math.max(0,now-react.begin);
  if(mood==='night')return {eyes:age<250||age>2700?'half':'grumpy',dx:0,dy:0,word:age>400&&age<2600?'hmph':''};
  if(now<react.begin){ // morning stretch and yawn
    const s=STRETCH-(react.begin-now);
    return {eyes:s<250?'half':'closed',yawn:s>=350&&s<1300,tall:s<250?0:s<450?1:s<1200?2:s<1450?1:0,dx:0,dy:0,word:''};
  }
  const m=MOODS[mood],beat=Math.floor(age/m.beat),word=WORDS[bKey];
  if(spot==='head')return {eyes:mood==='evening'?'closed':'happy',dx:beat%2,dy:0,word};
  if(spot==='cheeks')return {eyes:mood==='evening'&&beat%8<4?'closed':'happy',blush:true,dx:side*(age<150?1:2),dy:0,word};
  if(spot==='ears')return {eyes:'closed',dx:[2,-2][beat%2],dy:0,word:''};
  const s=age/m.slow,hop=s<100?0:s<200?-3:s<300?-5:s<400?-3:0; // belly
  return {eyes:s<650?'wide':'happy',tall:s<100||(s>=400&&s<550)?-1:0,dx:0,dy:hop,word:''};
}

const HEART=['.KK.KK.','KWCKCCK','KCCCCCK','.KCCCK.','..KCK..','...K...'],HEART_SMALL=['.C.C.','CCCCC','.CCC.','..C..'];
function drawHearts(g,now){
  hearts=hearts.filter(h=>now<h.born+h.life);
  for(const h of hearts){const age=now-h.born;if(age<0)continue;
    const small=age<120||h.life-age<300,rows=small?HEART_SMALL:HEART;
    const x=Math.round(h.x+(h.sway?Math.sin(age/300+h.sway)*2:0))+(small?1:0),y=Math.round(h.y-age/h.rise);
    rows.forEach((row,j)=>{for(let i=0;i<row.length;i++){const ch=row[i];if(ch!=='.')rect(g,ch==='K'?INK:ch==='W'?WHITE:h.color,x+i,y+j,1,1)}});
  }
}

// ---- Fingers: a tap pets once, a few seconds of stroking earns a bigger burst ----
const STROKE_MS=2500;
let stroke=null;
function artPoint(e){
  const r=document.getElementById('scene').getBoundingClientRect();
  return [(e.clientX-r.left)/r.width*256,(e.clientY-r.top)/r.height*192];
}
function strokeStart(e){
  if(opened||e.isPrimary===false)return; // this tap closes the panel instead
  if(timer.state==='done'||alarm.state==='ringing'||bedtime)return;
  const hit=spotAt(...artPoint(e)),mood=document.body.dataset.view,now=performance.now();
  if(!hit||!mood)return;
  stroke={last:now,spent:0};
  pet(hit,mood,now);buddyVoice(mood,now);
}
function strokeMove(e){
  if(!stroke||e.isPrimary===false)return;
  const hit=spotAt(...artPoint(e)),mood=document.body.dataset.view,now=performance.now();
  if(!hit){stroke.last=now;return}
  stroke.spent+=Math.min(200,now-stroke.last);stroke.last=now;
  if(mood==='night')return;
  lastPet=now;buddyVoice(mood,now);
  if(!react)pet(hit,mood,now);
  else if(now>=react.begin){
    if(hit.spot!==react.spot&&now-react.begin>700)pet(hit,mood,now);
    else if(react.spot==='head'||react.spot==='cheeks'){react.side=hit.side;react.end=Math.max(react.end,now+600)}
  }
  if(stroke.spent>=STROKE_MS){stroke.spent=0;addHearts(MOODS[mood].burst,now,mood)}
}
const strokeEnd=()=>{stroke=null};
{
  const scene=document.getElementById('scene');
  scene.addEventListener('pointerdown',strokeStart);
  scene.addEventListener('pointermove',strokeMove);
  for(const n of ['pointerup','pointercancel','pointerleave'])scene.addEventListener(n,strokeEnd);
}
